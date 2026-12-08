import { describe, expect, test } from "vitest";
import { allocateIncome } from "../../src/core/allocate.js";

// Food budget 300, then Medicine 30% / Outing 20% / Savings 50% of the rest.
const base = {
  medTarget: 120, medAllocated: 0, foodBudget: 300, foodAllocated: 0,
  outingCap: 1000, outingBalance: 0, medicinePct: 30, outingPct: 20,
};

describe("allocateIncome: food first, then % of the rest", () => {
  test("Rs 1,300: 300 food, then 30/20/50 of 1,000", () => {
    expect(allocateIncome(1300, base)).toEqual({
      medicine: 300, food: 300, outing: 200, savings: 500, medShort: 0, foodShort: 0,
    });
  });

  test("income below the food budget all goes to food", () => {
    expect(allocateIncome(200, base)).toEqual({
      medicine: 0, food: 200, outing: 0, savings: 0, medShort: 120, foodShort: 100,
    });
  });

  test("a second income tops food up only to the budget", () => {
    const second = allocateIncome(600, { ...base, foodAllocated: 200 });
    expect(second).toMatchObject({ food: 100, medicine: 150, outing: 100, savings: 250 });
  });

  test("food already full: everything is shared by %", () => {
    expect(allocateIncome(1000, { ...base, foodAllocated: 300 })).toMatchObject({
      food: 0, medicine: 300, outing: 200, savings: 500,
    });
  });

  test("rupees are rounded down for medicine and outing; savings gets the rest", () => {
    expect(allocateIncome(301, base)).toMatchObject({ food: 300, medicine: 0, outing: 0, savings: 1 });
    expect(allocateIncome(333, base)).toMatchObject({ medicine: 9, outing: 6, savings: 18 });
  });

  test("outing fund near its cap: the extra goes to savings", () => {
    expect(allocateIncome(1300, { ...base, outingBalance: 950 })).toMatchObject({ outing: 50, savings: 650 });
  });

  test("outing above the cap (cap lowered): nothing added, nothing taken back", () => {
    expect(allocateIncome(1300, { ...base, outingBalance: 1500 })).toMatchObject({ outing: 0, savings: 700 });
  });

  test("other percentages are respected", () => {
    expect(allocateIncome(1300, { ...base, medicinePct: 0, outingPct: 0 })).toMatchObject({ medicine: 0, outing: 0, savings: 1000 });
    expect(allocateIncome(1300, { ...base, medicinePct: 100, outingPct: 0 })).toMatchObject({ medicine: 1000, savings: 0 });
  });

  test("medShort only reports how far medicine is behind its daily share", () => {
    expect(allocateIncome(500, base)).toMatchObject({ medicine: 60, medShort: 60 });
  });

  test("the parts always add up to the income and are never negative", () => {
    for (const amount of [1, 79, 120, 299, 300, 301, 619, 1019, 5000, 123457]) {
      for (const outingBalance of [0, 950, 2000]) {
        const s = allocateIncome(amount, { ...base, outingBalance });
        expect(s.medicine + s.food + s.outing + s.savings).toBe(amount);
        expect(Math.min(s.medicine, s.food, s.outing, s.savings)).toBeGreaterThanOrEqual(0);
      }
    }
  });
});
