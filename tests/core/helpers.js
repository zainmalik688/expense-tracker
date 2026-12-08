// Builds made-up events for the tests. All values are fake.
import { DEFAULT_PCTS } from "../../src/core/validate.js";

// The OLD rules (before 2026-12-08): no subscription, Savings filled automatically.
// Most replay tests keep checking these, because past days still use them.
export const OLD_SETTINGS = { medicineCost: 3_000, purchaseDay: 1, foodBudget: 300, outingCap: 1_000, ...DEFAULT_PCTS };

export function makeLog() {
  let seq = 0;
  const events = [];

  function add(type, date, fields = {}) {
    seq += 1;
    const event = { id: `e${seq}`, seq, date, at: seq * 1000, type, ...fields };
    events.push(event);
    return event;
  }

  return {
    events,
    setup: (date, settings = {}) => add("setup", date, { settings: { ...OLD_SETTINGS, ...settings } }),
    settings: (date, settings) => add("settings", date, { settings: { ...OLD_SETTINGS, ...settings } }),
    income: (date, amount, toSavings) => add("income", date, { amount, ...(toSavings === undefined ? {} : { toSavings }) }),
    spend: (date, bucket, amount, note) => add("spend", date, { bucket, amount, ...(note ? { note } : {}) }),
    deposit: (date, amount, note) => add("deposit", date, { amount, ...(note ? { note } : {}) }),
    withdraw: (date, amount, reason) => add("withdrawal", date, { amount, reason }),
    boughtMedicine: (date, amount) => add("medicine_bought", date, { amount }),
    boughtGoal: (date, amount, goalId) => add("goal_bought", date, { amount, goalId }),
  };
}

// Every number anywhere inside a value (for the "integers only" checks).
export function allNumbers(value, found = []) {
  if (typeof value === "number") found.push(value);
  else if (value && typeof value === "object") for (const v of Object.values(value)) allNumbers(v, found);
  return found;
}
