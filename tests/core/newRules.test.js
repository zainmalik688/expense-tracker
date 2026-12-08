// The new money rules (user decision 2026-12-08): food first, then Medicine /
// Subscription / Outing / Savings by %; Savings is chosen by the person; full
// buckets overflow to Savings; leftover food stays; overspending never touches Savings.
import { describe, expect, test } from "vitest";
import { allocateIncomeNew } from "../../src/core/allocate.js";
import { replay } from "../../src/core/replay.js";
import { DEFAULT_SETTINGS } from "../../src/core/validate.js";
import { makeLog } from "./helpers.js";

const base = {
  foodBudget: 300, foodAllocated: 0, medicinePct: 25, subscriptionPct: 25, outingPct: 15,
  room: { medicine: 3000, subscription: 3000, outing: 1000 },
};
const parts = (s) => s.food + s.medicine + s.subscription + s.outing + s.savings;

describe("allocateIncomeNew", () => {
  test("Rs 1,300, saving Rs 200 of the recommended 350: the other 150 goes to Outing", () => {
    expect(allocateIncomeNew(1300, { ...base, toSavings: 200 })).toEqual({
      food: 300, medicine: 250, subscription: 250, outing: 300, savings: 200,
      recommended: 350, saved: 200, overflow: 0, medShort: 0, foodShort: 0,
    });
  });

  test("nothing goes to Savings unless the person chooses it", () => {
    expect(allocateIncomeNew(1300, base)).toMatchObject({ outing: 500, savings: 0, saved: 0, recommended: 350 });
    expect(allocateIncomeNew(1300, { ...base, toSavings: 0 })).toMatchObject({ outing: 500, savings: 0 });
  });

  test("saving more than recommended is limited to the recommendation", () => {
    expect(allocateIncomeNew(1300, { ...base, toSavings: 1000 })).toMatchObject({ outing: 150, savings: 350, saved: 350 });
  });

  test("a full Medicine bucket sends its share to Savings (the example given to the user)", () => {
    const s = allocateIncomeNew(1300, { ...base, foodAllocated: 300, room: { ...base.room, medicine: 0 }, toSavings: 300 });
    expect(s).toMatchObject({ food: 0, medicine: 0, subscription: 325, outing: 350, savings: 625, overflow: 325 });
  });

  test("a full Outing bucket: its share and the unsaved part go to Savings", () => {
    const s = allocateIncomeNew(1300, { ...base, room: { ...base.room, outing: 0 }, toSavings: 0 });
    expect(s).toMatchObject({ outing: 0, savings: 500, overflow: 500 });
  });

  test("Outing nearly full: it fills to the cap and the rest goes to Savings", () => {
    const s = allocateIncomeNew(1300, { ...base, room: { ...base.room, outing: 200 }, toSavings: 0 });
    expect(s).toMatchObject({ outing: 200, savings: 300 });
  });

  test("a full Subscription bucket sends its share to Savings", () => {
    const s = allocateIncomeNew(1300, { ...base, room: { ...base.room, subscription: 100 }, toSavings: 0 });
    expect(s).toMatchObject({ subscription: 100, savings: 150, overflow: 150 });
  });

  test("income below the food budget all goes to food", () => {
    expect(allocateIncomeNew(200, { ...base, toSavings: 50 })).toMatchObject({
      food: 200, medicine: 0, subscription: 0, outing: 0, savings: 0, recommended: 0, foodShort: 100,
    });
  });

  test("rupees are rounded down; the Savings recommendation gets the rest", () => {
    const s = allocateIncomeNew(333, { ...base, foodAllocated: 300 });
    expect(s).toMatchObject({ medicine: 83, subscription: 83, recommended: 118 });
  });

  test("the parts always add up to the income and are never negative", () => {
    for (let i = 0; i < 500; i += 1) {
      const amount = 1 + ((i * 7919) % 50000);
      const ctx = {
        ...base,
        foodAllocated: (i * 37) % 400,
        room: { medicine: (i * 13) % 900, subscription: (i * 17) % 900, outing: (i * 19) % 900 },
        toSavings: (i * 23) % 3000,
      };
      const s = allocateIncomeNew(amount, ctx);
      expect(parts(s)).toBe(amount);
      for (const key of ["food", "medicine", "subscription", "outing", "savings"]) expect(s[key]).toBeGreaterThanOrEqual(0);
      expect(s.medicine).toBeLessThanOrEqual(ctx.room.medicine);
      expect(s.subscription).toBeLessThanOrEqual(ctx.room.subscription);
      expect(s.outing).toBeLessThanOrEqual(ctx.room.outing);
    }
  });
});

