// "I spent money": pick where it came from (Food, Medicine, Outing or Savings), type
// the amount, tap Save. The money is cut from that bucket; anything above what the
// bucket holds comes from Savings (the app says so before you save).
import { useState } from "react";
import { useApp } from "../state/AppState.jsx";
import { formatPKR, parseAmount } from "../core/money.js";
import { TEXT_MAX } from "../core/validate.js";
import AmountInput from "./AmountInput.jsx";
import { IconTile } from "./icons.jsx";
import { button, card, input, label } from "./ui.js";

// bucket value saved with the entry → what the person sees
const CHOICES = [
  ["food", "Food", "food"],
  ["medicine", "Medicine", "medicine"],
  ["outing", "Outing", "outing"],
  ["other", "Savings", "savings"],
];

export default function SpendCard({ fixedBucket = null }) {
  const { today, view, addEntry } = useApp();
  const [bucket, setBucket] = useState(fixedBucket ?? "food");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState("");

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
    const fields = { type: "spend", date: today, bucket, amount: result.value };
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
    setDone(`Saved: ${formatPKR(result.value)} taken from ${chosen[1]}.`);
  }

  return (
    <form onSubmit={save} className={`${card} space-y-3`} noValidate>
      <p className="text-lg font-extrabold">I spent money</p>
      {!fixedBucket && (
        <div>
          <p className={label}>Where did the money come from?</p>
          <div className="grid grid-cols-4 gap-2" role="radiogroup" aria-label="Spent from">
            {CHOICES.map(([value, name, icon]) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={bucket === value}
                onClick={() => {
                  setBucket(value);
                  setDone("");
                }}
                className={`flex flex-col items-center gap-1 rounded-2xl py-2 text-xs font-semibold ${
                  bucket === value ? "bg-ink text-cream" : "bg-sand text-ink"
                }`}
              >
                <IconTile name={icon} small />
                {name}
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
          {chosen[1]} only has {formatPKR(Math.max(0, has))}. The other {formatPKR(extra)} will come from Savings.
        </p>
      )}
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
