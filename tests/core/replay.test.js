import { describe, expect, test } from "vitest";
import { replay } from "../../src/core/replay.js";
import { addDays } from "../../src/core/dates.js";
import { makeLog, allNumbers } from "./helpers.js";

// Setup on 7 Dec 2026 with the defaults: medicine 3,000 on the 1st, food 300, outing cap 1,000,
// and what is left after food shared Medicine 30% / Outing 20% / Savings 50%.
// The first purchase date is 1 Jan 2027, 25 days away, so the daily medicine share is 120
// (shown as information only: medicine gets its %, it is not guaranteed).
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
    expect(r.balances).toEqual({ medicine: 0, food: 0, subscription: 0, outing: 0, savings: 0 });
  });

  test("one income: food first, then 30/20/50 of the rest", () => {
    const log = makeLog();
    log.setup(START);
    const e = log.income(START, 2000);
    const r = replay(log.events, START);
    expect(r.results[e.id].split).toMatchObject({ medicine: 510, food: 300, outing: 340, savings: 850 });
    expect(r.balances).toEqual({ medicine: 510, food: 300, subscription: 0, outing: 340, savings: 850 });
    expect(r.results[e.id].red).toBe(false);
  });

  test("the medicine share stays fixed for the day; medShort shows how far behind it is", () => {
    const log = makeLog();
    log.setup(START);
    log.income(START, 100); // all to food
    expect(replay(log.events, START).today.medShort).toBe(120);
    const second = log.income(START, 1000); // food 200, then 800 shared
    const r = replay(log.events, START);
    expect(r.results[second.id].split).toMatchObject({ food: 200, medicine: 240, outing: 160, savings: 400 });
    expect(r.today).toMatchObject({ medTarget: 120, medShort: 0 });
  });

  test("low income: red only because food is short", () => {
    const log = makeLog();
    log.setup(START);
    const e = log.income(START, 80);
    const r = replay(log.events, START);
    expect(r.results[e.id]).toMatchObject({ red: true, split: { food: 80, medShort: 120, foodShort: 220 } });
    expect(r.today).toMatchObject({ medShort: 120, foodShort: 220 });
    const full = log.income(START, 220);
    expect(replay(log.events, START).results[full.id].red).toBe(false); // medicine behind is not red
  });

  test("events on the same day run in time order, not array order", () => {
    const log = makeLog();
    log.setup(START);
    const late = log.income(START, 1000);
    const early = log.income(START, 50);
    early.at = late.at - 500; // entered earlier in the day (still after the setup)
    const r = replay(log.events, START);
    expect(r.results[early.id].split.food).toBe(50);
    expect(r.results[late.id].split).toMatchObject({ food: 250, medicine: 225 });
  });
});

