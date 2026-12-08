import { describe, expect, test } from "vitest";
import { buildSummary } from "../../src/core/summary.js";
import { computeView } from "../../src/core/view.js";
import { makeLog, allNumbers } from "./helpers.js";
import { DEFAULT_SETTINGS } from "../../src/core/validate.js";
import { chatRequest } from "../../api/_lib/schema.js";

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
        "red_flags_last_7d", "safe_to_spend_today", "shortfalls", "split_rule", "subscription", "today", "today_split",
        "totals",
      ].sort(),
    );
    expect(Object.keys(s.goals[0]).sort()).toEqual(["amount", "done", "eta_days", "left", "position", "saved"]);
  });

  test("values", () => {
    const s = sample();
    expect(s.today_split).toEqual({ income_total: 2000, medicine: 510, food: 300, subscription: 0, outing: 340, savings: 850 });
    expect(s.split_rule).toEqual({
      food_first: 300, medicine_pct: 30, subscription_pct: 0, outing_pct: 20, savings_pct: 50, savings_chosen_by_user: false,
    });
    expect(s.subscription).toBeNull();
    expect(s.medicine).toEqual({
      monthly_cost: 3000, days_to_purchase: 25, daily_target_today: 120, still_needed_this_cycle: 2490, overdue: false,
    });
    expect(s.food).toEqual({ daily_budget: 300, spent_today: 200 });
    expect(s.balances.savings).toBe(1600); // 850 − 150 + 1000 − 100
    const day = {
      income: 2000, spent_food: 200, spent_medicine: 0, spent_subscription: 0, spent_outing: 0, spent_other: 150,
      added_to_savings: 1000, taken_from_savings: 100,
    };
    expect(s.totals).toEqual({ today: day, last_7d: day, last_30d: day });
    expect(s.averages).toMatchObject({ days_of_data: 0, income_7d: null, income_30d: null });
    expect(s.goals[0]).toEqual({ position: 1, amount: 20000, saved: 1600, left: 18400, eta_days: null, done: false });
    expect(s.red_flags_last_7d).toEqual({ other_spend_total: 150, withdrawals_total: 100 });
  });

  test("new rules: subscription and the chosen-savings rule are in the summary", () => {
    const log = makeLog();
    log.setup(TODAY, { ...DEFAULT_SETTINGS, subscriptionDay: 10 });
    log.income(TODAY, 1300, 200);
    log.spend(TODAY, "subscription", 50, "SECRET-NOTE");
    const s = buildSummary(computeView(log.events, [], TODAY), TODAY);
    expect(JSON.stringify(s)).not.toMatch(/SECRET/);
    expect(s.split_rule).toEqual({
      food_first: 300, medicine_pct: 25, subscription_pct: 25, outing_pct: 15, savings_pct: 35, savings_chosen_by_user: true,
    });
    expect(s.subscription).toEqual({ monthly_cost: 3000, days_to_payment: 3, still_needed: 2800, full: false });
    expect(s.totals.today.spent_subscription).toBe(50);
    expect(s.balances).toEqual({ medicine: 250, food: 300, subscription: 200, outing: 300, savings: 200 });
  });

  test("both old and new summaries pass the server's strict schema", () => {
    const log = makeLog();
    log.setup(TODAY, DEFAULT_SETTINGS);
    log.income(TODAY, 1300, 200);
    const fresh = buildSummary(computeView(log.events, [], TODAY), TODAY);
    expect(chatRequest.safeParse({ question: "ok?", summary: fresh }).success).toBe(true);
    expect(chatRequest.safeParse({ question: "ok?", summary: sample() }).success).toBe(true);
  });

  test("every number is a whole number", () => {
    expect(allNumbers(sample()).every(Number.isSafeInteger)).toBe(true);
  });
});
