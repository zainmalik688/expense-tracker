import { describe, expect, test } from "vitest";
import { replay } from "../../src/core/replay.js";
import { addDays } from "../../src/core/dates.js";
import { makeLog, allNumbers } from "./helpers.js";

// Setup on 7 Dec 2026 with the defaults: medicine 3,000 on the 1st, food 500, outing cap 1,000.
// The first purchase date is 1 Jan 2027, 25 days away, so the first share is 120.
const START = "2026-12-07";

function incomeEveryDay(log, from, to, amount) {
  for (let date = from; date <= to; date = addDays(date, 1)) log.income(date, amount);
}

describe("normal days", () => {
  test("setup only", () => {
    const log = makeLog();
    log.setup(START);
    const r = replay(log.events, START);
    expect(r.nextPurchase).toBe("2027-01-01");
    expect(r.today.medTarget).toBe(120);
    expect(r.balances).toEqual({ medicine: 0, food: 0, outing: 0, savings: 0 });
  });

  test("one income fills every bucket in order", () => {
    const log = makeLog();
    log.setup(START);
    const e = log.income(START, 2000);
    const r = replay(log.events, START);
    expect(r.results[e.id].split).toMatchObject({ medicine: 120, food: 500, outing: 1000, savings: 380 });
    expect(r.balances).toEqual({ medicine: 120, food: 500, outing: 1000, savings: 380 });
    expect(r.results[e.id].red).toBe(false);
  });

  test("the medicine target stays fixed across entries in one day", () => {
    const log = makeLog();
    log.setup(START);
    log.income(START, 100);
    const second = log.income(START, 1000);
    const r = replay(log.events, START);
    expect(r.results[second.id].split.medicine).toBe(20);
    expect(r.balances.medicine).toBe(120);
  });

  test("low income shows a red shortfall with exact amounts", () => {
    const log = makeLog();
    log.setup(START);
    const e = log.income(START, 80);
    const r = replay(log.events, START);
    expect(r.results[e.id]).toMatchObject({ red: true, split: { medShort: 40, foodShort: 500 } });
    expect(r.today).toMatchObject({ medShort: 40, foodShort: 500 });
  });

  test("events on the same day run in time order, not array order", () => {
    const log = makeLog();
    log.setup(START);
    const late = log.income(START, 1000);
    const early = log.income(START, 50);
    early.at = late.at - 500; // entered earlier in the day (still after the setup)
    const r = replay(log.events, START);
    expect(r.results[early.id].split.medicine).toBe(50);
    expect(r.results[late.id].split.medicine).toBe(70);
  });
});

describe("medicine cycle", () => {
  test("a shortfall is re-spread, never counted twice (Option A)", () => {
    const log = makeLog();
    log.setup(START);
    log.income(START, 80);
    expect(replay(log.events, "2026-12-08").today.medTarget).toBe(122);
  });

  test("daily shares add up to exactly the monthly cost by the purchase date", () => {
    for (const cost of [3000, 1000, 2999, 7]) {
      const log = makeLog();
      log.setup(START, { medicineCost: cost });
      incomeEveryDay(log, START, "2026-12-31", 100000);
      const r = replay(log.events, "2027-01-01");
      expect(r.balances.medicine).toBe(cost);
      expect(r.today.medTarget).toBe(0);
    }
  });

  test("on the purchase date everything missing is due; the day after it is overdue", () => {
    const log = makeLog();
    log.setup("2026-12-25");
    expect(replay(log.events, "2027-01-01")).toMatchObject({ overdue: false, today: { medTarget: 3000 } });
    expect(replay(log.events, "2027-01-02")).toMatchObject({ overdue: true, today: { medTarget: 3000 } });
  });

  test("bought medicine: subtracts, takes the extra from Savings, starts the next cycle tomorrow", () => {
    const log = makeLog();
    log.setup(START);
    incomeEveryDay(log, START, "2027-01-01", 10000);
    const bought = log.boughtMedicine("2027-01-01", 3100);
    const after = log.income("2027-01-01", 1000);
    const r = replay(log.events, "2027-01-01");
    expect(r.results[bought.id]).toEqual({ fromSavings: 100, red: true });
    expect(r.balances.medicine).toBe(0);
    expect(r.nextPurchase).toBe("2027-02-01");
    expect(r.results[after.id].split.medicine).toBe(0);
    expect(r.today.medShort).toBe(0);
    expect(replay(log.events, "2027-01-02").today.medTarget).toBe(100); // 3,000 over 30 days
  });

  test("after buying, income the same day collects nothing more for medicine (Q5)", () => {
    const log = makeLog();
    log.setup("2026-12-25");
    log.boughtMedicine("2027-01-01", 3000); // nothing collected yet: all from Savings
    const income = log.income("2027-01-01", 1000);
    const r = replay(log.events, "2027-01-01");
    expect(r.results[income.id].split.medicine).toBe(0);
    expect(r.today.medShort).toBe(0);
  });

  test("changing the purchase day applies from tomorrow", () => {
    const log = makeLog();
    log.setup(START);
    log.settings("2026-12-08", { purchaseDay: 15 });
    const r8 = replay(log.events, "2026-12-08");
    expect(r8.nextPurchase).toBe("2026-12-15");
    expect(r8.today.medTarget).toBe(125); // fixed at the start of the day: 3,000 / 24
    expect(replay(log.events, "2026-12-09").today.medTarget).toBe(500); // 3,000 / 6
  });
});

