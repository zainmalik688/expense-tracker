import { describe, expect, test } from "vitest";
import {
  settingsErrors,
  eventErrors,
  isAllowedEntryDate,
  isValidPin,
  DEFAULT_SETTINGS,
} from "../../src/core/validate.js";

const ok = { id: "e1", seq: 1, date: "2026-12-07", at: 1000 };

describe("settings", () => {
  test("defaults are valid", () => {
    expect(settingsErrors(DEFAULT_SETTINGS)).toEqual([]);
  });
  test.each([
    { purchaseDay: 0 },
    { purchaseDay: 32 },
    { foodBudget: -1 },
    { medicineCost: 12.5 },
    { outingCap: "1000" },
  ])("rejects %j", (change) => {
    expect(settingsErrors({ ...DEFAULT_SETTINGS, ...change })).toHaveLength(1);
  });
});

describe("events", () => {
  test("a valid income", () => {
    expect(eventErrors({ ...ok, type: "income", amount: 500 })).toEqual([]);
  });
  test.each([
    { type: "income", amount: 0 },
    { type: "income", amount: 12.5 },
    { type: "spend", amount: 100, bucket: "rent" },
    { type: "spend", amount: 100, bucket: "food", note: "x".repeat(201) },
    { type: "withdrawal", amount: 100 },
    { type: "withdrawal", amount: 100, reason: "   " },
    { type: "goal_bought", amount: 100 },
    { type: "party", amount: 100 },
    { type: "income", amount: 100, date: "2026-02-30" },
  ])("rejects %j", (fields) => {
    expect(eventErrors({ ...ok, ...fields }).length).toBeGreaterThan(0);
  });
});

describe("entry dates and PIN", () => {
  test("up to 30 days back, never in the future", () => {
    expect(isAllowedEntryDate("2026-12-07", "2026-12-07")).toBe(true);
    expect(isAllowedEntryDate("2026-11-07", "2026-12-07")).toBe(true);
    expect(isAllowedEntryDate("2026-11-06", "2026-12-07")).toBe(false);
    expect(isAllowedEntryDate("2026-12-08", "2026-12-07")).toBe(false);
  });
  test("PIN is exactly 6 digits", () => {
    expect(isValidPin("123456")).toBe(true);
    expect(isValidPin("1234")).toBe(false);
    expect(isValidPin("12345a")).toBe(false);
    expect(isValidPin(123456)).toBe(false);
  });
});
