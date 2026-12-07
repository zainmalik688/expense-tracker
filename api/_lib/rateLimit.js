// api/_lib/rateLimit.js
// STATUS: placeholder, no code yet. Written in Phase (e).
//
// PURPOSE: Best-effort in-memory rate limit (10/min, 100/day).
//
// WILL CONTAIN:
//   Honest limit: each serverless instance has its own memory, so counts are approximate.
//   The hard limits are the passcode and the provider's own free quota.
//
// Privacy: never send notes, reasons or goal names anywhere.