describe("midnight and history", () => {
  test("unspent food moves to Savings at midnight", () => {
    const log = makeLog();
    log.setup(START);
    log.income(START, 500); // medicine 120, food 380
    const spend = log.spend(START, "food", 100);
    const r = replay(log.events, "2026-12-08");
    expect(r.results[spend.id].red).toBe(false);
    expect(r.days[0].leftoverFood).toBe(280);
    expect(r.balances).toMatchObject({ food: 0, savings: 280 });
  });

  test("days the app was closed are still closed one by one", () => {
    const log = makeLog();
    log.setup(START);
    log.income(START, 2000);
    const r = replay(log.events, "2026-12-12");
    expect(r.days.map((d) => d.date)).toEqual([
      "2026-12-07", "2026-12-08", "2026-12-09", "2026-12-10", "2026-12-11", "2026-12-12",
    ]);
    expect(r.balances.savings).toBe(880);
  });

  test("editing or deleting a past entry changes every later number", () => {
    const log = makeLog();
    log.setup("2026-12-05");
    const e = log.income("2026-12-05", 300);
    expect(replay(log.events, "2026-12-08").balances.savings).toBe(188); // 112 medicine, 188 food swept
    e.amount = 3000;
    expect(replay(log.events, "2026-12-08").balances.savings).toBe(1888);
    log.events.splice(log.events.indexOf(e), 1);
    expect(replay(log.events, "2026-12-08").balances.savings).toBe(0);
  });

  test("a settings change never rewrites the past", () => {
    const log = makeLog();
    log.setup(START);
    const first = log.income(START, 2000);
    log.settings("2026-12-08", { foodBudget: 300 });
    const second = log.income("2026-12-08", 2000);
    const r = replay(log.events, "2026-12-08");
    expect(r.results[first.id].split.food).toBe(500);
    expect(r.results[second.id].split.food).toBe(300);
  });

  test("lowering the outing cap below the balance keeps the extra (Q8)", () => {
    const log = makeLog();
    log.setup(START);
    log.income(START, 2000);
    log.settings(START, { outingCap: 500 });
    const e = log.income(START, 1000);
    const r = replay(log.events, START);
    expect(r.results[e.id].split).toMatchObject({ outing: 0, savings: 1000 });
    expect(r.balances.outing).toBe(1000);
  });
});

