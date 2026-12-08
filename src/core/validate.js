// Shared rules for valid settings and events.
import { MAX_AMOUNT } from "./money.js";
import { daysBetween, isDate } from "./dates.js";

export const LIMITS = {
  medicineCost: [0, 10_00_000],
  purchaseDay: [1, 31],
  foodBudget: [0, 1_00_000],
  outingCap: [0, 10_00_000],
};

// How the income left after food is shared (whole percentages that add up to 100).
export const PCT_KEYS = ["medicinePct", "outingPct", "savingsPct"];
export const DEFAULT_PCTS = { medicinePct: 30, outingPct: 20, savingsPct: 50 };

export const DEFAULT_SETTINGS = {
  medicineCost: 3_000,
  purchaseDay: 1,
  foodBudget: 300,
  outingCap: 1_000,
  ...DEFAULT_PCTS,
};

// Settings saved before the percentages existed get the default percentages.
export function withPcts(settings) {
  return PCT_KEYS.some((key) => key in settings) ? { ...settings } : { ...settings, ...DEFAULT_PCTS };
}

export const TEXT_MAX = 200; // notes and reasons
export const BACKDATE_DAYS = 30; // entries can be added up to 30 days back (Q11)
export const BUCKETS = ["food", "medicine", "outing", "other"];
export const EVENT_TYPES = [
  "setup",
  "settings",
  "income",
  "spend",
  "deposit",
  "withdrawal",
  "medicine_bought",
  "goal_bought",
];

function inRange(value, [min, max]) {
  return Number.isSafeInteger(value) && value >= min && value <= max;
}

function isText(value, required) {
  if (value === undefined) {
    return !required;
  }
  return typeof value === "string" && value.length <= TEXT_MAX && (!required || value.trim() !== "");
}

export function settingsErrors(settings) {
  if (!settings || typeof settings !== "object") {
    return ["Settings are missing."];
  }
  const errors = [];
  for (const [key, range] of Object.entries(LIMITS)) {
    if (!inRange(settings[key], range)) {
      errors.push(`${key} must be a whole number from ${range[0]} to ${range[1]}.`);
    }
  }
  const full = withPcts(settings);
  for (const key of PCT_KEYS) {
    if (!inRange(full[key], [0, 100])) errors.push(`${key} must be a whole number from 0 to 100.`);
  }
  if (errors.length === 0 && PCT_KEYS.reduce((sum, key) => sum + full[key], 0) !== 100) {
    errors.push("The three percentages must add up to 100.");
  }
  return errors;
}

// Structural checks for a stored event. Returns a list of problems (empty = valid).
export function eventErrors(event) {
  if (!event || typeof event !== "object") {
    return ["The event is missing."];
  }
  const errors = [];
  if (typeof event.id !== "string" || event.id === "") errors.push("id is missing.");
  if (!Number.isSafeInteger(event.seq) || event.seq < 0) errors.push("seq must be a whole number.");
  if (!isDate(event.date)) errors.push("date must be YYYY-MM-DD.");
  if (!Number.isSafeInteger(event.at) || event.at < 0) errors.push("at must be a time in ms.");
  if (!EVENT_TYPES.includes(event.type)) {
    errors.push("Unknown event type.");
    return errors;
  }

  if (event.type === "setup" || event.type === "settings") {
    return errors.concat(settingsErrors(event.settings));
  }

  if (!inRange(event.amount, [1, MAX_AMOUNT])) errors.push("amount must be a whole number of rupees above 0.");
  if (event.type === "spend" && !BUCKETS.includes(event.bucket)) errors.push("bucket is not valid.");
  if (!isText(event.note, false)) errors.push(`note must be text of at most ${TEXT_MAX} characters.`);
  if (event.type === "withdrawal" && !isText(event.reason, true)) errors.push("A reason is required.");
  if (event.type === "goal_bought" && (typeof event.goalId !== "string" || event.goalId === "")) {
    errors.push("goalId is missing.");
  }
  return errors;
}

// New entries may be dated today or up to 30 days back, never in the future.
export function isAllowedEntryDate(date, today) {
  if (!isDate(date)) {
    return false;
  }
  const back = daysBetween(date, today);
  return back >= 0 && back <= BACKDATE_DAYS;
}

export function isValidPin(pin) {
  return typeof pin === "string" && /^\d{6}$/.test(pin); // 6 digits (Q2)
}
