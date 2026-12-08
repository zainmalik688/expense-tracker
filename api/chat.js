// The one serverless function: POST /api/chat (PROPOSAL §5.7).
// Checks, in order, before any AI call: method (405) → body size (413) → passcode,
// compared in constant time (401) → best-effort rate limit (429) → strict schema (400).
// Then the primary provider, then the other one once; if both fail: { fallback: true }.
// PRIVACY: logs only short error types, never the question, the summary, a key or a
// provider's reply. Every answer is sent with Cache-Control: no-store.
import { createHash, timingSafeEqual } from "node:crypto";
import { chatRequest } from "./_lib/schema.js";
import { SYSTEM_PROMPT, userMessage } from "./_lib/prompt.js";
import { askProvider, providerOrder } from "./_lib/providers.js";
import { allowRequest } from "./_lib/rateLimit.js";

const MAX_BODY_BYTES = 8 * 1024;
const PASSCODE_MIN = 20;
const WRONG_PASSCODE_DELAY_MS = 500;

function reply(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}

const sha256 = (text) => createHash("sha256").update(text, "utf8").digest();

// Hashing first gives both sides the same length, so the compare takes the same
// time whatever was typed.
function passcodeMatches(given, expected) {
  return timingSafeEqual(sha256(given ?? ""), sha256(expected));
}

export async function handleChat(request, env = process.env) {
  if (request.method !== "POST") return reply(405, { error: "method_not_allowed" });

  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > MAX_BODY_BYTES) return reply(413, { error: "too_large" });
  const bytes = new Uint8Array(await request.arrayBuffer());
  if (bytes.byteLength > MAX_BODY_BYTES) return reply(413, { error: "too_large" });

  const expected = env.CHAT_PASSCODE ?? "";
  if (expected.length < PASSCODE_MIN) return reply(503, { error: "not_configured" });
  if (!passcodeMatches(request.headers.get("x-app-passcode"), expected)) {
    await new Promise((resolve) => setTimeout(resolve, WRONG_PASSCODE_DELAY_MS));
    return reply(401, { error: "wrong_passcode" });
  }

  if (!allowRequest()) return reply(429, { error: "too_many_requests" });

  let body;
  try {
    body = JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return reply(400, { error: "bad_request" });
  }
  const parsed = chatRequest.safeParse(body);
  if (!parsed.success) return reply(400, { error: "bad_request" });

  const { question, summary } = parsed.data;
  const user = userMessage(summary, question);
  for (const name of providerOrder(env)) {
    try {
      return reply(200, { reply: await askProvider(name, env, SYSTEM_PROMPT, user) });
    } catch (error) {
      console.error(`chat: ${name} failed (${error.message})`);
    }
  }
  return reply(200, { fallback: true });
}

// Vercel web handlers: one per method, so every method gets the same checks.
export const GET = (request) => handleChat(request);
export const POST = (request) => handleChat(request);
export const PUT = (request) => handleChat(request);
export const PATCH = (request) => handleChat(request);
export const DELETE = (request) => handleChat(request);
