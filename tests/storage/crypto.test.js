// Encryption tests (PROPOSAL §5.4). Uses the real 600,000-iteration PBKDF2, so each
// unlock takes a moment.
import { describe, expect, it } from "vitest";
import {
  PBKDF2_ITERATIONS,
  WrongSecretError,
  changePin,
  createVault,
  decryptJson,
  encryptJson,
  fromBase64,
  toBase64,
  unlockVault,
} from "../../src/storage/crypto.js";

const SLOW = 60_000;

describe("vault", () => {
  it(
    "stores only salt, iteration count and the wrapped key",
    async () => {
      const { vault } = await createVault("123456");
      expect(Object.keys(vault).sort()).toEqual(["iterations", "salt", "v", "wrapIv", "wrappedKey"]);
      expect(vault.iterations).toBe(PBKDF2_ITERATIONS);
      expect(fromBase64(vault.salt)).toHaveLength(16);
      expect(JSON.stringify(vault)).not.toContain("123456");
    },
    SLOW,
  );

  it(
    "round trip: what one session encrypts, the next unlock decrypts",
    async () => {
      const { vault, key } = await createVault("123456");
      const record = await encryptJson(key, { amount: 2000, note: "made-up" }, "events:e1");
      const again = await unlockVault(vault, "123456");
      expect(await decryptJson(again, record, "events:e1")).toEqual({ amount: 2000, note: "made-up" });
    },
    SLOW,
  );

  it(
    "a wrong PIN cannot unlock",
    async () => {
      const { vault } = await createVault("123456");
      await expect(unlockVault(vault, "654321")).rejects.toBeInstanceOf(WrongSecretError);
    },
    SLOW,
  );

  it(
    "the data key cannot be exported from memory",
    async () => {
      const { vault, key } = await createVault("123456");
      const unlocked = await unlockVault(vault, "123456");
      for (const k of [key, unlocked]) {
        expect(k.extractable).toBe(false);
        await expect(crypto.subtle.exportKey("raw", k)).rejects.toThrow();
      }
    },
    SLOW,
  );

  it(
    "changing the PIN re-wraps the same key: old data still opens, the old PIN no longer works",
    async () => {
      const { vault, key } = await createVault("123456");
      const record = await encryptJson(key, { amount: 750 }, "events:e1");
      const newVault = await changePin(vault, "123456", "999000");
      await expect(unlockVault(newVault, "123456")).rejects.toBeInstanceOf(WrongSecretError);
      const newKey = await unlockVault(newVault, "999000");
      expect(await decryptJson(newKey, record, "events:e1")).toEqual({ amount: 750 });
    },
    SLOW,
  );

  it(
    "changing the PIN needs the current PIN",
    async () => {
      const { vault } = await createVault("123456");
      await expect(changePin(vault, "000000", "999000")).rejects.toBeInstanceOf(WrongSecretError);
    },
    SLOW,
  );

  it(
    "refuses a vault with too few iterations (a weakened file)",
    async () => {
      const { vault } = await createVault("123456");
      await expect(unlockVault({ ...vault, iterations: 1 }, "123456")).rejects.toThrow("not valid");
    },
    SLOW,
  );
});

describe("records", () => {
  it(
    "every record gets a fresh IV, so the same value encrypts differently",
    async () => {
      const { key } = await createVault("123456");
      const a = await encryptJson(key, { amount: 1 }, "events:e1");
      const b = await encryptJson(key, { amount: 1 }, "events:e1");
      expect(toBase64(a.iv)).not.toBe(toBase64(b.iv));
      expect(toBase64(a.data)).not.toBe(toBase64(b.data));
    },
    SLOW,
  );

  it(
    "a record moved to another id does not decrypt",
    async () => {
      const { key } = await createVault("123456");
      const record = await encryptJson(key, { amount: 1 }, "events:e1");
      await expect(decryptJson(key, record, "events:e2")).rejects.toBeInstanceOf(WrongSecretError);
    },
    SLOW,
  );

  it(
    "a changed byte is detected",
    async () => {
      const { key } = await createVault("123456");
      const record = await encryptJson(key, { amount: 1 }, "events:e1");
      record.data[0] ^= 1;
      await expect(decryptJson(key, record, "events:e1")).rejects.toBeInstanceOf(WrongSecretError);
    },
    SLOW,
  );
});
