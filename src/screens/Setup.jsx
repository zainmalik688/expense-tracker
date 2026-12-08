// First launch: money settings, then a 6-digit PIN (entered twice).
import { useState } from "react";
import { DEFAULT_SETTINGS, LIMITS, NEW_RULE_DEFAULTS, SUB_LIMITS, usesNewRules } from "../core/validate.js";
import { formatPKR } from "../core/money.js";
import PinPad from "../components/PinPad.jsx";
import AmountInput from "../components/AmountInput.jsx";
import { button, card, input, label } from "../components/ui.js";

// Settings may be 0 (unlike entries), so they have their own check.
export function parseSetting(text, [min, max]) {
  const clean = String(text).replace(/[,\s]/g, "");
  if (!/^\d+$/.test(clean)) return { ok: false, error: "Use whole rupees only." };
  const value = Number(clean);
  if (value < min || value > max) return { ok: false, error: `Use ${formatPKR(min)} to ${formatPKR(max)}.` };
  return { ok: true, value };
}

function DaySelect({ id, text, value, onChange }) {
  return (
    <div>
      <label htmlFor={id} className={label}>
        {text}
      </label>
      <select id={id} className={input} value={value} onChange={(e) => onChange(e.target.value)}>
        {Array.from({ length: 31 }, (_, i) => (
          <option key={i + 1} value={String(i + 1)}>
            {i + 1}
            {i + 1 > 28 ? " (last day in shorter months)" : ""}
          </option>
        ))}
      </select>
    </div>
  );
}

export function SettingsFields({ values, setValues, errors }) {
  const field = (key, text) => (
    <AmountInput
      id={`setting-${key}`}
      label={text}
      value={values[key]}
      onChange={(v) => setValues({ ...values, [key]: v })}
      error={errors[key]}
    />
  );
  return (
    <div className="space-y-4">
      {field("medicineCost", "Monthly medicine cost (Medicine is full at this amount)")}
      <DaySelect
        id="setting-purchaseDay"
        text="Medicine purchase day (each month)"
        value={values.purchaseDay}
        onChange={(v) => setValues({ ...values, purchaseDay: v })}
      />
      {field("subscriptionCost", "Monthly subscription cost (Subscription is full at this amount)")}
      <DaySelect
        id="setting-subscriptionDay"
        text="Subscription payment day (each month)"
        value={values.subscriptionDay}
        onChange={(v) => setValues({ ...values, subscriptionDay: v })}
      />
      {field("foodBudget", "Daily food budget (taken first from every income)")}
      <PercentFields values={values} setValues={setValues} errors={errors} />
      {field("outingCap", "Outing fund size (Outing is full at this amount)")}
    </div>
  );
}

// Medicine, Subscription and Outing are typed in; Savings gets whatever is left, so
// the four always add up to 100. Savings is only a recommendation: on each income the
// person chooses how much to put in Savings.
function PercentFields({ values, setValues, errors }) {
  const savings = savingsPct(values);
  const pctField = (key, text) => (
    <div>
      <label htmlFor={`setting-${key}`} className={label}>
        {text}
      </label>
      <div className="relative">
        <input
          id={`setting-${key}`}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          className={`${input} num pr-10 text-2xl`}
          value={values[key]}
          onChange={(e) => setValues({ ...values, [key]: e.target.value })}
          aria-invalid={Boolean(errors[key])}
        />
        <span className="absolute top-1/2 right-4 -translate-y-1/2 text-muted">%</span>
      </div>
      {errors[key] && <p className="mt-1 text-sm text-danger">{errors[key]}</p>}
    </div>
  );
  return (
    <div className={`${card} space-y-3`}>
      <p className="font-semibold">After food, how should the rest be shared?</p>
      <div className="grid grid-cols-3 gap-3">
        {pctField("medicinePct", "Medicine")}
        {pctField("subscriptionPct", "Subscription")}
        {pctField("outingPct", "Outing")}
      </div>
      <p className={savings === null ? "text-sm text-danger" : "text-sm text-muted"}>
        {savings === null
          ? TOO_MUCH
          : `Recommended for Savings: the rest, ${savings}%. You choose how much to save each time.`}
      </p>
      <p className="text-sm text-muted">When Medicine, Subscription or Outing is full, its extra goes to Savings.</p>
    </div>
  );
}

