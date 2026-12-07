// IndexedDB storage tests, using an in-memory IndexedDB (fake-indexeddb).
import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it } from "vitest";
import { openAppDb } from "../../src/storage/db.js";
import { unlockVault } from "../../src/storage/crypto.js";
import { createAccount, getVault, loadAll, putEvent, deleteEvent, replaceAll, savePrefs, wipeAll, writeChanges } from "../../src/storage/store.js";
import { DEFAULT_SETTINGS } from "../../src/core/validate.js";

const SLOW = 60_000;
const setup = { id: "e1", seq: 1, date: "2026-12-01", at: 1, type: "setup", settings: { ...DEFAULT_SETTINGS } };
const income = { id: "e2", seq: 2, date: "2026-12-01", at: 2, type: "income", amount: 98765 };
const spend = { id: "e3", seq: 3, date: "2026-12-01", at: 3, type: "spend", bucket: "food", amount: 300, note: "secret-note-xyz" };

// Every byte stored in IndexedDB, as text, to look for readable data.
async function rawDump() {
  const db = await openAppDb();
  const parts = [];
  for (const store of ["vault", "events", "goals", "prefs"]) {
    for (const record of await db.getAll(store)) {
      parts.push(JSON.stringify(record, (_k, v) => (v instanceof Uint8Array ? new TextDecoder().decode(v) : v)));
    }
  }
  return parts.join("\n");
}

beforeEach(async () => {
  await wipeAll();
});

describe("encrypted store", () => {
  it(
    "saves and loads everything through the PIN",
    async () => {
      const { key } = await createAccount("123456", setup);
      await putEvent(key, income);
      await putEvent(key, spend);
      await savePrefs(key, { autoLockSeconds: 60, lastBackupAt: 5 });

      const again = await unlockVault(await getVault(), "123456");
      const data = await loadAll(again);
      expect(data.events.sort((a, b) => a.seq - b.seq)).toEqual([setup, income, spend]);
      expect(data.prefs).toEqual({ autoLockSeconds: 60, lastBackupAt: 5 });
    },
    SLOW,
  );

  it(
    "nothing readable is stored: no amounts, notes, dates or types",
    async () => {
      const { key } = await createAccount("123456", setup);
      await putEvent(key, income);
      await putEvent(key, spend);
      const raw = await rawDump();
      for (const secret of ["98765", "secret-note-xyz", "2026-12-01", "income", "food", "123456"]) {
        expect(raw).not.toContain(secret);
      }
    },
    SLOW,
  );

  it(
    "a record copied under another id refuses to load",
    async () => {
      const { key } = await createAccount("123456", setup);
      const db = await openAppDb();
      const record = await db.get("events", "e1");
      await db.put("events", { ...record, id: "copied" });
      await expect(loadAll(key)).rejects.toThrow();
    },
    SLOW,
  );

  it(
    "delete removes one entry",
    async () => {
      const { key } = await createAccount("123456", setup);
      await putEvent(key, income);
      await deleteEvent("e2");
      expect((await loadAll(key)).events).toEqual([setup]);
    },
    SLOW,
  );

  it(
    "replaceAll swaps the whole data set",
    async () => {
      const { key } = await createAccount("123456", setup);
      await putEvent(key, spend);
      await replaceAll(key, { events: [setup, income], goals: [], prefs: { autoLockSeconds: 300 } });
      const data = await loadAll(key);
      expect(data.events.map((e) => e.id).sort()).toEqual(["e1", "e2"]);
      expect(data.prefs).toEqual({ autoLockSeconds: 300 });
    },
    SLOW,
  );

  it(
    "wipe deletes the vault too",
    async () => {
      await createAccount("123456", setup);
      await wipeAll();
      expect(await getVault()).toBeNull();
      expect(await rawDump()).toBe("");
    },
    SLOW,
  );
});

describe("goals and combined changes", () => {
  const goal = { id: "g1", name: "secret-goal-name", amount: 5000, order: 0, createdAt: 1 };

  it(
    "goals are stored encrypted, names included",
    async () => {
      const { key } = await createAccount("123456", setup);
      await writeChanges(key, { putGoals: [goal] });
      expect(await rawDump()).not.toContain("secret-goal-name");
      expect((await loadAll(key)).goals).toEqual([goal]);
    },
    SLOW,
  );

  it(
    "an event and a goal change are written together",
    async () => {
      const { key } = await createAccount("123456", setup);
      await writeChanges(key, { putGoals: [goal] });
      const bought = { id: "e9", seq: 9, date: "2026-12-01", at: 9, type: "goal_bought", amount: 5000, goalId: "g1" };
      await writeChanges(key, { putEvents: [bought], putGoals: [{ ...goal, archivedAt: 9 }] });
      const data = await loadAll(key);
      expect(data.events.map((e) => e.id).sort()).toEqual(["e1", "e9"]);
      expect(data.goals[0].archivedAt).toBe(9);
    },
    SLOW,
  );

  it(
    "deletes events and goals",
    async () => {
      const { key } = await createAccount("123456", setup);
      await writeChanges(key, { putEvents: [income], putGoals: [goal] });
      await writeChanges(key, { deleteEvents: ["e2"], deleteGoals: ["g1"] });
      const data = await loadAll(key);
      expect(data.events).toEqual([setup]);
      expect(data.goals).toEqual([]);
    },
    SLOW,
  );
});
