// api/_lib/schema.js
// STATUS: placeholder, no code yet. Written in Phase (e).
//
// PURPOSE: zod schema for the chat request (files in api/_lib are not deployed as functions).
//
// WILL CONTAIN:
//   question: string, 1–500 characters.
//   summary: exactly the numbers-only fields from PROPOSAL §8.3; unknown keys rejected (strict).
//   All money fields: integers in a safe range, or null.
//
// Privacy: never send notes, reasons or goal names anywhere.
