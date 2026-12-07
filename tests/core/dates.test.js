import { describe, expect, test } from "vitest";
import {
  karachiDate,
  isDate,
  addDays,
  daysBetween,
  daysInMonth,
  firstPurchaseOnOrAfter,
  firstPurchaseAfter,
  formatDay,
} from "../../src/core/dates.js";

describe("karachiDate (Pakistan midnight)", () => {
  test("23:59:59 in Karachi is still the same day", () => {
    expect(karachiDate(Date.UTC(2026, 11, 6, 18, 59, 59))).toBe("2026-12-06");
  });
  test("00:00 in Karachi is the next day", () => {
    expect(karachiDate(Date.UTC(2026, 11, 6, 19, 0, 0))).toBe("2026-12-07");
  });
  test("new year in Karachi", () => {
    expect(karachiDate(Date.UTC(2026, 11, 31, 19, 0, 0))).toBe("2027-01-01");
  });
});

describe("calendar helpers", () => {
  test("isDate", () => {
    expect(isDate("2026-12-07")).toBe(true);
    expect(isDate("2028-02-29")).toBe(true);
    expect(isDate("2027-02-29")).toBe(false);
    expect(isDate("2026-13-01")).toBe(false);
    expect(isDate("2026-1-1")).toBe(false);
    expect(isDate(20261207)).toBe(false);
  });
  test("addDays and daysBetween across months and years", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2027-03-01", -1)).toBe("2027-02-28");
    expect(daysBetween("2026-12-07", "2027-01-01")).toBe(25);
    expect(daysBetween("2027-01-01", "2026-12-07")).toBe(-25);
  });
  test("daysInMonth", () => {
    expect(daysInMonth(2027, 2)).toBe(28);
    expect(daysInMonth(2028, 2)).toBe(29);
    expect(daysInMonth(2026, 12)).toBe(31);
  });
});

describe("purchase dates", () => {
  test("on or after: same day counts", () => {
    expect(firstPurchaseOnOrAfter("2026-12-01", 1)).toBe("2026-12-01");
  });
  test("strictly after: moves to next month", () => {
    expect(firstPurchaseAfter("2026-12-01", 1)).toBe("2027-01-01");
  });
  test("year rollover", () => {
    expect(firstPurchaseOnOrAfter("2026-12-31", 1)).toBe("2027-01-01");
  });
  test("purchase day 31 in February becomes the 28th", () => {
    expect(firstPurchaseOnOrAfter("2027-02-10", 31)).toBe("2027-02-28");
  });
  test("purchase day 30 in a leap February becomes the 29th", () => {
    expect(firstPurchaseOnOrAfter("2028-02-10", 30)).toBe("2028-02-29");
  });
  test("purchase day 31 after the 28th of February moves to 31 March", () => {
    expect(firstPurchaseAfter("2027-02-28", 31)).toBe("2027-03-31");
  });
});

describe("formatDay", () => {
  test("shows the weekday, day, month and year of the Pakistan date", () => {
    expect(formatDay("2026-12-07")).toBe("Mon, 7 Dec 2026");
    expect(formatDay("2027-01-01")).toBe("Fri, 1 Jan 2027");
  });
});
