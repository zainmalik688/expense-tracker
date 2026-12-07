import { describe, expect, test } from "vitest";
import { safeToSpend } from "../../src/core/safeToSpend.js";

const base = { foodBudget: 500, foodSpent: 0, foodBalance: 0, medTarget: 120, savings: 5000, avgIncome30: 1600 };

describe("safeToSpend (corrected formula, Q7)", () => {
  test("#6 zero-income day with good history: full budget", () => {
    expect(safeToSpend(base)).toBe(500);
  });
  test("#7 zero-income day with low history: 400 − 120 = 280", () => {
    expect(safeToSpend({ ...base, avgIncome30: 400 })).toBe(280);
  });
  test("never more than the budget LEFT today (the spec bug)", () => {
    expect(safeToSpend({ ...base, foodSpent: 300, foodBalance: 200, avgIncome30: 100000 })).toBe(200);
  });
  test("not enough history: food balance only", () => {
    expect(safeToSpend({ ...base, foodBalance: 150, avgIncome30: null })).toBe(150);
  });
  test("medicine money is never counted", () => {
    expect(safeToSpend({ ...base, avgIncome30: 100, medTarget: 120 })).toBe(0);
  });
  test("support never exceeds Savings", () => {
    expect(safeToSpend({ ...base, savings: 50 })).toBe(50);
    expect(safeToSpend({ ...base, savings: -700 })).toBe(0);
  });
  test("budget already spent → 0", () => {
    expect(safeToSpend({ ...base, foodSpent: 600, foodBalance: 0 })).toBe(0);
  });
});
