// Encryption with the browser's built-in WebCrypto (PROPOSAL §5.4).
//
// A random AES-GCM data key encrypts every record. The data key is stored only
// "wrapped" (encrypted) by a PIN key derived with PBKDF2-SHA-256. A wrong PIN
// cannot unwrap it, because AES-GCM checks integrity. The unwrapped key lives in
// memory only and cannot be exported.

export const PBKDF2_ITERATIONS = 600_000;
const MIN_ITERATIONS = 100_000; // limits for files we read (vaults, backups)
const MAX_ITERATIONS = 5_000_000;

const encoder = new TextEncoder();
const decoder = new TextDecoder();

export class WrongSecretError extends Error {
  constructor() {
    super("Wrong PIN or passphrase.");
    this.name = "WrongSecretError";
  }
}

export function randomBytes(length) {
  return crypto.getRandomValues(new Uint8Array(length));
}

export function toBase64(bytes) {
  let text = "";
  for (const byte of new Uint8Array(bytes)) text += String.fromCharCode(byte);
  return btoa(text);
}

export function fromBase64(text) {
  const raw = atob(text);
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i += 1) bytes[i] = raw.charCodeAt(i);
  return bytes;
}

function checkIterations(iterations) {
  if (!Number.isSafeInteger(iterations) || iterations < MIN_ITERATIONS || iterations > MAX_ITERATIONS) {
    throw new Error("The key settings are not valid.");
  }
}

// PIN or passphrase → AES-GCM key used only to wrap/unwrap (or, for backups, to encrypt).
export async function deriveKey(secret, salt, iterations, usages) {
  checkIterations(iterations);
  const base = await crypto.subtle.importKey("raw", encoder.encode(secret), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", hash: "SHA-256", salt, iterations },
    base,
    { name: "AES-GCM", length: 256 },
    false,
    usages,
  );
}

async function wrap(dataKey, pin) {
  const salt = randomBytes(16);
  const wrapIv = randomBytes(12);
  const pinKey = await deriveKey(pin, salt, PBKDF2_ITERATIONS, ["wrapKey"]);
  const wrappedKey = await crypto.subtle.wrapKey("raw", dataKey, pinKey, { name: "AES-GCM", iv: wrapIv });
  return {
    v: 1,
    salt: toBase64(salt),
    iterations: PBKDF2_ITERATIONS,
    wrappedKey: toBase64(wrappedKey),
    wrapIv: toBase64(wrapIv),
  };
}

async function unwrap(vault, pin, extractable) {
  const pinKey = await deriveKey(pin, fromBase64(vault.salt), vault.iterations, ["unwrapKey"]);
  try {
    return await crypto.subtle.unwrapKey(
      "raw",
      fromBase64(vault.wrappedKey),
      pinKey,
      { name: "AES-GCM", iv: fromBase64(vault.wrapIv) },
      { name: "AES-GCM", length: 256 },
      extractable,
      ["encrypt", "decrypt"],
    );
  } catch {
    throw new WrongSecretError();
  }
}

// New vault: returns the stored part ({ v, salt, iterations, wrappedKey, wrapIv })
// and the data key for this session.
export async function createVault(pin) {
  const extractableKey = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, true, [
    "encrypt",
    "decrypt",
  ]);
  const vault = await wrap(extractableKey, pin);
  return { vault, key: await unwrap(vault, pin, false) };
}

// Wrong PIN → WrongSecretError.
export function unlockVault(vault, pin) {
  return unwrap(vault, pin, false);
}

// Changing the PIN only re-wraps the same data key; no record is re-encrypted.
export async function changePin(vault, oldPin, newPin) {
  const extractableKey = await unwrap(vault, oldPin, true);
  return wrap(extractableKey, newPin);
}

// `label` (for example "events:<id>") is bound to the ciphertext, so a record
// moved to another key or store will not decrypt.
export async function encryptJson(key, value, label) {
  const iv = randomBytes(12);
  const data = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv, additionalData: encoder.encode(label) },
    key,
    encoder.encode(JSON.stringify(value)),
  );
  return { iv, data: new Uint8Array(data) };
}

export async function decryptJson(key, record, label) {
  let plain;
  try {
    plain = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: record.iv, additionalData: encoder.encode(label) },
      key,
      record.data,
    );
  } catch {
    throw new WrongSecretError();
  }
  return JSON.parse(decoder.decode(plain));
}
