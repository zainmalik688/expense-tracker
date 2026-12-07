// Backup export/import tests (PROPOSAL §5.6, threat T5). Fixture files hold made-up numbers.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { MAX_BACKUP_BYTES, backupFileName, exportBackup, readBackup } from "../../src/storage/backup.js";

const SLOW = 60_000;
const TODAY = "2026-12-07";
const fixture = (name) => readFileSync(new URL(`../fixtures/${name}`, import.meta.url), "utf8");
const valid = () => JSON.parse(fixture("valid-backup.json"));

describe("import", () => {
  it("accepts a good file and previews it", async () => {
    const result = await readBackup(fixture("valid-backup.json"), TODAY);
    expect(result.ok).toBe(true);
    expect(result.data.events).toHaveLength(4);
    expect(result.preview).toEqual({
      entries: 3,
      goals: 1,
      from: "2026-11-01",
      to: "2026-11-03",
      exportedAt: 1765000000000,
      encrypted: false,
    });
  });

  it("rejects wrong field types", async () => {
    expect((await readBackup(fixture("bad-schema.json"), TODAY)).ok).toBe(false);
  });

  it("rejects decimal amounts", async () => {
    expect((await readBackup(fixture("non-integer.json"), TODAY)).ok).toBe(false);
  });

  it("drops __proto__ and constructor keys and pollutes nothing", async () => {
    const result = await readBackup(fixture("proto-pollution.json"), TODAY);
    expect(result.ok).toBe(true);
    expect({}.polluted).toBeUndefined();
    expect(Object.getPrototypeOf(result.data.prefs)).toBe(Object.prototype);
    expect(Object.keys(result.data.prefs)).toEqual(["autoLockSeconds"]);
  });

  it("rejects a file over 5 MB before parsing it", async () => {
    const big = JSON.stringify({ pad: "x".repeat(MAX_BACKUP_BYTES) });
    const result = await readBackup(big, TODAY);
    expect(result).toEqual({ ok: false, error: "The file is larger than 5 MB." });
  });

  it("rejects text that is not JSON", async () => {
    expect((await readBackup("not json {", TODAY)).ok).toBe(false);
  });

  it("rejects unknown fields", async () => {
    const data = valid();
    data.events[1].extra = 1;
    expect((await readBackup(JSON.stringify(data), TODAY)).ok).toBe(false);
  });

  it("rejects a withdrawal without a reason", async () => {
    const data = valid();
    data.events[3].reason = "   ";
    expect((await readBackup(JSON.stringify(data), TODAY)).ok).toBe(false);
  });

  it("rejects notes longer than 200 characters", async () => {
    const data = valid();
    data.events[2].note = "x".repeat(201);
    expect((await readBackup(JSON.stringify(data), TODAY)).ok).toBe(false);
  });

  it("rejects duplicate ids", async () => {
    const data = valid();
    data.events[2].id = "e2";
    expect((await readBackup(JSON.stringify(data), TODAY)).ok).toBe(false);
  });

  it("rejects a log that does not add up (no setup first)", async () => {
    const data = valid();
    data.events.shift();
    expect((await readBackup(JSON.stringify(data), TODAY)).ok).toBe(false);
  });

  it("rejects entries dated in the future", async () => {
    expect((await readBackup(fixture("valid-backup.json"), "2026-11-02")).ok).toBe(false);
  });

  it("rejects amounts above the limit", async () => {
    const data = valid();
    data.events[1].amount = 1_00_00_001;
    expect((await readBackup(JSON.stringify(data), TODAY)).ok).toBe(false);
  });
});

describe("export", () => {
  it("round trip: an export imports back to the same data", async () => {
    const { data } = await readBackup(fixture("valid-backup.json"), TODAY);
    const text = await exportBackup(data, 1765100000000);
    const again = await readBackup(text, TODAY);
    expect(again.data).toEqual(data);
  });

  it("never writes the chat passcode into a backup", async () => {
    const { data } = await readBackup(fixture("valid-backup.json"), TODAY);
    const text = await exportBackup({ ...data, prefs: { ...data.prefs, chatPasscode: "made-up-code" } }, 1);
    expect(text).not.toContain("made-up-code");
    expect(text).not.toContain("chatPasscode");
  });

  it(
    "an encrypted export hides everything and opens only with the passphrase",
    async () => {
      const { data } = await readBackup(fixture("valid-backup.json"), TODAY);
      const text = await exportBackup(data, 1, "long passphrase 1");
      for (const secret of ["made-up note", "made-up reason", "2000", "2026-11"]) {
        expect(text).not.toContain(secret);
      }
      expect(await readBackup(text, TODAY)).toMatchObject({ ok: false, needsPassphrase: true });
      expect(await readBackup(text, TODAY, "wrong passphrase")).toMatchObject({ ok: false, needsPassphrase: true });
      const opened = await readBackup(text, TODAY, "long passphrase 1");
      expect(opened.ok).toBe(true);
      expect(opened.data).toEqual(data);
      expect(opened.preview.encrypted).toBe(true);
    },
    SLOW,
  );

  it("refuses a passphrase under 10 characters", async () => {
    const { data } = await readBackup(fixture("valid-backup.json"), TODAY);
    await expect(exportBackup(data, 1, "short")).rejects.toThrow("at least 10");
  });

  it("names the file with the date", () => {
    expect(backupFileName("2026-12-07")).toBe("expense-tracker-backup-2026-12-07.json");
  });
});
