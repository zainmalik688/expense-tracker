// api/_lib/providers.js
// STATUS: placeholder, no code yet. Written in Phase (e).
//
// PURPOSE: Small adapters for Groq and Gemini that send the system prompt + summary + question.
//
// WILL CONTAIN:
//   One function per provider, same input and output shape.
//   Model names and keys from env vars (GROQ_MODEL, GEMINI_MODEL, ...).
//   AbortController timeout; returns plain text or throws a typed error.
//
// Privacy: never send notes, reasons or goal names anywhere.