describe("medicine cycle", () => {
  test("a shortfall is re-spread, never counted twice (Option A)", () => {
    const log = makeLog();
    log.setup(START);
    log.income(START, 80);
    expect(replay(log.events, "2026-12-08").today.medTarget).toBe(125); // 3,000 over 24 days
  });

  test("medicine gets its % every day, even past the monthly cost", () => {
    const log = makeLog();
    log.setup(START);
    incomeEveryDay(log, START, "2026-12-31", 1300); // 25 days of 300 medicine
    const r = replay(log.events, "2027-01-01");
    expect(r.balances.medicine).toBe(7500);
    expect(r.today.medTarget).toBe(0);
  });

  test("on the purchase date everything missing is due; the day after it is overdue", () => {
    const log = makeLog();
    log.setup("2026-12-25");
    expect(replay(log.events, "2027-01-01")).toMatchObject({ overdue: false, today: { medTarget: 3000 } });
    expect(replay(log.events, "2027-01-02")).toMatchObject({ overdue: true, today: { medTarget: 3000 } });
  });

  test("bought medicine: subtracts, takes the extra from Savings, starts the next cycle tomorrow", () => {
    const log = makeLog();
    log.setup("2026-12-25");
    log.income("2027-01-01", 1300); // medicine 300
    const bought = log.boughtMedicine("2027-01-01", 400);
    const after = log.income("2027-01-01", 1000); // food is full: 1,000 shared
    const r = replay(log.events, "2027-01-01");
    expect(r.results[bought.id]).toEqual({ fromSavings: 100, red: true });
    expect(r.nextPurchase).toBe("2027-02-01");
    expect(r.results[after.id].split.medicine).toBe(300);
    expect(r.balances.medicine).toBe(300);
    expect(r.today.medShort).toBe(0);
    expect(replay(log.events, "2027-01-02").today.medTarget).toBe(90); // 2,700 still needed over 30 days
  });

  test("after buying, medicine is not behind for the rest of the day (Q5)", () => {
    const log = makeLog();
    log.setup("2026-12-25");
    log.boughtMedicine("2027-01-01", 3000); // nothing collected yet: all from Savings
    const income = log.income("2027-01-01", 1000);
    const r = replay(log.events, "2027-01-01");
    expect(r.results[income.id].split.medicine).toBe(210);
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
    log.income(START, 500); // food 300, then medicine 60, outing 40, savings 100
    const spend = log.spend(START, "food", 100);
    const r = replay(log.events, "2026-12-08");
    expect(r.results[spend.id].red).toBe(false);
    expect(r.days[0].leftoverFood).toBe(200);
    expect(r.balances).toMatchObject({ food: 0, savings: 300 });
  });

  test("days the app was closed are still closed one by one", () => {
    const log = makeLog();
    log.setup(START);
    log.income(START, 2000);
    const r = replay(log.events, "2026-12-12");
    expect(r.days.map((d) => d.date)).toEqual([
      "2026-12-07", "2026-12-08", "2026-12-09", "2026-12-10", "2026-12-11", "2026-12-12",
    ]);
    expect(r.balances.savings).toBe(1150); // 850 + 300 unspent food
  });

  test("editing or deleting a past entry changes every later number", () => {
    const log = makeLog();
    log.setup("2026-12-05");
    const e = log.income("2026-12-05", 300);
    expect(replay(log.events, "2026-12-08").balances.savings).toBe(300); // all food, swept at midnight
    e.amount = 3000;
    expect(replay(log.events, "2026-12-08").balances.savings).toBe(1650); // 1,350 + 300 food
    log.events.splice(log.events.indexOf(e), 1);
    expect(replay(log.events, "2026-12-08").balances.savings).toBe(0);
  });

  test("a settings change never rewrites the past", () => {
    const log = makeLog();
    log.setup(START);
    const first = log.income(START, 2000);
    log.settings("2026-12-08", { foodBudget: 200, medicinePct: 0, outingPct: 50, savingsPct: 50 });
    const second = log.income("2026-12-08", 2000);
    const r = replay(log.events, "2026-12-08");
    expect(r.results[first.id].split).toMatchObject({ food: 300, medicine: 510 });
    expect(r.results[second.id].split).toMatchObject({ food: 200, medicine: 0, outing: 660, savings: 1140 });
  });

  test("settings saved before the percentages existed use 30/20/50", () => {
    const log = makeLog();
    const setup = log.setup(START);
    for (const key of ["medicinePct", "outingPct", "savingsPct"]) delete setup.settings[key];
    const e = log.income(START, 1300);
    const r = replay(log.events, START);
    expect(r.settings).toMatchObject({ medicinePct: 30, outingPct: 20, savingsPct: 50 });
    expect(r.results[e.id].split).toMatchObject({ medicine: 300, outing: 200, savings: 500 });
  });

  test("lowering the outing cap below the balance keeps the extra (Q8)", () => {
    const log = makeLog();
    log.setup(START);
    log.income(START, 2000); // outing 340
    log.settings(START, { outingCap: 200 });
    const e = log.income(START, 1000);
    const r = replay(log.events, START);
    expect(r.results[e.id].split).toMatchObject({ medicine: 300, outing: 0, savings: 700 });
    expect(r.balances.outing).toBe(340);
  });
});

describe("spending", () => {
  test("overspending a bucket takes the extra from Savings, flagged red", () => {
    const log = makeLog();
    log.setup(START);
    log.income(START, 2000); // outing 340, savings 850
    const outing = log.spend(START, "outing", 1500);
    const other = log.spend(START, "other", 100, "made-up note");
    const r = replay(log.events, START);
    expect(r.results[outing.id]).toEqual({ fromSavings: 1160, red: true });
    expect(r.results[other.id]).toEqual({ fromSavings: 100, red: true });
    expect(r.balances).toMatchObject({ outing: 0, savings: -410 }); // negative allowed (Q6)
  });

  test("medicine spending within the balance is fine; beyond it is red", () => {
    const log = makeLog();
    log.setup(START);
    log.income(START, 2000); // medicine 510
    const small = log.spend(START, "medicine", 500);
    const big = log.spend(START, "medicine", 100);
    const r = replay(log.events, START);
    expect(r.results[small.id]).toEqual({ fromSavings: 0, red: false });
    expect(r.results[big.id]).toEqual({ fromSavings: 90, red: true });
  });

  test("negative Savings is repaid by later income", () => {
    const log = makeLog();
    log.setup(START);
    log.withdraw(START, 1000, "made-up reason");
    expect(replay(log.events, START).balances.savings).toBe(-1000);
    log.income("2026-12-08", 5000); // food 300, then medicine 1410, outing 940, savings 2350
    expect(replay(log.events, "2026-12-08").balances.savings).toBe(1350);
  });

  test("food paid from Savings counts as today's food money", () => {
    const log = makeLog();
    log.setup(START);
    const spend = log.spend(START, "food", 300); // no income yet, no history: safe is 0
    const income = log.income(START, 2000);
    const r = replay(log.events, START);
    expect(r.results[spend.id]).toEqual({ fromSavings: 300, red: true });
    expect(r.results[income.id].split).toMatchObject({ food: 0, medicine: 600, outing: 400, savings: 1000 });
    expect(r.today.foodShort).toBe(0);
    expect(r.balances.savings).toBe(700);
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
    expect(r.today.medTarget).toBe(0); // medicine already holds more than the monthly cost
    expect(r.safeToSpend).toBe(300);

    const over = log.spend(START, "food", 400);
    expect(replay(log.events, START).results[over.id].red).toBe(true);
  });

  test("with under 7 days of history only today's food money is safe", () => {
    const log = makeLog();
    log.setup(START);
    log.income(START, 200); // all to food
    expect(replay(log.events, START).safeToSpend).toBe(200);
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
