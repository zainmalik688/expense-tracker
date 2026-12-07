import { describe, expect, test } from "vitest";
import { allocateIncome } from "../../src/core/allocate.js";

const base = { medTarget: 120, medAllocated: 0, foodBudget: 500, foodAllocated: 0, outingCap: 1000, outingBalance: 600 };

describe("allocateIncome (PROPOSAL §3.12)", () => {
  test("#1 normal day", () => {
    expect(allocateIncome(2000, base)).toEqual({
      medicine: 120, food: 500, outing: 400, savings: 980, medShort: 0, foodShort: 0,
    });
  });

  test("#2 low income: medicine first, food short by 220", () => {
    expect(allocateIncome(400, base)).toEqual({
      medicine: 120, food: 280, outing: 0, savings: 0, medShort: 0, foodShort: 220,
    });
  });

  test("#3 very low income: medicine short by 40, food short by 500", () => {
    expect(allocateIncome(80, base)).toEqual({
      medicine: 80, food: 0, outing: 0, savings: 0, medShort: 40, foodShort: 500,
    });
  });

  test("#4 a second entry continues from the first", () => {
    const first = allocateIncome(300, base);
    expect(first).toMatchObject({ medicine: 120, food: 180, outing: 0, savings: 0 });
    const second = allocateIncome(1500, { ...base, medAllocated: 120, foodAllocated: 180 });
    expect(second).toEqual({ medicine: 0, food: 320, outing: 400, savings: 780, medShort: 0, foodShort: 0 });
  });

  test("#5 outing already full: no top-up", () => {
    expect(allocateIncome(2000, { ...base, outingBalance: 1000 })).toMatchObject({ outing: 0, savings: 1380 });
  });

  test("outing above the cap (cap lowered): no top-up, nothing taken back", () => {
    expect(allocateIncome(2000, { ...base, outingBalance: 1500 })).toMatchObject({ outing: 0, savings: 1380 });
  });

  test("income exactly the medicine share leaves food short", () => {
    expect(allocateIncome(120, base)).toMatchObject({ medicine: 120, food: 0, foodShort: 500 });
  });

  test("everything full: all to savings", () => {
    const full = { ...base, medAllocated: 120, foodAllocated: 500, outingBalance: 1000 };
    expect(allocateIncome(700, full)).toEqual({ medicine: 0, food: 0, outing: 0, savings: 700, medShort: 0, foodShort: 0 });
  });

  test("the parts always add up to the income", () => {
    for (const amount of [1, 79, 120, 619, 1019, 5000]) {
      const s = allocateIncome(amount, base);
      expect(s.medicine + s.food + s.outing + s.savings).toBe(amount);
    }
  });
});
