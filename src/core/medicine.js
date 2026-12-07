// Medicine cycle rules (PROPOSAL §3.3, decision Q3 = Option A).
import { daysBetween } from "./dates.js";

// Days left to collect before the purchase date. The money must be ready by the
// morning of the purchase date (Q4), so on that day (or later, if overdue) it is 1.
export function daysLeft(today, purchaseDate) {
  return Math.max(1, daysBetween(today, purchaseDate));
}

// Today's medicine share. It is computed once at the start of the day and stays fixed.
// A shortfall from earlier days is already inside (cost − balance), so it is never added again.
export function dailyTarget(monthlyCost, balance, today, purchaseDate) {
  const needed = monthlyCost - balance;
  if (needed <= 0) {
    return 0;
  }
  return Math.ceil(needed / daysLeft(today, purchaseDate)); // round up so medicine is never short
}
