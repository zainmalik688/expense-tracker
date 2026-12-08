// Tests for POST /api/chat. The AI providers are faked by replacing fetch; nothing
// leaves this computer. All numbers and text are made up.
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { handleChat } from "../../api/chat.js";
import { resetRateLimit } from "../../api/_lib/rateLimit.js";
import { chatRequest } from "../../api/_lib/schema.js";
import { buildSummary } from "../../src/core/summary.js";
import { computeView } from "../../src/core/view.js";
import { makeLog } from "../core/helpers.js";

const PASS = "made-up-passcode-for-tests-1234";
const ENV = {
  CHAT_PASSCODE: PASS,
  GROQ_API_KEY: "fake-groq-key",
  GROQ_MODEL: "fake-groq-model",
  GEMINI_API_KEY: "fake-gemini-key",
  GEMINI_MODEL: "fake-gemini-model",
};
const TODAY = "2026-12-07";

function summary() {
  const log = makeLog();
  log.setup(TODAY);
  log.income(TODAY, 2000);
  log.spend(TODAY, "food", 200, "SECRET-NOTE");
  return buildSummary(computeView(log.events, [{ id: "g1", name: "SECRET-GOAL", amount: 9000, order: 1 }], TODAY), TODAY);
}

function request(body, { passcode = PASS, method = "POST", raw } = {}) {
  const headers = { "Content-Type": "application/json" };
  if (passcode !== null) headers["X-App-Passcode"] = passcode;
  const init = { method, headers };
  if (method !== "GET") init.body = raw ?? JSON.stringify(body);
  return new Request("https://example.test/api/chat", init);
}

const groqOk = (content) => new Response(JSON.stringify({ choices: [{ message: { content } }] }), { status: 200 });
const geminiOk = (text) => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text }] } }] }), { status: 200 });

