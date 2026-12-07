// Opens the IndexedDB database (PROPOSAL §7). Every record except the vault is encrypted.
//
//   vault  "main" → { v, salt, iterations, wrappedKey, wrapIv }   (useless without the PIN)
//   events  id    → { id, iv, data }
//   goals   id    → { id, iv, data }
//   prefs  "main" → { iv, data }
import { openDB } from "idb";

export const DB_NAME = "expense-tracker";

let opening = null;

export function openAppDb() {
  opening ??= openDB(DB_NAME, 1, {
    upgrade(db) {
      db.createObjectStore("vault");
      db.createObjectStore("events", { keyPath: "id" });
      db.createObjectStore("goals", { keyPath: "id" });
      db.createObjectStore("prefs");
    },
  });
  return opening;
}

// Asks Chrome not to clear the data on its own when space runs low (PROPOSAL §5.9).
// A manual "clear site data" still deletes everything.
export async function requestPersistentStorage() {
  if (!navigator.storage?.persist) return false;
  if (await navigator.storage.persisted()) return true;
  return navigator.storage.persist();
}
