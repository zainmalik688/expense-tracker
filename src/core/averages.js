// 7- and 30-day averages (PROPOSAL §3.10).
// `days` is the replay's list of day records (one per calendar day, no gaps).
// Only completed days count (today is excluded). Days with no income count as 0.
import { addDays } from "./dates.js";

export const MIN_DAYS = 7; // fewer completed days than this = "not enough data" (null)

function average(days, today, windowDays, valueOf) {
  const from = addDays(today, -windowDays);
  const inWindow = days.filter((day) => day.date >= from && day.date < today);
  if (inWindow.length < MIN_DAYS) {
    return null;
  }
  const total = inWindow.reduce((sum, day) => sum + valueOf(day), 0);
  return Math.floor(total / inWindow.length);
}

const income = (day) => day.income;
const netSavings = (day) => day.savingsIn - day.savingsOut;

export function averages(days, today) {
  return {
    daysOfData: days.filter((day) => day.date < today).length,
    income7: average(days, today, 7, income),
    income30: average(days, today, 30, income),
    savings7: average(days, today, 7, netSavings),
    savings30: average(days, today, 30, netSavings),
  };
}
