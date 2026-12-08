// Small adapters for Groq and Gemini. Same input (system, user text) and output
// (reply text). Keys and model names come only from server environment variables.
// On any problem they throw an Error whose message is a short type ("timeout",
// "http_429", "bad_reply"), never the provider's body, so nothing private is logged.

const TIMEOUT_MS = 12_000; // two tries (24 s) still fit inside the app's 25 s wait

async function post(url, headers, body) {
  let res;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...headers },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (error) {
    throw new Error(error?.name === "TimeoutError" ? "timeout" : "network");
  }
  if (!res.ok) throw new Error(`http_${res.status}`);
  try {
    return await res.json();
  } catch {
    throw new Error("bad_reply");
  }
}

function text(value) {
  if (typeof value !== "string" || value.trim() === "") throw new Error("bad_reply");
  return value.trim();
}

const PROVIDERS = {
  groq: {
    ready: (env) => Boolean(env.GROQ_API_KEY && env.GROQ_MODEL),
    async ask(env, system, user) {
      const data = await post(
        "https://api.groq.com/openai/v1/chat/completions",
        { Authorization: `Bearer ${env.GROQ_API_KEY}` },
        {
          model: env.GROQ_MODEL,
          temperature: 0.2,
          // Reasoning models (gpt-oss) spend part of the budget thinking first, so they
          // get a larger cap and are told to think briefly. Replies stay 2–4 sentences.
          ...(env.GROQ_MODEL.startsWith("openai/gpt-oss") ? { reasoning_effort: "low", max_tokens: 1000 } : { max_tokens: 300 }),
          messages: [
            { role: "system", content: system },
            { role: "user", content: user },
          ],
        },
      );
      return text(data?.choices?.[0]?.message?.content);
    },
  },
  gemini: {
    ready: (env) => Boolean(env.GEMINI_API_KEY && env.GEMINI_MODEL),
    async ask(env, system, user) {
      const model = encodeURIComponent(env.GEMINI_MODEL);
      const data = await post(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
        { "x-goog-api-key": env.GEMINI_API_KEY },
        {
          systemInstruction: { parts: [{ text: system }] },
          contents: [{ role: "user", parts: [{ text: user }] }],
          generationConfig: { temperature: 0.2, maxOutputTokens: 300 },
        },
      );
      const parts = data?.candidates?.[0]?.content?.parts ?? [];
      return text(parts.map((p) => p?.text ?? "").join(""));
    },
  },
};

// Provider names in the order to try: AI_PRIMARY first (default groq, Q12), then the
// other one. Providers without a key and model are skipped.
export function providerOrder(env) {
  const first = env.AI_PRIMARY === "gemini" ? "gemini" : "groq";
  const second = first === "groq" ? "gemini" : "groq";
  return [first, second].filter((name) => PROVIDERS[name].ready(env));
}

export function askProvider(name, env, system, user) {
  return PROVIDERS[name].ask(env, system, user);
}
