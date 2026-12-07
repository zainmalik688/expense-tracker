// api/chat.js
// STATUS: Phase (d) stub. The real chat function is written in Phase (e).
//
// Until then it answers every request with 503 "not available" and reads nothing:
// no body, no headers, no keys, no logging. It exists only so the first deployment
// has a valid function file in api/ (Vercel turns every file there into a function).
//
// Phase (e) plan: POST only (405) → body ≤ 8 KB (413) → X-App-Passcode, constant-time
// compare (401) → best-effort rate limit (429) → zod schema (400) → primary provider
// (10 s timeout) → fallback once → { fallback: true }. Log only status codes and error
// types. Cache-Control: no-store. Never send notes, reasons or goal names anywhere.
export default function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  res.status(503).json({ error: "not_available" });
}
