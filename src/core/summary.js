// Builds the numbers-only summary sent with each chat message (PROPOSAL §8.3).
// PRIVACY: only numbers and fixed words go in. Never notes, withdrawal reasons,
// history text or goal names (goals are labelled by position, Q13).
import { addDays, daysBetween, firstPurchaseOnOrAfter } from "./dates.js";

// Money in and out over the days from `from` to today (fixed words, numbers only).
function totals(days, from, today) {
  const inRange = days.filter((day) => day.date >= from && day.date <= today);
  const sum = (valueOf) => inRange.reduce((total, day) => total + valueOf(day), 0);
  return {
    income: sum((d) => d.income),
    spent_food: sum((d) => d.spent.food),
    spent_medicine: sum((d) => d.spent.medicine),
    spent_subscription: sum((d) => d.spent.subscription),
    spent_outing: sum((d) => d.spent.outing),
    spent_other: sum((d) => d.spent.other),
    added_to_savings: sum((d) => d.deposits),
    taken_from_savings: sum((d) => d.withdrawals),
  };
}

export function buildSummary(view, today) {
  const { balances, settings, averages: avg } = view;
  const t = view.today;
  const lastWeekFrom = addDays(today, -6);
  const lastWeek = view.days.filter((day) => day.date >= lastWeekFrom && day.date <= today);
  const monthFrom = addDays(today, -29);

  return {
    currency: "PKR",
    today,
    balances: { ...balances },
    today_split: {
      income_total: t.income,
      medicine: t.split.medicine,
      food: t.split.food,
      subscription: t.split.subscription,
      outing: t.split.outing,
      savings: t.split.savings,
    },
    split_rule: {
      food_first: settings.foodBudget,
      medicine_pct: settings.medicinePct,
      subscription_pct: settings.subscriptionPct ?? 0,
      outing_pct: settings.outingPct,
      savings_pct: settings.savingsPct,
      savings_chosen_by_user: view.newRules,
    },
    totals: {
      today: totals(view.days, today, today),
      last_7d: totals(view.days, lastWeekFrom, today),
      last_30d: totals(view.days, monthFrom, today),
    },
    shortfalls: { medicine: t.medShort, food: t.foodShort },
    medicine: {
      monthly_cost: settings.medicineCost,
      days_to_purchase: Math.max(0, daysBetween(today, view.nextPurchase)),
      daily_target_today: t.medTarget,
      still_needed_this_cycle: Math.max(0, settings.medicineCost - balances.medicine),
      overdue: view.overdue,
    },
    subscription: view.newRules
      ? {
          monthly_cost: settings.subscriptionCost,
          days_to_payment: daysBetween(today, firstPurchaseOnOrAfter(today, settings.subscriptionDay)),
          still_needed: Math.max(0, settings.subscriptionCost - balances.subscription),
          full: view.room.subscription === 0,
        }
      : null,
    food: { daily_budget: settings.foodBudget, spent_today: t.foodSpent },
    safe_to_spend_today: view.safeToSpend,
    outing_cap: settings.outingCap,
    averages: {
      days_of_data: avg.daysOfData,
      income_7d: avg.income7,
      income_30d: avg.income30,
      savings_7d: avg.savings7,
      savings_30d: avg.savings30,
    },
    goals: view.goals.map((goal) => ({
      position: goal.position,
      amount: goal.amount,
      saved: goal.saved,
      left: goal.left,
      eta_days: goal.eta.days,
      done: goal.done,
    })),
    red_flags_last_7d: {
      other_spend_total: lastWeek.reduce((sum, day) => sum + day.otherSpend, 0),
      withdrawals_total: lastWeek.reduce((sum, day) => sum + day.withdrawals, 0),
    },
  };
}
