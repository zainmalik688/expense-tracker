// src/storage/crypto.js
// STATUS: placeholder, no code yet. Written in Phase (b).
//
// PURPOSE: WebCrypto encryption (PROPOSAL §5.4).
//
// WILL CONTAIN:
//   Random AES-GCM 256-bit data key, wrapped by a PIN key from PBKDF2-SHA-256
//     (600,000 iterations, random 16-byte salt). Fresh random IV for every record.
//   The unwrapped key stays in memory only; changing the PIN only re-wraps it.
