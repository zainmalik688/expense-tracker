import { describe, expect, test } from "vitest";
import { buildSummary } from "../../src/core/summary.js";
import { computeView } from "../../src/core/view.js";
import { makeLog, allNumbers } from "./helpers.js";

const TODAY = "2026-12-07";

function sample() {
  const log = makeLog();
  log.setup(TODAY);
  log.income(TODAY, 2000);
  log.spend(TODAY, "food", 200, "SECRET-NOTE lunch with a friend");
  log.spend(TODAY, "other", 150, "SECRET-NOTE gift");
  log.deposit(TODAY, 1000, "SECRET-NOTE from home");
  log.withdraw(TODAY, 100, "SECRET-REASON doctor");
  const goals = [{ id: "g1", name: "SECRET-GOAL new laptop", amount: 20000, order: 1 }];
  return buildSummary(computeView(log.events, goals, TODAY), TODAY);
}

describe("chat summary (numbers only)", () => {
  test("contains no notes, reasons or goal names", () => {
    expect(JSON.stringify(sample())).not.toMatch(/SECRET/);
  });

  test("has exactly the fields of PROPOSAL §8.3", () => {
    const s = sample();
    expect(Object.keys(s).sort()).toEqual(
      [
        "averages", "balances", "currency", "food", "goals", "medicine", "outing_cap",
        "red_flags_last_7d", "safe_to_spend_today", "shortfalls", "today", "today_split",
      ].sort(),
    );
    expect(Object.keys(s.goals[0]).sort()).toEqual(["amount", "done", "eta_days", "left", "position", "saved"]);
  });

  test("values", () => {
    const s = sample();
    expect(s.today_split).toEqual({ income_total: 2000, medicine: 120, food: 500, outing: 1000, savings: 380 });
    expect(s.medicine).toEqual({
      monthly_cost: 3000, days_to_purchase: 25, daily_target_today: 120, still_needed_this_cycle: 2880, overdue: false,
    });
    expect(s.food).toEqual({ daily_budget: 500, spent_today: 200 });
    expect(s.balances.savings).toBe(1130); // 380 − 150 + 1000 − 100
    expect(s.averages).toMatchObject({ days_of_data: 0, income_7d: null, income_30d: null });
    expect(s.goals[0]).toEqual({ position: 1, amount: 20000, saved: 1130, left: 18870, eta_days: null, done: false });
    expect(s.red_flags_last_7d).toEqual({ other_spend_total: 150, withdrawals_total: 100 });
  });

  test("every number is a whole number", () => {
    expect(allNumbers(sample()).every(Number.isSafeInteger)).toBe(true);
  });
});
