import { describe, expect, test } from "vitest";
import { averages } from "../../src/core/averages.js";
import { addDays } from "../../src/core/dates.js";

// Builds day records from `first`, one per day, with the given incomes.
function makeDays(first, incomes, savings = []) {
  return incomes.map((income, i) => ({
    date: addDays(first, i),
    income,
    savingsIn: savings[i] ?? 0,
    savingsOut: 0,
  }));
}

describe("averages", () => {
  test("under 7 completed days → null (not enough data)", () => {
    const days = makeDays("2026-12-01", [100, 100, 100, 100, 100, 100, 100]); // 6 completed + today
    expect(averages(days, "2026-12-07")).toMatchObject({ daysOfData: 6, income7: null, income30: null });
  });

  test("zero-income days count as 0: 700 over 7 days = 100", () => {
    const days = makeDays("2026-12-01", [700, 0, 0, 0, 0, 0, 0, 0]);
    expect(averages(days, "2026-12-08")).toMatchObject({ daysOfData: 7, income7: 100, income30: 100 });
  });

  test("today is excluded", () => {
    const days = makeDays("2026-12-01", [700, 0, 0, 0, 0, 0, 0, 99999]);
    expect(averages(days, "2026-12-08").income7).toBe(100);
  });

  test("only the window counts (last 7 / last 30 completed days)", () => {
    const incomes = [...Array(10).fill(1000), ...Array(30).fill(100), 0]; // 40 completed days + today
    const days = makeDays("2026-11-01", incomes);
    const today = days.at(-1).date;
    expect(averages(days, today)).toMatchObject({ daysOfData: 40, income7: 100, income30: 100 });
  });

  test("savings average uses money in minus money out, rounded down", () => {
    const days = makeDays("2026-12-01", Array(8).fill(0)).map((day, i) => ({
      ...day,
      savingsOut: i === 0 ? 10 : 0,
    }));
    expect(averages(days, "2026-12-08").savings7).toBe(-2); // −10 / 7 = −1.43 → −2
  });
});