describe("spending", () => {
  test("overspending a bucket takes the extra from Savings, flagged red", () => {
    const log = makeLog();
    log.setup(START);
    log.income(START, 2000); // outing 1000, savings 380
    const outing = log.spend(START, "outing", 1500);
    const other = log.spend(START, "other", 100, "made-up note");
    const r = replay(log.events, START);
    expect(r.results[outing.id]).toEqual({ fromSavings: 500, red: true });
    expect(r.results[other.id]).toEqual({ fromSavings: 100, red: true });
    expect(r.balances).toMatchObject({ outing: 0, savings: -220 }); // negative allowed (Q6)
  });

  test("medicine spending within the balance is fine; beyond it is red", () => {
    const log = makeLog();
    log.setup(START);
    log.income(START, 2000); // medicine 120
    const small = log.spend(START, "medicine", 100);
    const big = log.spend(START, "medicine", 100);
    const r = replay(log.events, START);
    expect(r.results[small.id]).toEqual({ fromSavings: 0, red: false });
    expect(r.results[big.id]).toEqual({ fromSavings: 80, red: true });
  });

  test("negative Savings is repaid by later income", () => {
    const log = makeLog();
    log.setup(START);
    log.withdraw(START, 1000, "made-up reason");
    expect(replay(log.events, START).balances.savings).toBe(-1000);
    log.income("2026-12-08", 5000); // 125 medicine, 500 food, 1000 outing, 3375 savings
    expect(replay(log.events, "2026-12-08").balances.savings).toBe(2375);
  });

  test("food paid from Savings counts as today's food money", () => {
    const log = makeLog();
    log.setup(START);
    const spend = log.spend(START, "food", 300); // no income yet, no history: safe is 0
    const income = log.income(START, 2000);
    const r = replay(log.events, START);
    expect(r.results[spend.id]).toEqual({ fromSavings: 300, red: true });
    expect(r.results[income.id].split).toMatchObject({ medicine: 120, food: 200, outing: 1000, savings: 680 });
    expect(r.today.foodShort).toBe(0);
    expect(r.balances.savings).toBe(380);
  });

  test("deposits go to Savings and are not income (Q9)", () => {
    const log = makeLog();
    log.setup(START);
    log.deposit(START, 5000, "made-up note");
    const r = replay(log.events, START);
    expect(r.balances.savings).toBe(5000);
    expect(r.today.income).toBe(0);
    expect(r.days[0].savingsIn).toBe(5000);
  });

  test("buying a finished goal leaves Savings but not the savings average", () => {
    const log = makeLog();
    log.setup(START);
    log.deposit(START, 5000);
    const e = log.boughtGoal(START, 4000, "g1");
    const r = replay(log.events, START);
    expect(r.results[e.id]).toEqual({ fromSavings: 4000, red: false });
    expect(r.balances.savings).toBe(1000);
    expect(r.days[0].savingsOut).toBe(0);
  });
});

describe("safe to spend with history", () => {
  test("a zero-income day after a month of steady income", () => {
    const log = makeLog();
    log.setup("2026-11-01");
    incomeEveryDay(log, "2026-11-01", "2026-12-06", 1600);
    log.boughtMedicine("2026-12-01", 3000);
    const r = replay(log.events, START);
    expect(r.averages.income30).toBe(1600);
    expect(r.today.medTarget).toBe(100);
    expect(r.safeToSpend).toBe(500);

    const over = log.spend(START, "food", 600);
    expect(replay(log.events, START).results[over.id].red).toBe(true);
  });

  test("with under 7 days of history only today's food money is safe", () => {
    const log = makeLog();
    log.setup(START);
    log.income(START, 300); // medicine 120, food 180
    expect(replay(log.events, START).safeToSpend).toBe(180);
  });
});

describe("bad input", () => {
  test("the first event must be the setup", () => {
    const log = makeLog();
    log.income(START, 100);
    log.setup(START);
    log.events[0].date = "2026-12-06";
    expect(() => replay(log.events, START)).toThrow(/setup/);
  });
  test("future-dated events are refused", () => {
    const log = makeLog();
    log.setup(START);
    log.income("2026-12-08", 100);
    expect(() => replay(log.events, START)).toThrow(/after today/);
  });
  test("only one setup", () => {
    const log = makeLog();
    log.setup(START);
    log.setup(START);
    expect(() => replay(log.events, START)).toThrow(/only one setup/);
  });
  test("invalid amounts are refused", () => {
    const log = makeLog();
    log.setup(START);
    log.income(START, 12.5);
    expect(() => replay(log.events, START)).toThrow(/Invalid event/);
  });
});

test("every number in the result is a whole number", () => {
  const log = makeLog();
  log.setup("2026-11-03", { medicineCost: 2999 });
  incomeEveryDay(log, "2026-11-03", "2026-12-06", 777);
  log.spend("2026-12-02", "food", 333);
  log.spend("2026-12-03", "other", 91);
  log.withdraw("2026-12-04", 55, "made-up reason");
  const numbers = allNumbers(replay(log.events, START));
  expect(numbers.length).toBeGreaterThan(100);
  expect(numbers.every(Number.isSafeInteger)).toBe(true);
});
