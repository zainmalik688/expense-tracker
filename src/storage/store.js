// Reads and writes encrypted records. Nothing readable is stored: every event,
// goal and preference is encrypted before it is written and decrypted after it is read.
//
// Encryption is done BEFORE a transaction opens, because an IndexedDB transaction
// closes itself while the code waits for anything that is not IndexedDB.
import { openAppDb } from "./db.js";
import { createVault, decryptJson, encryptJson } from "./crypto.js";

export const DEFAULT_PREFS = { autoLockSeconds: 120 }; // auto-lock after 2 minutes (Q15)

async function sealed(key, store, id, value) {
  const { iv, data } = await encryptJson(key, value, `${store}:${id}`);
  return store === "prefs" ? { iv, data } : { id, iv, data };
}

export async function getVault() {
  const db = await openAppDb();
  return (await db.get("vault", "main")) ?? null;
}

export async function saveVault(vault) {
  const db = await openAppDb();
  await db.put("vault", vault, "main");
}

// Decrypts everything. A record that fails to decrypt stops the load (it is never skipped silently).
export async function loadAll(key) {
  const db = await openAppDb();
  const [eventRecords, goalRecords, prefsRecord] = await Promise.all([
    db.getAll("events"),
    db.getAll("goals"),
    db.get("prefs", "main"),
  ]);
  const events = await Promise.all(eventRecords.map((r) => decryptJson(key, r, `events:${r.id}`)));
  const goals = await Promise.all(goalRecords.map((r) => decryptJson(key, r, `goals:${r.id}`)));
  const prefs = prefsRecord ? await decryptJson(key, prefsRecord, "prefs:main") : { ...DEFAULT_PREFS };
  return { events, goals, prefs };
}

export async function putEvent(key, event) {
  const record = await sealed(key, "events", event.id, event);
  const db = await openAppDb();
  await db.put("events", record);
}

export async function deleteEvent(id) {
  const db = await openAppDb();
  await db.delete("events", id);
}

// Several event and goal changes in ONE transaction (all or nothing), for example
// "bought a goal" = a new event plus the goal archived.
export async function writeChanges(key, { putEvents = [], deleteEvents = [], putGoals = [], deleteGoals = [] }) {
  const eventRecords = await Promise.all(putEvents.map((e) => sealed(key, "events", e.id, e)));
  const goalRecords = await Promise.all(putGoals.map((g) => sealed(key, "goals", g.id, g)));
  const db = await openAppDb();
  const tx = db.transaction(["events", "goals"], "readwrite");
  await Promise.all([
    ...eventRecords.map((r) => tx.objectStore("events").put(r)),
    ...deleteEvents.map((id) => tx.objectStore("events").delete(id)),
    ...goalRecords.map((r) => tx.objectStore("goals").put(r)),
    ...deleteGoals.map((id) => tx.objectStore("goals").delete(id)),
    tx.done,
  ]);
}

export async function savePrefs(key, prefs) {
  const record = await sealed(key, "prefs", "main", prefs);
  const db = await openAppDb();
  await db.put("prefs", record, "main");
}

// Writes a whole data set in ONE transaction, so it is all-or-nothing.
// With `vault`, the vault is replaced too (first setup).
export async function replaceAll(key, { events, goals, prefs }, vault = null) {
  const eventRecords = await Promise.all(events.map((e) => sealed(key, "events", e.id, e)));
  const goalRecords = await Promise.all(goals.map((g) => sealed(key, "goals", g.id, g)));
  const prefsRecord = await sealed(key, "prefs", "main", prefs);

  const db = await openAppDb();
  const tx = db.transaction(["vault", "events", "goals", "prefs"], "readwrite");
  const writes = [
    tx.objectStore("events").clear(),
    tx.objectStore("goals").clear(),
    ...eventRecords.map((r) => tx.objectStore("events").put(r)),
    ...goalRecords.map((r) => tx.objectStore("goals").put(r)),
    tx.objectStore("prefs").put(prefsRecord, "main"),
  ];
  if (vault) writes.push(tx.objectStore("vault").put(vault, "main"));
  await Promise.all([...writes, tx.done]);
}

// First launch: a new vault plus the setup event, written together.
export async function createAccount(pin, setupEvent) {
  const { vault, key } = await createVault(pin);
  const data = { events: [setupEvent], goals: [], prefs: { ...DEFAULT_PREFS } };
  await replaceAll(key, data, vault);
  return { key, ...data };
}

// Staying unlocked after a refresh (user decision, 2026-12-08). The data key is kept
// in IndexedDB with an end time, under the vault store's "session" entry. The key is
// non-extractable: the browser can use it, but nothing (not even this app) can read
// its bytes out. After the end time, on Lock, on auto-lock or on wipe it is deleted.
export async function saveSession(key, expiresAt) {
  const db = await openAppDb();
  await db.put("vault", { key, expiresAt }, "session");
}

// The saved key if it is still valid at `now`, else null (an expired one is deleted).
export async function loadSession(now) {
  const db = await openAppDb();
  const session = await db.get("vault", "session");
  if (!session) return null;
  const usable =
    session.key instanceof CryptoKey &&
    !session.key.extractable &&
    Number.isFinite(session.expiresAt) &&
    now < session.expiresAt;
  if (!usable) {
    await clearSession();
    return null;
  }
  return session.key;
}

export async function clearSession() {
  const db = await openAppDb();
  await db.delete("vault", "session");
}

// Deletes everything, the vault included. There is no undo.
export async function wipeAll() {
  const db = await openAppDb();
  const tx = db.transaction(["vault", "events", "goals", "prefs"], "readwrite");
  await Promise.all([
    tx.objectStore("vault").clear(),
    tx.objectStore("events").clear(),
    tx.objectStore("goals").clear(),
    tx.objectStore("prefs").clear(),
    tx.done,
  ]);
}
