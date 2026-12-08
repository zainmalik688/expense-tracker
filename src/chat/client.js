// Sends { question, summary } to our own /api/chat with the X-App-Passcode header.
// Same origin only (CSP connect-src 'self'). The summary is numbers only (core/summary.js);
// notes, reasons and goal names are never sent.
const TIMEOUT_MS = 25_000;

// Returns { ok: true, reply } or { ok: false, kind } where kind is
// "passcode" | "busy" | "setup" | "resting" | "offline" | "error".
export async function askChat({ question, summary, passcode }) {
  let res;
  try {
    res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-App-Passcode": passcode },
      body: JSON.stringify({ question, summary }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    return { ok: false, kind: "offline" };
  }
  if (res.status === 401) return { ok: false, kind: "passcode" };
  if (res.status === 429) return { ok: false, kind: "busy" };
  // 503 = the server has no chat passcode yet (Vercel environment variables missing).
  if (res.status === 503) return { ok: false, kind: "setup" };
  if (!res.ok) return { ok: false, kind: "error" };
  const data = await res.json().catch(() => null);
  if (typeof data?.reply === "string") return { ok: true, reply: data.reply };
  return { ok: false, kind: "resting" };
}
