// Goals: add, edit, reorder and delete; progress bars, amount left, ETA; and
// "Goal done, I bought it" (Q10). Savings fill the goals strictly in this order.
import { useState } from "react";
import { useApp } from "../state/AppState.jsx";
import { formatDay, karachiDate } from "../core/dates.js";
import { formatPKR, parseAmount } from "../core/money.js";
import { GOAL_NAME_MAX } from "../storage/backupSchema.js";
import AmountInput from "../components/AmountInput.jsx";
import ProgressBar from "../components/ProgressBar.jsx";
import { etaText } from "../components/NextGoal.jsx";
import { button, buttonDanger, buttonQuiet, card, heroCard, input, label } from "../components/ui.js";

function GoalForm({ initial, submitText, onSubmit, onCancel }) {
  const [name, setName] = useState(initial?.name ?? "");
  const [amount, setAmount] = useState(initial ? String(initial.amount) : "");
  const [errors, setErrors] = useState({});

  async function submit(e) {
    e.preventDefault();
    const found = {};
    const parsed = parseAmount(amount);
    if (!parsed.ok) found.amount = parsed.error;
    if (name.trim() === "") found.name = "Give the goal a name.";
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    const result = await onSubmit({ name, amount: parsed.value });
    if (!result.ok) setErrors({ form: result.error });
  }

  const id = initial?.id ?? "new";
  return (
    <form onSubmit={submit} className="space-y-3" noValidate>
      <div>
        <label htmlFor={`goal-name-${id}`} className={label}>
          Goal name (stays on this phone)
        </label>
        <input
          id={`goal-name-${id}`}
          className={input}
          maxLength={GOAL_NAME_MAX}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        {errors.name && <p className="mt-1 text-sm text-danger">{errors.name}</p>}
      </div>
      <AmountInput id={`goal-amount-${id}`} label="Amount" value={amount} onChange={setAmount} error={errors.amount} />
      {errors.form && <p className="text-sm text-danger">{errors.form}</p>}
      <div className="flex gap-3">
        {onCancel && (
          <button type="button" className={buttonQuiet} onClick={onCancel}>
            Cancel
          </button>
        )}
        <button type="submit" className={button}>
          {submitText}
        </button>
      </div>
    </form>
  );
}

function BuyForm({ goal, onBuy, onCancel }) {
  const [amount, setAmount] = useState(String(goal.amount));
  const [error, setError] = useState("");

  async function submit(e) {
    e.preventDefault();
    const parsed = parseAmount(amount);
    if (!parsed.ok) return setError(parsed.error);
    const result = await onBuy(parsed.value);
    if (!result.ok) setError(result.error);
  }

  return (
    <form onSubmit={submit} className="space-y-3" noValidate>
      <AmountInput id={`buy-${goal.id}`} label="What did it cost?" value={amount} onChange={setAmount} error={error} />
      <p className="text-xs text-muted">
        This amount leaves Savings today and the goal moves to "Bought". The goals after it keep their progress.
      </p>
      <div className="flex gap-3">
        <button type="button" className={buttonQuiet} onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className={button}>
          I bought it
        </button>
      </div>
    </form>
  );
}

