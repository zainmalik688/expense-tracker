// "I spent money": pick where it came from (Food, Medicine, Subscription, Outing or
// Savings), type the amount and the date, tap Save. The money is cut from that bucket.
// Above what the bucket holds: old rules take the extra from Savings; new rules let the
// bucket go below zero (the app says so before you save).
import { useState } from "react";
import { useApp } from "../state/AppState.jsx";
import { formatPKR, parseAmount } from "../core/money.js";
import { addDays } from "../core/dates.js";
import { BACKDATE_DAYS, TEXT_MAX, isAllowedEntryDate } from "../core/validate.js";
import AmountInput from "./AmountInput.jsx";
import { IconTile } from "./icons.jsx";
import { button, card, input, label } from "./ui.js";

// bucket value saved with the entry → what the person sees
const CHOICES = [
  ["food", "Food", "food"],
  ["medicine", "Medicine", "medicine"],
  ["subscription", "Subscription", "subscription"],
  ["outing", "Outing", "outing"],
  ["other", "Savings", "savings"],
];

export default function SpendCard({ fixedBucket = null }) {
  const { today, view, addEntry } = useApp();
  const [bucket, setBucket] = useState(fixedBucket ?? "food");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [date, setDate] = useState(today);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState("");

  const choices = CHOICES.filter(([value]) => value !== "subscription" || view.newRules);
  const chosen = CHOICES.find(([value]) => value === bucket);
  const has = view.balances[chosen[2]];
  const parsed = amount.trim() === "" ? null : parseAmount(amount);
  const extra = parsed?.ok && bucket !== "other" ? Math.max(0, parsed.value - Math.max(0, has)) : 0;

  async function save(e) {
    e.preventDefault();
    const result = parseAmount(amount);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    if (!isAllowedEntryDate(date, today)) {
      setError(`Pick today or a day up to ${BACKDATE_DAYS} days back.`);
      return;
    }
    const fields = { type: "spend", date, bucket, amount: result.value };
    if (note.trim() !== "") fields.note = note.trim();
    setSaving(true);
    const saved = await addEntry(fields);
    setSaving(false);
    if (!saved.ok) {
      setError(saved.error);
      return;
    }
    setError("");
    setAmount("");
    setNote("");
    setDate(today);
    setDone(`Saved: ${formatPKR(result.value)} taken from ${chosen[1]}.`);
  }

  return (
    <form onSubmit={save} className={`${card} space-y-3`} noValidate>
      <p className="text-lg font-extrabold">I spent money</p>
      {!fixedBucket && (
        <div>
          <p className={label}>Where did the money come from?</p>
          <div className={`grid gap-2 ${choices.length === 5 ? "grid-cols-5" : "grid-cols-4"}`} role="radiogroup" aria-label="Spent from">
            {choices.map(([value, name, icon]) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={bucket === value}
                onClick={() => {
                  setBucket(value);
                  setDone("");
                }}
                className={`flex min-w-0 flex-col items-center gap-1 rounded-2xl py-2 text-[11px] font-semibold ${
                  bucket === value ? "bg-ink text-cream" : "bg-sand text-ink"
                }`}
              >
                <IconTile name={icon} small />
                <span className="max-w-full truncate px-0.5">{name === "Subscription" ? "Subscr." : name}</span>
              </button>
            ))}
          </div>
        </div>
      )}
      <p className="text-sm text-muted">
        {chosen[1]} has <span className="num font-semibold text-ink">{formatPKR(has)}</span> now.
      </p>
      <AmountInput
        id={`spend-${fixedBucket ?? "any"}`}
        label="How much did you spend?"
        value={amount}
        onChange={(v) => {
          setAmount(v);
          setDone("");
        }}
        error={error}
      />
      {extra > 0 && (
        <p className="text-sm text-danger">
          {chosen[1]} only has {formatPKR(Math.max(0, has))}.{" "}
          {view.newRules
            ? `${chosen[1]} will go below zero by ${formatPKR(extra)} (shown in red). Savings is not used.`
            : `The other ${formatPKR(extra)} will come from Savings.`}
        </p>
      )}
      <div>
        <label htmlFor={`spend-date-${fixedBucket ?? "any"}`} className={label}>
          When did you spend it?
        </label>
        <input
          id={`spend-date-${fixedBucket ?? "any"}`}
          type="date"
          className={input}
          value={date}
          min={addDays(today, -BACKDATE_DAYS)}
          max={today}
          onChange={(e) => {
            setDate(e.target.value);
            setDone("");
          }}
        />
      </div>
      <div>
        <label htmlFor={`spend-note-${fixedBucket ?? "any"}`} className={label}>
          What was it for? (optional, stays on this phone)
        </label>
        <input
          id={`spend-note-${fixedBucket ?? "any"}`}
          className={input}
          maxLength={TEXT_MAX}
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </div>
      <button type="submit" className={button} disabled={saving}>
        Save spending
      </button>
      {done && <p className="text-sm font-semibold text-forest">{done}</p>}
    </form>
  );
}
