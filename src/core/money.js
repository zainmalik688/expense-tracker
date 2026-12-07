// Money helpers. Every amount in the app is a whole number of rupees (no paisa, no floats).

export const MAX_AMOUNT = 1_00_00_000; // Rs 1 crore: the largest single amount accepted

const grouping = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });

// 100000 → "Rs 1,00,000"; -500 → "−Rs 500" (a real minus sign).
export function formatPKR(amount) {
  if (!Number.isSafeInteger(amount)) {
    throw new TypeError("Amounts must be whole rupees.");
  }
  const text = "Rs " + grouping.format(Math.abs(amount));
  return amount < 0 ? "−" + text : text;
}

// Reads what the user typed. Commas and spaces are allowed ("1,00,000").
// Returns { ok: true, value } or { ok: false, error }.
export function parseAmount(input) {
  const text = String(input ?? "").replace(/[,\s]/g, "");
  if (text === "") {
    return { ok: false, error: "Enter an amount." };
  }
  if (!/^\d+$/.test(text)) {
    return { ok: false, error: "Use whole rupees only (no decimals or signs)." };
  }
  const value = Number(text);
  if (value === 0) {
    return { ok: false, error: "The amount must be more than 0." };
  }
  if (value > MAX_AMOUNT) {
    return { ok: false, error: `The amount must be at most ${formatPKR(MAX_AMOUNT)}.` };
  }
  return { ok: true, value };
}
