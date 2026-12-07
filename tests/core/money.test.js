import { describe, expect, test } from "vitest";
import { formatPKR, parseAmount, MAX_AMOUNT } from "../../src/core/money.js";

describe("formatPKR (lakh grouping)", () => {
  test.each([
    [0, "Rs 0"],
    [999, "Rs 999"],
    [1000, "Rs 1,000"],
    [100000, "Rs 1,00,000"],
    [1250000, "Rs 12,50,000"],
    [10000000, "Rs 1,00,00,000"],
    [-500, "−Rs 500"],
  ])("%i → %s", (amount, text) => {
    expect(formatPKR(amount)).toBe(text);
  });

  test("refuses non-integers", () => {
    expect(() => formatPKR(1.5)).toThrow();
    expect(() => formatPKR(NaN)).toThrow();
  });
});

describe("parseAmount", () => {
  test.each([
    ["500", 500],
    ["1,00,000", 100000],
    [" 250 ", 250],
    ["007", 7],
  ])("accepts %j", (input, value) => {
    expect(parseAmount(input)).toEqual({ ok: true, value });
  });

  test.each(["", "   ", "12.5", "-5", "+5", "abc", "0", "1e3", null, undefined, String(MAX_AMOUNT + 1)])(
    "rejects %j",
    (input) => {
      const result = parseAmount(input);
      expect(result.ok).toBe(false);
      expect(result.error).toMatch(/\w/);
    },
  );

  test("accepts the maximum", () => {
    expect(parseAmount(String(MAX_AMOUNT))).toEqual({ ok: true, value: MAX_AMOUNT });
  });
});
