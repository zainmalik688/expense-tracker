// Splits ONE income entry in priority order (PROPOSAL §3.4):
// medicine share → food → outing top-up → savings.
//
// ctx: { medTarget, medAllocated, foodBudget, foodAllocated, outingCap, outingBalance }
// "Allocated" means already given to that bucket earlier today.
export function allocateIncome(amount, ctx) {
  let left = amount;

  function take(needed) {
    const given = Math.min(left, Math.max(0, needed));
    left -= given;
    return given;
  }

  const medicine = take(ctx.medTarget - ctx.medAllocated);
  const food = take(ctx.foodBudget - ctx.foodAllocated);
  const outing = take(ctx.outingCap - ctx.outingBalance);
  const savings = left;

  return {
    medicine,
    food,
    outing,
    savings,
    medShort: Math.max(0, ctx.medTarget - ctx.medAllocated - medicine),
    foodShort: Math.max(0, ctx.foodBudget - ctx.foodAllocated - food),
  };
}
