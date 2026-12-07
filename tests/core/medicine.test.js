import { describe, expect, test } from "vitest";
import { daysLeft, dailyTarget } from "../../src/core/medicine.js";

describe("daysLeft", () => {
  test("days before the purchase date", () => {
    expect(daysLeft("2026-12-07", "2027-01-01")).toBe(25);
  });
  test("on the purchase date it is 1 (everything due today)", () => {
    expect(daysLeft("2027-01-01", "2027-01-01")).toBe(1);
  });
  test("overdue is also 1", () => {
    expect(daysLeft("2027-01-05", "2027-01-01")).toBe(1);
  });
});

describe("dailyTarget", () => {
  test("normal share: 3,000 over 25 days = 120", () => {
    expect(dailyTarget(3000, 0, "2026-12-07", "2027-01-01")).toBe(120);
  });
  test("a shortfall is re-spread by the formula (Option A): 2,920 over 24 days = 122", () => {
    expect(dailyTarget(3000, 80, "2026-12-08", "2027-01-01")).toBe(122);
  });
  test("rounds up", () => {
    expect(dailyTarget(100, 0, "2026-12-29", "2027-01-01")).toBe(34);
  });
  test("cost 0 or balance already enough → 0", () => {
    expect(dailyTarget(0, 0, "2026-12-07", "2027-01-01")).toBe(0);
    expect(dailyTarget(3000, 3000, "2026-12-07", "2027-01-01")).toBe(0);
    expect(dailyTarget(3000, 3500, "2026-12-07", "2027-01-01")).toBe(0);
  });
  test("on the purchase date everything missing is due", () => {
    expect(dailyTarget(3000, 2880, "2027-01-01", "2027-01-01")).toBe(120);
  });
});
