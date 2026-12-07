// Builds the numbers-only summary sent with each chat message (PROPOSAL §8.3).
// PRIVACY: only numbers and fixed words go in. Never notes, withdrawal reasons,
// history text or goal names (goals are labelled by position, Q13).
import { addDays, daysBetween } from "./dates.js";

export function buildSummary(view, today) {
  const { balances, settings, averages: avg } = view;
  const t = view.today;
  const lastWeekFrom = addDays(today, -6);
  const lastWeek = view.days.filter((day) => day.date >= lastWeekFrom && day.date <= today);

  return {
    currency: "PKR",
    today,
    balances: { ...balances },
    today_split: {
      income_total: t.income,
      medicine: t.split.medicine,
      food: t.split.food,
      outing: t.split.outing,
      savings: t.split.savings,
    },
    shortfalls: { medicine: t.medShort, food: t.foodShort },
    medicine: {
      monthly_cost: settings.medicineCost,
      days_to_purchase: Math.max(0, daysBetween(today, view.nextPurchase)),
      daily_target_today: t.medTarget,
      still_needed_this_cycle: Math.max(0, settings.medicineCost - balances.medicine),
      overdue: view.overdue,
    },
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
