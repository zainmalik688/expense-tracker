// Replays the event log into balances and per-day results (PROPOSAL §3.2, §3.6, §3.8).
// Balances are never stored: they are always rebuilt from the events, so editing or
// deleting a past entry fixes every later number automatically.
import { addDays, firstPurchaseAfter, firstPurchaseOnOrAfter } from "./dates.js";
import { allocateIncome, allocateIncomeNew } from "./allocate.js";
import { dailyTarget } from "./medicine.js";
import { averages } from "./averages.js";
import { safeToSpend } from "./safeToSpend.js";
import { eventErrors, usesNewRules, withPcts } from "./validate.js";

function compareEvents(a, b) {
  if (a.date !== b.date) return a.date < b.date ? -1 : 1;
  if (a.at !== b.at) return a.at - b.at;
  return a.seq - b.seq;
}

export function replay(events, today) {
  const sorted = [...events].sort(compareEvents);
  if (sorted.length === 0 || sorted[0].type !== "setup") {
    throw new Error("The first event must be the setup.");
  }
  for (const event of sorted) {
    const errors = eventErrors(event);
    if (errors.length > 0) throw new Error(`Invalid event ${event.id}: ${errors[0]}`);
    if (event.date > today) throw new Error(`Event ${event.id} is dated after today.`);
    if (event.type === "setup" && event !== sorted[0]) throw new Error("There can be only one setup.");
  }

  const setup = sorted[0];
  let settings = withPcts(setup.settings);
  // The first cycle ends at the first purchase date after setup.
  let nextPurchase = firstPurchaseAfter(setup.date, settings.purchaseDay);
  const balances = { medicine: 0, food: 0, subscription: 0, outing: 0, savings: 0 };
  const days = [];
  const results = {};
  let day = null;

  function startDay(date) {
    day = {
      date,
      medTarget: dailyTarget(settings.medicineCost, balances.medicine, date, nextPurchase),
      medAllocated: 0,
      foodAllocated: 0,
      foodSpent: 0,
      income: 0,
      split: { medicine: 0, food: 0, subscription: 0, outing: 0, savings: 0 },
      savingsIn: 0,
      savingsOut: 0,
      otherSpend: 0,
      withdrawals: 0,
      deposits: 0,
      spent: { food: 0, medicine: 0, subscription: 0, outing: 0, other: 0 }, // what was spent from each bucket
      leftoverFood: 0,
    };
    days.push(day);
  }

  function addToSavings(amount) {
    balances.savings += amount;
    day.savingsIn += amount;
  }

  function takeFromSavings(amount) {
    balances.savings -= amount; // may go below zero (Q6)
    day.savingsOut += amount;
  }

  // Midnight (old rules): unspent food money moves to Savings ("Leftover food → Savings").
  // New rules: leftover food stays in Food.
  function closeDay() {
    if (!usesNewRules(settings) && balances.food > 0) {
      day.leftoverFood = balances.food;
      addToSavings(balances.food);
      balances.food = 0;
    }
  }

  function advanceTo(date) {
    while (day.date < date) {
      closeDay();
      startDay(addDays(day.date, 1));
    }
  }

  // Spends from a bucket. Old rules: anything above its balance comes from Savings.
  // New rules: the bucket itself goes below zero; Savings is never touched.
  function spendFrom(bucket, amount) {
    if (usesNewRules(settings)) {
      balances[bucket] -= amount;
      return 0;
    }
    const fromBucket = Math.min(amount, Math.max(0, balances[bucket]));
    balances[bucket] -= fromBucket;
    const fromSavings = amount - fromBucket;
    if (fromSavings > 0) takeFromSavings(fromSavings);
    return fromSavings;
  }

  function safeNow() {
    return safeToSpend({
      foodBudget: settings.foodBudget,
      foodSpent: day.foodSpent,
      foodBalance: balances.food,
      medTarget: day.medTarget,
      savings: balances.savings,
      avgIncome30: averages(days, day.date).income30,
    });
  }

  function apply(event) {
    const amount = event.amount;
    switch (event.type) {
      case "income": {
        if (usesNewRules(settings)) return applyNewIncome(event);
        const split = allocateIncome(amount, {
          medTarget: day.medTarget,
          medAllocated: day.medAllocated,
          foodBudget: settings.foodBudget,
          foodAllocated: day.foodAllocated,
          outingCap: settings.outingCap,
          outingBalance: balances.outing,
          medicinePct: settings.medicinePct,
          outingPct: settings.outingPct,
        });
        balances.medicine += split.medicine;
        balances.food += split.food;
        balances.outing += split.outing;
        addToSavings(split.savings);
        day.medAllocated += split.medicine;
        day.foodAllocated += split.food;
        day.income += amount;
        for (const bucket of ["medicine", "food", "outing", "savings"]) day.split[bucket] += split[bucket];
        return { split, red: split.foodShort > 0 }; // medicine is shared by %, not guaranteed
      }
      case "spend": {
        day.spent[event.bucket] += amount;
        if (event.bucket === "other") {
          takeFromSavings(amount);
          day.otherSpend += amount;
          return { fromSavings: amount, red: true };
        }
        if (event.bucket === "food") {
          const safe = safeNow();
          const fromSavings = spendFrom("food", amount);
          day.foodSpent += amount;
          // Food paid from Savings counts as today's food money, so later income
          // today does not fund food again beyond the daily budget.
          day.foodAllocated += fromSavings;
          return { fromSavings, red: amount > safe };
        }
        const fromSavings = spendFrom(event.bucket, amount); // medicine, subscription or outing
        return { fromSavings, red: fromSavings > 0 || balances[event.bucket] < 0 };
      }
      case "deposit":
        addToSavings(amount); // a deposit is not income (Q9)
        day.deposits += amount;
        return { red: false };
      case "withdrawal":
        takeFromSavings(amount);
        day.withdrawals += amount;
        return { fromSavings: amount, red: true };
      case "goal_bought":
        // Spending on a finished goal is not a change in the saving rate, so it is
        // left out of the savings averages.
        balances.savings -= amount;
        return { fromSavings: amount, red: false };
      case "medicine_bought": {
        day.spent.medicine += amount;
        const fromSavings = spendFrom("medicine", amount);
        nextPurchase = firstPurchaseAfter(event.date, settings.purchaseDay);
        day.medTarget = day.medAllocated; // the new cycle starts tomorrow (Q5)
        return { fromSavings, red: fromSavings > 0 || balances.medicine < 0 };
      }
      case "settings": {
        const oldDay = settings.purchaseDay;
        settings = withPcts(event.settings); // food budget, outing cap and % apply at once
        if (settings.purchaseDay !== oldDay) {
          // Today's medicine target is already fixed; the new date counts from tomorrow.
          nextPurchase = firstPurchaseOnOrAfter(addDays(event.date, 1), settings.purchaseDay);
        }
        return { red: false };
      }
      default:
        throw new Error(`Unknown event type ${event.type}`);
    }
  }

  // How much a bucket can still take before it reaches its goal (never below 0).
  function room() {
    return {
      medicine: Math.max(0, settings.medicineCost - balances.medicine),
      subscription: Math.max(0, settings.subscriptionCost - balances.subscription),
      outing: Math.max(0, settings.outingCap - balances.outing),
    };
  }

  function applyNewIncome(event) {
    const split = allocateIncomeNew(event.amount, {
      foodBudget: settings.foodBudget,
      foodAllocated: day.foodAllocated,
      medicinePct: settings.medicinePct,
      subscriptionPct: settings.subscriptionPct,
      outingPct: settings.outingPct,
      room: room(),
      toSavings: event.toSavings,
    });
    for (const bucket of ["medicine", "food", "subscription", "outing"]) balances[bucket] += split[bucket];
    addToSavings(split.savings);
    day.medAllocated += split.medicine;
    day.foodAllocated += split.food;
    day.income += event.amount;
    for (const bucket of Object.keys(day.split)) day.split[bucket] += split[bucket];
    return { split, red: split.foodShort > 0 };
  }

  startDay(setup.date);
  results[setup.id] = { red: false };
  for (const event of sorted.slice(1)) {
    advanceTo(event.date);
    results[event.id] = apply(event);
  }
  advanceTo(today);

  const avg = averages(days, today);
  return {
    settings,
    newRules: usesNewRules(settings),
    room: usesNewRules(settings) ? room() : null,
    balances: { ...balances },
    nextPurchase,
    overdue: today > nextPurchase,
    today: {
      ...day,
      medShort: Math.max(0, day.medTarget - day.medAllocated),
      foodShort: Math.max(0, settings.foodBudget - day.foodAllocated),
    },
    safeToSpend: safeNow(),
    averages: avg,
    days,
    results,
  };
}
