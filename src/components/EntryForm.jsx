// Form for one entry: income, spend (Food/Medicine/Outing/Other), deposit, emergency
// withdrawal (reason required) or bought medicine. Used to add and to edit.
import { useState } from "react";
import { addDays } from "../core/dates.js";
import { parseAmount } from "../core/money.js";
import { BACKDATE_DAYS, BUCKETS, TEXT_MAX, isAllowedEntryDate } from "../core/validate.js";
import AmountInput from "./AmountInput.jsx";
import { BUCKET_LABELS, TYPE_LABELS, button, buttonQuiet, input, label } from "./ui.js";

const ADD_TYPES = ["spend", "income", "deposit", "withdrawal", "medicine_bought"];

// `initial` is the event being edited, or null to add a new one.
// `startType` picks the first entry type shown when adding.
// 0 is allowed here (saving nothing), unlike the entry amount.
function parseSaving(text) {
  const clean = text.replace(/[,\s]/g, "");
  if (!/^\d+$/.test(clean)) return { ok: false, error: "Use whole rupees only." };
  return { ok: true, value: Number(clean) };
}

export default function EntryForm({ initial, today, onSubmit, onCancel, startType = "spend" }) {
  const [type, setType] = useState(initial?.type ?? startType);
  const [bucket, setBucket] = useState(initial?.bucket ?? "food");
  const [amount, setAmount] = useState(initial ? String(initial.amount) : "");
  const [date, setDate] = useState(initial?.date ?? today);
  const [note, setNote] = useState(initial?.note ?? "");
  const [reason, setReason] = useState(initial?.reason ?? "");
  const [toSavings, setToSavings] = useState(initial?.toSavings === undefined ? "" : String(initial.toSavings));
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  async function submit(e) {
    e.preventDefault();
    const found = {};
    const parsed = parseAmount(amount);
    if (!parsed.ok) found.amount = parsed.error;
    // An old entry may keep its date; a new or changed date must be within 30 days.
    if (!(initial && date === initial.date) && !isAllowedEntryDate(date, today)) {
      found.date = `Pick today or a day up to ${BACKDATE_DAYS} days back.`;
    }
    if (type === "withdrawal" && reason.trim() === "") found.reason = "A reason is required.";
    const saving = type === "income" && toSavings.trim() !== "" ? parseSaving(toSavings) : null;
    if (saving && !saving.ok) found.toSavings = saving.error;
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    const fields = { type, date, amount: parsed.value };
    if (type === "spend") fields.bucket = bucket;
    if (saving) fields.toSavings = saving.value;
    if (type === "withdrawal") fields.reason = reason.trim();
    if (note.trim() !== "") fields.note = note.trim();
    if (initial?.goalId) fields.goalId = initial.goalId;

    setSaving(true);
    const result = await onSubmit(fields);
    setSaving(false);
    if (!result.ok) setErrors({ form: result.error });
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      {initial ? (
        <p className="text-lg font-semibold">{TYPE_LABELS[type]}</p>
      ) : (
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Entry type">
          {ADD_TYPES.map((t) => (
            <button
              key={t}
              type="button"
              role="radio"
              aria-checked={type === t}
              onClick={() => setType(t)}
              className={`rounded-full px-3 py-2 text-sm ${type === t ? "bg-ink text-cream" : "bg-sand"}`}
            >
              {TYPE_LABELS[t]}
            </button>
          ))}
        </div>
      )}

      {type === "spend" && (
        <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Spend from">
          {BUCKETS.map((b) => (
            <button
              key={b}
              type="button"
              role="radio"
              aria-checked={bucket === b}
              onClick={() => setBucket(b)}
              className={`rounded-xl py-2 text-sm ${bucket === b ? "bg-ink text-cream" : "bg-sand"}`}
            >
              {BUCKET_LABELS[b]}
            </button>
          ))}
        </div>
      )}
      {type === "spend" && bucket === "other" && (
        <p className="text-sm text-danger">"Other" spending comes from Savings.</p>
      )}
      {type === "deposit" && <p className="text-sm text-muted">A deposit goes straight to Savings. It is not income.</p>}

      <AmountInput id="entry-amount" label="Amount" value={amount} onChange={setAmount} error={errors.amount} autoFocus />

      {type === "income" && (
        <AmountInput
          id="entry-to-savings"
          label="Put in Savings (with the new rules; leave empty for nothing)"
          value={toSavings}
          onChange={setToSavings}
          error={errors.toSavings}
        />
      )}

      <div>
        <label htmlFor="entry-date" className={label}>
          Date
        </label>
        <input
          id="entry-date"
          type="date"
          className={input}
          value={date}
          min={addDays(today, -BACKDATE_DAYS)}
          max={today}
          onChange={(e) => setDate(e.target.value)}
        />
        {errors.date && <p className="mt-1 text-sm text-danger">{errors.date}</p>}
      </div>

      {type === "withdrawal" && (
        <div>
          <label htmlFor="entry-reason" className={label}>
            Reason (required)
          </label>
          <input
            id="entry-reason"
            className={input}
            maxLength={TEXT_MAX}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
          {errors.reason && <p className="mt-1 text-sm text-danger">{errors.reason}</p>}
        </div>
      )}

      <div>
        <label htmlFor="entry-note" className={label}>
          Note (optional, stays on this phone)
        </label>
        <input id="entry-note" className={input} maxLength={TEXT_MAX} value={note} onChange={(e) => setNote(e.target.value)} />
      </div>

      {errors.form && <p className="text-sm text-danger">{errors.form}</p>}
      <div className="flex gap-3">
        <button type="button" className={buttonQuiet} onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className={button} disabled={saving}>
          {initial ? "Save changes" : "Add"}
        </button>
      </div>
    </form>
  );
}