let fetchMock;
let errors;
beforeEach(() => {
  resetRateLimit();
  fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
  errors = vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const good = () => ({ question: "How much food money is left?", summary: summary() });

describe("checks before any AI call", () => {
  test("only POST is allowed", async () => {
    const res = await handleChat(request(null, { method: "GET" }), ENV);
    expect(res.status).toBe(405);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test("a body over 8 KB is refused", async () => {
    const res = await handleChat(request(null, { raw: "x".repeat(9000) }), ENV);
    expect(res.status).toBe(413);
  });

  test("not configured: passcode missing or too short", async () => {
    expect((await handleChat(request(good()), { ...ENV, CHAT_PASSCODE: "" })).status).toBe(503);
    expect((await handleChat(request(good()), { ...ENV, CHAT_PASSCODE: "short" })).status).toBe(503);
  });

  test("wrong or missing passcode gives 401 and no AI call", async () => {
    expect((await handleChat(request(good(), { passcode: "wrong" }), ENV)).status).toBe(401);
    expect((await handleChat(request(good(), { passcode: null }), ENV)).status).toBe(401);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test.each([
    ["an extra field", (b) => ({ ...b, notes: "SECRET" })],
    ["an extra field inside the summary", (b) => ({ ...b, summary: { ...b.summary, note: "x" } })],
    ["no question", (b) => ({ summary: b.summary })],
    ["an empty question", (b) => ({ ...b, question: "   " })],
    ["a question over 500 characters", (b) => ({ ...b, question: "a".repeat(501) })],
    ["a non-whole amount", (b) => ({ ...b, summary: { ...b.summary, safe_to_spend_today: 1.5 } })],
  ])("400 for %s", async (_name, change) => {
    const res = await handleChat(request(change(good())), ENV);
    expect(res.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test("400 for a body that is not JSON", async () => {
    expect((await handleChat(request(null, { raw: "{nope" }), ENV)).status).toBe(400);
  });

  test("more than 10 a minute gives 429", async () => {
    fetchMock.mockImplementation(async () => groqOk("ok"));
    for (let i = 0; i < 10; i++) expect((await handleChat(request(good()), ENV)).status).toBe(200);
    expect((await handleChat(request(good()), ENV)).status).toBe(429);
  });
});

describe("providers", () => {
  test("the primary answers; only numbers and the question are sent", async () => {
    fetchMock.mockResolvedValueOnce(groqOk("You have Rs 100 for food."));
    const res = await handleChat(request(good()), ENV);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ reply: "You have Rs 100 for food." });
    expect(res.headers.get("cache-control")).toBe("no-store");
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toMatch(/^https:\/\/api\.groq\.com\//);
    expect(init.body).not.toMatch(/SECRET/);
    expect(JSON.parse(init.body).model).toBe("fake-groq-model");
  });

  test("gpt-oss models get a larger cap and brief thinking; other models do not", async () => {
    fetchMock.mockImplementation(async () => groqOk("ok"));
    await handleChat(request(good()), { ...ENV, GROQ_MODEL: "openai/gpt-oss-20b" });
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toMatchObject({ reasoning_effort: "low", max_tokens: 1000 });
    await handleChat(request(good()), ENV);
    const plain = JSON.parse(fetchMock.mock.calls[1][1].body);
    expect(plain.max_tokens).toBe(300);
    expect(plain).not.toHaveProperty("reasoning_effort");
  });

  test("Gemini first when AI_PRIMARY=gemini", async () => {
    fetchMock.mockResolvedValueOnce(geminiOk("hello"));
    const res = await handleChat(request(good()), { ...ENV, AI_PRIMARY: "gemini" });
    expect(await res.json()).toEqual({ reply: "hello" });
    expect(fetchMock.mock.calls[0][0]).toMatch(/generativelanguage\.googleapis\.com/);
    expect(fetchMock.mock.calls[0][1].headers["x-goog-api-key"]).toBe("fake-gemini-key");
  });

  test("a failing primary falls back to the other once", async () => {
    fetchMock.mockResolvedValueOnce(new Response("busy", { status: 503 }));
    fetchMock.mockResolvedValueOnce(geminiOk("from gemini"));
    const res = await handleChat(request(good()), ENV);
    expect(await res.json()).toEqual({ reply: "from gemini" });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  test("a timeout falls back too", async () => {
    fetchMock.mockRejectedValueOnce(Object.assign(new Error("t"), { name: "TimeoutError" }));
    fetchMock.mockResolvedValueOnce(geminiOk("ok"));
    expect(await (await handleChat(request(good()), ENV)).json()).toEqual({ reply: "ok" });
    expect(errors.mock.calls[0][0]).toBe("chat: groq failed (timeout)");
  });

  test("both failing gives the friendly fallback", async () => {
    fetchMock.mockResolvedValueOnce(new Response("x", { status: 500 }));
    fetchMock.mockResolvedValueOnce(new Response(JSON.stringify({ candidates: [] }), { status: 200 }));
    const res = await handleChat(request(good()), ENV);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ fallback: true });
  });

  test("no provider configured gives the fallback without any call", async () => {
    const res = await handleChat(request(good()), { CHAT_PASSCODE: PASS });
    expect(await res.json()).toEqual({ fallback: true });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test("logs never contain the question, the summary, a key or the reply", async () => {
    fetchMock.mockResolvedValueOnce(new Response("SECRET-REPLY", { status: 500 }));
    fetchMock.mockResolvedValueOnce(new Response("{bad json", { status: 200 }));
    await handleChat(request({ ...good(), question: "MY-PRIVATE-QUESTION" }), ENV);
    const logged = JSON.stringify(errors.mock.calls);
    for (const secret of ["MY-PRIVATE-QUESTION", "fake-groq-key", "fake-gemini-key", "SECRET", "2000"]) {
      expect(logged).not.toContain(secret);
    }
    expect(errors.mock.calls.map((c) => c[0])).toEqual(["chat: groq failed (http_500)", "chat: gemini failed (bad_reply)"]);
  });
});

test("the app's own summary passes the server's strict schema", () => {
  expect(chatRequest.safeParse(good()).success).toBe(true);
});
