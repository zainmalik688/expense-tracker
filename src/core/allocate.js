// OLD RULES (used for days before the new rules were switched on).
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

// NEW RULES (user decision 2026-12-08, PROPOSAL §3.4):
//   1. Food first: up to what is still missing from today's daily food budget.
//   2. What is left is shared by %: Medicine, Subscription, Outing and Savings.
//   3. Medicine, Subscription and Outing are filled automatically, but never past
//      their goal (monthly medicine cost, subscription cost, outing cap). What a
//      full bucket cannot take goes to Savings.
//   4. Savings' own share is only a recommendation: the person chooses how much of
//      it to save (toSavings). The part not saved goes to Outing; whatever Outing
//      cannot take (because it is full) goes to Savings.
//
// ctx: { foodBudget, foodAllocated, medicinePct, subscriptionPct, outingPct,
//        room: { medicine, subscription, outing }, toSavings }
// room = how much a bucket can still take before it is full (never below 0).
// toSavings missing means the person saved nothing.
export function allocateIncomeNew(amount, ctx) {
  const food = Math.min(amount, Math.max(0, ctx.foodBudget - ctx.foodAllocated));
  const rest = amount - food;
  const share = (pct) => Math.floor((rest * pct) / 100);

  const medicineShare = share(ctx.medicinePct);
  const subscriptionShare = share(ctx.subscriptionPct);
  const outingShare = share(ctx.outingPct);
  const recommended = rest - medicineShare - subscriptionShare - outingShare; // Savings' share

  const medicine = Math.min(medicineShare, ctx.room.medicine);
  const subscription = Math.min(subscriptionShare, ctx.room.subscription);
  const outingOwn = Math.min(outingShare, ctx.room.outing);
  const overflow = medicineShare - medicine + (subscriptionShare - subscription) + (outingShare - outingOwn);

  const saved = Math.min(ctx.toSavings ?? 0, recommended);
  const notSaved = recommended - saved;
  const toOuting = Math.min(notSaved, ctx.room.outing - outingOwn);

  return {
    food,
    medicine,
    subscription,
    outing: outingOwn + toOuting,
    savings: overflow + saved + (notSaved - toOuting),
    recommended,
    saved,
    overflow: overflow + (notSaved - toOuting), // went to Savings because a bucket was full
    medShort: 0,
    foodShort: Math.max(0, ctx.foodBudget - ctx.foodAllocated - food),
  };
}
