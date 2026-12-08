import { describe, expect, test } from "vitest";
import {
  settingsErrors,
  eventErrors,
  isAllowedEntryDate,
  isValidPin,
  DEFAULT_SETTINGS,
} from "../../src/core/validate.js";
import { OLD_SETTINGS } from "./helpers.js";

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
  test("the percentages must be whole numbers from 0 to 100 that add up to 100", () => {
    const none = { medicinePct: 0, subscriptionPct: 0, outingPct: 0, savingsPct: 100 };
    expect(settingsErrors({ ...DEFAULT_SETTINGS, ...none })).toEqual([]);
    expect(settingsErrors({ ...DEFAULT_SETTINGS, savingsPct: 36 })).toEqual(["The percentages must add up to 100."]);
    expect(settingsErrors({ ...DEFAULT_SETTINGS, medicinePct: -10, savingsPct: 70 })).toHaveLength(1);
    expect(settingsErrors({ ...DEFAULT_SETTINGS, medicinePct: 25.5, savingsPct: 34.5 })).toHaveLength(2);
    // Old-rule settings (no subscription) still need their three percentages to add up.
    expect(settingsErrors({ ...OLD_SETTINGS, savingsPct: 51 })).toEqual(["The percentages must add up to 100."]);
  });
  test("settings saved before the percentages existed are still valid; half-filled ones are not", () => {
    const { medicinePct, outingPct, savingsPct, ...old } = OLD_SETTINGS;
    expect(settingsErrors(old)).toEqual([]);
    expect(settingsErrors({ ...old, medicinePct })).toHaveLength(2);
    expect(outingPct + savingsPct + medicinePct).toBe(100);
  });
});

describe("new-rule settings (subscription)", () => {
  test("the new defaults are 25/25/15/35 with a Rs 3,000 subscription", () => {
    expect(DEFAULT_SETTINGS).toMatchObject({
      foodBudget: 300, subscriptionCost: 3000, subscriptionDay: 1,
      medicinePct: 25, subscriptionPct: 25, outingPct: 15, savingsPct: 35,
    });
  });
  test("subscription cost and day are checked", () => {
    expect(settingsErrors({ ...DEFAULT_SETTINGS, subscriptionDay: 0 })).toHaveLength(1);
    expect(settingsErrors({ ...DEFAULT_SETTINGS, subscriptionCost: -1 })).toHaveLength(1);
  });
  test("a half-filled subscription is refused", () => {
    expect(settingsErrors({ ...OLD_SETTINGS, subscriptionPct: 0 }).length).toBeGreaterThan(0);
  });
});

describe("events", () => {
  test("an income may say how much was put in Savings", () => {
    expect(eventErrors({ ...ok, type: "income", amount: 500, toSavings: 0 })).toEqual([]);
    expect(eventErrors({ ...ok, type: "income", amount: 500, toSavings: 100 })).toEqual([]);
    expect(eventErrors({ ...ok, type: "income", amount: 500, toSavings: -1 })).toHaveLength(1);
    expect(eventErrors({ ...ok, type: "income", amount: 500, toSavings: 1.5 })).toHaveLength(1);
  });
  test("subscription is a valid spend bucket", () => {
    expect(eventErrors({ ...ok, type: "spend", amount: 3000, bucket: "subscription" })).toEqual([]);
  });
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
