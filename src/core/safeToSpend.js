// "Safe to spend today" on food (PROPOSAL §3.9, decision Q7).
//
//   budgetLeft = foodBudget − foodSpent today
//   support    = what the usual income covers after today's medicine share,
//                never more than Savings holds; 0 when there is not enough history
//   safe       = min(budgetLeft, foodBalance + support)
//
// Medicine money is never counted.
export function safeToSpend({ foodBudget, foodSpent, foodBalance, medTarget, savings, avgIncome30 }) {
  const budgetLeft = Math.max(0, foodBudget - foodSpent);
  const support =
    avgIncome30 === null ? 0 : Math.min(Math.max(0, avgIncome30 - medTarget), Math.max(0, savings));
  return Math.min(budgetLeft, Math.max(0, foodBalance) + support);
}
