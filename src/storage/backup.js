// JSON backup export and import (PROPOSAL §5.6).
//
// Export: a versioned JSON file, optionally encrypted with a separate passphrase.
// Import: size limit, dangerous keys dropped, strict schema, then the whole log is
// replayed once to prove it is consistent. Nothing is written here: the caller shows
// the preview, asks for confirmation and only then replaces the data.
import { replay } from "../core/replay.js";
import { eventErrors } from "../core/validate.js";
import { PBKDF2_ITERATIONS, decryptJson, deriveKey, encryptJson, fromBase64, randomBytes, toBase64 } from "./crypto.js";
import { backupSchema, encryptedBackupSchema } from "./backupSchema.js";

export const MAX_BACKUP_BYTES = 5 * 1024 * 1024;
export const PASSPHRASE_MIN = 10;
const LABEL = "backup";

export function backupFileName(today) {
  return `expense-tracker-backup-${today}.json`;
}

// Only these preference fields go into a backup (never the chat passcode).
function exportablePrefs(prefs) {
  const out = { autoLockSeconds: prefs.autoLockSeconds };
  if (prefs.lastBackupAt !== undefined) out.lastBackupAt = prefs.lastBackupAt;
  return out;
}

export async function exportBackup({ events, goals, prefs }, now, passphrase = "") {
  const backup = { app: "expense-tracker", v: 1, exportedAt: now, events, goals, prefs: exportablePrefs(prefs) };
  if (passphrase === "") {
    return JSON.stringify(backup);
  }
  if (passphrase.length < PASSPHRASE_MIN) {
    throw new Error(`The passphrase must be at least ${PASSPHRASE_MIN} characters.`);
  }
  const salt = randomBytes(16);
  const key = await deriveKey(passphrase, salt, PBKDF2_ITERATIONS, ["encrypt", "decrypt"]);
  const { iv, data } = await encryptJson(key, backup, LABEL);
  return JSON.stringify({
    app: "expense-tracker",
    v: 1,
    encrypted: true,
    salt: toBase64(salt),
    iterations: PBKDF2_ITERATIONS,
    iv: toBase64(iv),
    data: toBase64(data),
  });
}

// JSON.parse that drops keys which could change object prototypes.
function safeParse(text) {
  return JSON.parse(text, (key, value) =>
    key === "__proto__" || key === "constructor" || key === "prototype" ? undefined : value,
  );
}

const fail = (error, extra = {}) => ({ ok: false, error, ...extra });

// Returns { ok: true, data, preview } or { ok: false, error, needsPassphrase? }.
export async function readBackup(text, today, passphrase = "") {
  if (typeof text !== "string" || new TextEncoder().encode(text).length > MAX_BACKUP_BYTES) {
    return fail("The file is larger than 5 MB.");
  }
  let parsed;
  try {
    parsed = safeParse(text);
  } catch {
    return fail("This is not a backup file (it is not valid JSON).");
  }

  let encrypted = false;
  if (parsed && parsed.encrypted === true) {
    encrypted = true;
    const envelope = encryptedBackupSchema.safeParse(parsed);
    if (!envelope.success) return fail("The encrypted backup is damaged.");
    if (passphrase === "") return fail("This backup is encrypted. Enter its passphrase.", { needsPassphrase: true });
    try {
      const key = await deriveKey(passphrase, fromBase64(envelope.data.salt), envelope.data.iterations, [
        "encrypt",
        "decrypt",
      ]);
      const inner = await decryptJson(
        key,
        { iv: fromBase64(envelope.data.iv), data: fromBase64(envelope.data.data) },
        LABEL,
      );
      parsed = safeParse(JSON.stringify(inner));
    } catch {
      return fail("Wrong passphrase, or the file is damaged.", { needsPassphrase: true });
    }
  }

  const result = backupSchema.safeParse(parsed);
  if (!result.success) {
    return fail("The backup does not have the expected format, so nothing was imported.");
  }
  const { events, goals, prefs } = result.data;

  const eventIds = new Set(events.map((e) => e.id));
  const goalIds = new Set(goals.map((g) => g.id));
  if (eventIds.size !== events.length || goalIds.size !== goals.length) {
    return fail("The backup has duplicate entries, so nothing was imported.");
  }
  if (events.some((e) => eventErrors(e).length > 0)) {
    return fail("The backup has an invalid entry, so nothing was imported.");
  }
  try {
    replay(events, today); // proves the whole log adds up (one setup first, nothing in the future)
  } catch {
    return fail("The entries in the backup do not add up, so nothing was imported.");
  }

  const dates = events.map((e) => e.date).sort();
  return {
    ok: true,
    data: { events, goals, prefs },
    preview: {
      entries: events.filter((e) => e.type !== "setup" && e.type !== "settings").length,
      goals: goals.filter((g) => !g.archivedAt).length,
      from: dates[0],
      to: dates[dates.length - 1],
      exportedAt: result.data.exportedAt,
      encrypted,
    },
  };
}

// Saves text as a file through the browser's download (browser only).
export function downloadFile(fileName, text) {
  const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