const TYPED_PCTS = ["medicinePct", "subscriptionPct", "outingPct"];
const TOO_MUCH = "Medicine, Subscription and Outing together can be at most 100%.";

// Savings % from the typed percentages, or null if they are not valid.
function savingsPct(values) {
  let total = 0;
  for (const key of TYPED_PCTS) {
    const result = parseSetting(values[key], [0, 100]);
    if (!result.ok) return null;
    total += result.value;
  }
  return total > 100 ? null : 100 - total;
}

// Old-rule settings have no subscription yet: the form starts from the new defaults,
// and saving it switches the new rules on from that moment.
export function toTextValues(settings) {
  const full = usesNewRules(settings) ? settings : { ...settings, ...NEW_RULE_DEFAULTS };
  return Object.fromEntries(Object.entries(full).map(([k, v]) => [k, String(v)]));
}

// Returns { settings } or { errors }.
export function readSettings(values) {
  const settings = {};
  const errors = {};
  for (const [key, range] of Object.entries({ ...LIMITS, ...SUB_LIMITS })) {
    const result = parseSetting(values[key], range);
    if (result.ok) settings[key] = result.value;
    else errors[key] = result.error;
  }
  for (const key of TYPED_PCTS) {
    const result = parseSetting(values[key], [0, 100]);
    if (result.ok) settings[key] = result.value;
    else errors[key] = "Use a whole number from 0 to 100.";
  }
  if (TYPED_PCTS.every((key) => !errors[key])) {
    const savings = savingsPct(values);
    if (savings === null) errors.outingPct = TOO_MUCH;
    else settings.savingsPct = savings;
  }
  return Object.keys(errors).length > 0 ? { errors } : { settings };
}

export default function Setup({ onDone }) {
  const [step, setStep] = useState("settings"); // settings | pin | confirm | saving
  const [values, setValues] = useState(toTextValues(DEFAULT_SETTINGS));
  const [errors, setErrors] = useState({});
  const [settings, setSettings] = useState(null);
  const [firstPin, setFirstPin] = useState("");
  const [message, setMessage] = useState("");

  function next(e) {
    e.preventDefault();
    const result = readSettings(values);
    setErrors(result.errors ?? {});
    if (result.settings) {
      setSettings(result.settings);
      setStep("pin");
    }
  }

  async function confirmPin(pin) {
    if (pin !== firstPin) {
      setMessage("The PINs did not match. Choose your PIN again.");
      setFirstPin("");
      setStep("pin");
      return;
    }
    setStep("saving");
    try {
      await onDone(pin, settings);
    } catch {
      setMessage("Could not save. Please try again.");
      setStep("pin");
    }
  }

  if (step === "settings") {
    return (
      <form onSubmit={next} className="mx-auto max-w-md space-y-5 p-4" noValidate>
        <h1 className="text-[26px] font-extrabold tracking-tight">Welcome</h1>
        <p className="text-muted">Set your numbers. You can change them later in Settings.</p>
        <SettingsFields values={values} setValues={setValues} errors={errors} />
        <button type="submit" className={button}>
          Next: choose a PIN
        </button>
      </form>
    );
  }

  return (
    <div className="mx-auto max-w-md space-y-6 p-4">
      <h1 className="text-[26px] font-extrabold tracking-tight">{step === "confirm" ? "Enter the PIN again" : "Choose a 6-digit PIN"}</h1>
      <div className="rounded-[22px] bg-mustard-soft p-4 text-sm text-ink">
        Your data is encrypted with this PIN. <strong>If you forget it, your data is lost</strong> unless you have a
        backup file. Nobody can reset it.
      </div>
      {message && <p className="text-danger">{message}</p>}
      {step === "saving" ? (
        <p className="text-center text-muted">Setting up encryption…</p>
      ) : (
        <PinPad
          key={step}
          onComplete={(pin) => {
            if (step === "pin") {
              setFirstPin(pin);
              setMessage("");
              setStep("confirm");
            } else {
              confirmPin(pin);
            }
          }}
        />
      )}
    </div>
  );
}