function GoalCard({ goal, progress, count }) {
  const { today, updateGoal, moveGoalBy, deleteGoal, buyGoal } = useApp();
  const [mode, setMode] = useState(null); // null | edit | delete | buy

  if (mode === "edit") {
    return (
      <div className={card}>
        <GoalForm
          initial={goal}
          submitText="Save"
          onCancel={() => setMode(null)}
          onSubmit={async (fields) => {
            const result = await updateGoal(goal.id, fields);
            if (result.ok) setMode(null);
            return result;
          }}
        />
      </div>
    );
  }

  const small = "rounded-full bg-sand px-4 py-2.5 text-sm font-semibold disabled:opacity-30";
  return (
    <div className={`${card} space-y-2`}>
      <p className="flex justify-between gap-3">
        <span className="min-w-0 truncate font-semibold">
          <span className="text-muted">{progress.position}.</span> {goal.name}
        </span>
        <span className="num shrink-0">{formatPKR(goal.amount)}</span>
      </p>
      <ProgressBar value={progress.saved} max={progress.amount} label={`${goal.name} progress`} />
      <p className="text-sm text-ink">
        Saved <span className="num">{formatPKR(progress.saved)}</span> · Left{" "}
        <span className="num">{formatPKR(progress.left)}</span>
      </p>
      <p className={`text-sm ${progress.done ? "text-forest" : "text-muted"}`}>
        {etaText(progress.eta, today)}
      </p>

      {mode === "buy" && (
        <BuyForm goal={goal} onCancel={() => setMode(null)} onBuy={(amount) => buyGoal(goal.id, amount)} />
      )}
      {mode === "delete" && (
        <div className="space-y-2">
          <p className="text-sm text-ink">Delete this goal? No money moves.</p>
          <div className="flex gap-3">
            <button type="button" className={buttonQuiet} onClick={() => setMode(null)}>
              Cancel
            </button>
            <button type="button" className={buttonDanger} onClick={() => deleteGoal(goal.id)}>
              Delete
            </button>
          </div>
        </div>
      )}
      {mode === null && (
        <>
          {progress.done && (
            <button type="button" className={button} onClick={() => setMode("buy")}>
              Goal done, I bought it
            </button>
          )}
          <div className="flex flex-wrap gap-2">
            <button type="button" className={small} disabled={progress.position === 1} onClick={() => moveGoalBy(goal.id, -1)} aria-label={`Move ${goal.name} up`}>
              ↑ Up
            </button>
            <button type="button" className={small} disabled={progress.position === count} onClick={() => moveGoalBy(goal.id, 1)} aria-label={`Move ${goal.name} down`}>
              ↓ Down
            </button>
            <button type="button" className={small} onClick={() => setMode("edit")}>
              Edit
            </button>
            <button type="button" className={small} onClick={() => setMode("delete")}>
              Delete
            </button>
          </div>
        </>
      )}
    </div>
  );
}

export default function Goals() {
  const { data, view, addGoal } = useApp();
  const [adding, setAdding] = useState(false);
  const byId = new Map(data.goals.map((g) => [g.id, g]));
  const bought = data.goals.filter((g) => g.archivedAt).sort((a, b) => b.archivedAt - a.archivedAt);
  const avg = view.averages.savings30;

  return (
    <div className="space-y-4">
      <h1 className="text-[26px] font-extrabold tracking-tight">Goals</h1>
      <div className={`${heroCard} space-y-1 text-sm`}>
        <p className="font-semibold text-ink-muted">Savings</p>
        <p className={`num text-3xl font-extrabold tracking-tight ${view.balances.savings < 0 ? "text-terra-light" : ""}`}>
          {formatPKR(view.balances.savings)}
        </p>
        <p className="text-ink-muted">
          Average saved per day (30 days): {avg === null ? "not enough data yet" : formatPKR(avg)}
        </p>
        <p className="text-xs text-ink-muted">Savings fill the goals from the top, one at a time.</p>
      </div>

      {view.goals.map((progress) => (
        <GoalCard key={progress.id} goal={byId.get(progress.id)} progress={progress} count={view.goals.length} />
      ))}

      {adding ? (
        <div className={card}>
          <GoalForm
            submitText="Add goal"
            onCancel={() => setAdding(false)}
            onSubmit={async (fields) => {
              const result = await addGoal(fields);
              if (result.ok) setAdding(false);
              return result;
            }}
          />
        </div>
      ) : (
        <button type="button" className={buttonQuiet} onClick={() => setAdding(true)}>
          + Add a goal
        </button>
      )}

      {bought.length > 0 && (
        <section className={card}>
          <h2 className="mb-2 text-sm text-muted">Bought</h2>
          <ul>
            {bought.map((g) => (
              <li key={g.id} className="flex justify-between gap-3 border-t border-line py-2 text-sm first:border-t-0">
                <span className="truncate">{g.name}</span>
                <span className="shrink-0 text-muted">{formatDay(karachiDate(g.archivedAt))}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
