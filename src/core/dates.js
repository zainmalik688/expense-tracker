// Date helpers. A "date" is a "YYYY-MM-DD" string for a day in Pakistan (Asia/Karachi).
// This module never reads the clock: the caller passes the time in.

const DAY_MS = 86_400_000;

const karachiFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Karachi",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

// The Pakistan date at a moment (ms since 1970, UTC), whatever the phone's time zone is.
export function karachiDate(ms) {
  const parts = {};
  for (const part of karachiFormatter.formatToParts(ms)) {
    parts[part.type] = part.value;
  }
  return `${parts.year}-${parts.month}-${parts.day}`;
}

function toDayNumber(date) {
  const [year, month, day] = date.split("-").map(Number);
  return Date.UTC(year, month - 1, day) / DAY_MS;
}

function fromDayNumber(dayNumber) {
  return new Date(dayNumber * DAY_MS).toISOString().slice(0, 10);
}

// True only for a real calendar date written as YYYY-MM-DD.
export function isDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  return fromDayNumber(toDayNumber(value)) === value;
}

export function addDays(date, days) {
  return fromDayNumber(toDayNumber(date) + days);
}

// Whole days from `from` to `to` (negative if `to` is earlier).
export function daysBetween(from, to) {
  return toDayNumber(to) - toDayNumber(from);
}

// month is 1–12.
export function daysInMonth(year, month) {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

function pad(n) {
  return String(n).padStart(2, "0");
}

// The purchase date in a month. A purchase day of 29–31 becomes the month's last day.
function purchaseDateIn(year, month, purchaseDay) {
  const day = Math.min(purchaseDay, daysInMonth(year, month));
  return `${year}-${pad(month)}-${pad(day)}`;
}

// The first purchase date on or after `date`.
export function firstPurchaseOnOrAfter(date, purchaseDay) {
  const [year, month] = date.split("-").map(Number);
  const thisMonth = purchaseDateIn(year, month, purchaseDay);
  if (thisMonth >= date) {
    return thisMonth;
  }
  return month === 12 ? purchaseDateIn(year + 1, 1, purchaseDay) : purchaseDateIn(year, month + 1, purchaseDay);
}

// The first purchase date strictly after `date`.
export function firstPurchaseAfter(date, purchaseDay) {
  return firstPurchaseOnOrAfter(addDays(date, 1), purchaseDay);
}

const dayLabelFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: "UTC",
  weekday: "short",
  day: "numeric",
  month: "short",
  year: "numeric",
});

// "2026-12-07" → "Mon, 7 Dec 2026" (for display only).
export function formatDay(date) {
  return dayLabelFormatter.format(toDayNumber(date) * DAY_MS);
}