const START = "2026-12-07";
const NEXT = "2026-12-08";

function newLog(settings = {}) {
  const log = makeLog();
  log.setup(START, { ...DEFAULT_SETTINGS, ...settings });
  return log;
}

describe("replay with the new rules", () => {
  test("one income with a chosen saving", () => {
    const log = newLog();
    log.income(START, 1300, 200);
    const r = replay(log.events, START);
    expect(r.newRules).toBe(true);
    expect(r.balances).toEqual({ medicine: 250, food: 300, subscription: 250, outing: 300, savings: 200 });
  });

  test("leftover food stays in Food at midnight", () => {
    const log = newLog();
    log.income(START, 300);
    log.income(NEXT, 300);
    const r = replay(log.events, NEXT);
    expect(r.balances.food).toBe(600);
    expect(r.balances.savings).toBe(0);
    expect(r.days[0].leftoverFood).toBe(0);
  });

  test("overspending a bucket makes it negative and never touches Savings", () => {
    const log = newLog();
    log.income(START, 1300, 350);
    const spend = log.spend(START, "outing", 300);
    const r = replay(log.events, START);
    expect(r.balances.outing).toBe(-150);
    expect(r.balances.savings).toBe(350);
    expect(r.results[spend.id]).toEqual({ fromSavings: 0, red: true });
  });

  test("spending within a bucket is not red", () => {
    const log = newLog();
    log.income(START, 1300, 200);
    const spend = log.spend(START, "subscription", 250);
    const r = replay(log.events, START);
    expect(r.balances.subscription).toBe(0);
    expect(r.results[spend.id]).toEqual({ fromSavings: 0, red: false });
  });

  test("a full Medicine bucket overflows to Savings on a later day", () => {
    const log = newLog({ medicineCost: 300 });
    log.income(START, 1300);
    log.income(NEXT, 1300);
    const r = replay(log.events, NEXT);
    expect(r.balances.medicine).toBe(300);
    expect(r.balances.savings).toBe(200);
    expect(r.balances.outing).toBe(1000);
    expect(r.room).toEqual({ medicine: 0, subscription: 2500, outing: 0 });
  });

  test("bought medicine for more than the balance: Medicine goes negative, Savings untouched", () => {
    const log = newLog();
    log.income(START, 1300, 350);
    const bought = log.boughtMedicine(START, 400);
    const r = replay(log.events, START);
    expect(r.balances.medicine).toBe(-150);
    expect(r.balances.savings).toBe(350);
    expect(r.results[bought.id]).toEqual({ fromSavings: 0, red: true });
  });

  test("switching to the new rules keeps earlier incomes as they were", () => {
    const log = makeLog();
    log.setup(START); // old rules
    const first = log.income(START, 1300);
    log.settings(START, DEFAULT_SETTINGS); // switch on the new rules
    const second = log.income(START, 1300, 0);
    const r = replay(log.events, START);
    expect(r.results[first.id].split).toMatchObject({ food: 300, medicine: 300, outing: 200, savings: 500 });
    expect(r.results[second.id].split).toMatchObject({ food: 0, medicine: 325, subscription: 325, outing: 650, savings: 0 });
    expect(r.balances).toEqual({ medicine: 625, food: 300, subscription: 325, outing: 850, savings: 500 });
  });

  test("old rules still sweep leftover food to Savings", () => {
    const log = makeLog();
    log.setup(START);
    log.income(START, 300);
    const r = replay(log.events, NEXT);
    expect(r.newRules).toBe(false);
    expect(r.balances).toMatchObject({ food: 0, savings: 300 });
  });
});
