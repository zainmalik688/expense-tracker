// Splits ONE income entry (user decision, 2026-12-08):
//   1. Food first: up to what is still missing from today's daily food budget.
//   2. What is left is shared by percentage: Medicine / Outing / Savings.
//      Percentages are whole numbers that add up to 100. Rupees are rounded down
//      for Medicine and Outing; Savings gets the rest, so nothing is lost.
//   3. The Outing fund never grows above its cap: anything over it goes to Savings.
//
// ctx: { medTarget, medAllocated, foodBudget, foodAllocated, outingCap, outingBalance,
//        medicinePct, outingPct }
// "Allocated" means already given to that bucket earlier today.
// medShort only tells how far Medicine is behind its daily share; it is not guaranteed.
export function allocateIncome(amount, ctx) {
  const food = Math.min(amount, Math.max(0, ctx.foodBudget - ctx.foodAllocated));
  const rest = amount - food;

  const medicine = Math.floor((rest * ctx.medicinePct) / 100);
  const outingShare = Math.floor((rest * ctx.outingPct) / 100);
  const outing = Math.min(outingShare, Math.max(0, ctx.outingCap - ctx.outingBalance));
  const savings = rest - medicine - outing;

  return {
    medicine,
    food,
    outing,
    savings,
    medShort: Math.max(0, ctx.medTarget - ctx.medAllocated - medicine),
    foodShort: Math.max(0, ctx.foodBudget - ctx.foodAllocated - food),
  };
}
