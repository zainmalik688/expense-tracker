// api/chat.js
// STATUS: placeholder, no code yet. Written in Phase (e).
//
// PURPOSE: The ONLY serverless function. Receives { question, summary } and returns the AI reply.
//
// WILL CONTAIN:
//   Order of checks: POST only (405) → body ≤ 8 KB (413) → X-App-Passcode, constant-time
//     compare with SHA-256 + crypto.timingSafeEqual (401) → best-effort rate limit (429) →
//     zod schema (400) → primary provider (10 s timeout) → fallback provider once →
//     { fallback: true } if both fail.
//   Logs ONLY status codes and error types. Never the body, the reply or provider error bodies.
//   Response header Cache-Control: no-store. Keys come from process.env only.
//
// Privacy: never send notes, reasons or goal names anywhere.
