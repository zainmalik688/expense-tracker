// Builds made-up events for the tests. All values are fake.
import { DEFAULT_SETTINGS } from "../../src/core/validate.js";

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
    setup: (date, settings = {}) => add("setup", date, { settings: { ...DEFAULT_SETTINGS, ...settings } }),
    settings: (date, settings) => add("settings", date, { settings: { ...DEFAULT_SETTINGS, ...settings } }),
    income: (date, amount) => add("income", date, { amount }),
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
