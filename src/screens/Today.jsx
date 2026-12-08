// Today: income input with a live preview of the split, today's income split with
// "Undo", the "I spent money" card, balances (tap one to open it), safe-to-spend,
// medicine status and the backup reminder.
import { useState } from "react";
import { useApp } from "../state/AppState.jsx";
import { daysBetween, formatDay } from "../core/dates.js";
import { formatPKR, parseAmount } from "../core/money.js";
import { replay } from "../core/replay.js";
import AmountInput from "../components/AmountInput.jsx";
import BalanceCards from "../components/BalanceCards.jsx";
import SplitCard from "../components/SplitCard.jsx";
import SpendCard from "../components/SpendCard.jsx";
import SafeToSpend from "../components/SafeToSpend.jsx";
import BackupReminder from "../components/BackupReminder.jsx";
import EntryForm from "../components/EntryForm.jsx";
import NextGoal from "../components/NextGoal.jsx";
import { Icon, IconTile } from "../components/icons.jsx";
import { button, buttonDanger, buttonQuiet, card } from "../components/ui.js";

export default function Today({ onOpenSettings, onOpenGoals, onOpenBucket }) {
  const { today, view, data, addEntry, removeEntry, lock } = useApp();
  const [amount, setAmount] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [confirmUndo, setConfirmUndo] = useState(false);
  const [adding, setAdding] = useState(false);

  async function addIncome(e) {
    e.preventDefault();
    const parsed = parseAmount(amount);
    if (!parsed.ok) {
      setError(parsed.error);
      return;
    }
    setSaving(true);
    const result = await addEntry({ type: "income", date: today, amount: parsed.value });
    setSaving(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setError("");
    setAmount("");
    setConfirmUndo(false);
  }

  async function undoIncome(id) {
    const result = await removeEntry(id);
    setConfirmUndo(false);
    if (!result.ok) setError(result.error);
  }

  if (adding) {
    return (
      <div className="space-y-4">
        <h1 className="text-[26px] font-extrabold tracking-tight">New entry</h1>
        <EntryForm
          initial={null}
          today={today}
          startType="deposit"
          onCancel={() => setAdding(false)}
          onSubmit={async (fields) => {
            const result = await addEntry(fields);
            if (result.ok) setAdding(false);
            return result;
          }}
        />
      </div>
    );
  }

  const { balances, settings, nextPurchase, overdue } = view;
  const preview = previewSplit(data.events, today, amount);
  const incomesToday = data.events.filter((ev) => ev.type === "income" && ev.date === today);
  const lastIncome = incomesToday.reduce((last, ev) => (!last || ev.seq > last.seq ? ev : last), null);
  const todaySplit = { medicine: 0, food: 0, outing: 0, savings: 0 };
  for (const ev of incomesToday) {
    const split = view.results[ev.id]?.split;
    for (const key of Object.keys(todaySplit)) todaySplit[key] += split?.[key] ?? 0;
  }
  const todayTotal = incomesToday.reduce((sum, ev) => sum + ev.amount, 0);
  const stillNeeded = Math.max(0, settings.medicineCost - balances.medicine);
  const daysToPurchase = daysBetween(today, nextPurchase);

  return (
    <div className="space-y-4">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-[26px] font-extrabold tracking-tight">Today</h1>
          <p className="text-sm text-muted">{formatDay(today)}</p>
        </div>
        <button
          type="button"
          onClick={lock}
          aria-label="Lock app"
          className="flex h-11 w-11 items-center justify-center rounded-[14px] bg-cream"
        >
          <Icon name="lock" />
        </button>
      </header>

      <BackupReminder lastBackupAt={data.prefs.lastBackupAt} now={Date.now()} onOpen={onOpenSettings} />

      <form onSubmit={addIncome} className={`${card} space-y-3`} noValidate>
        <p className="text-lg font-extrabold">I got money</p>
        <AmountInput id="income" label="How much did you earn?" value={amount} onChange={setAmount} error={error} />
        <button type="submit" className={button} disabled={saving}>
          Add income
        </button>
      </form>

      {preview && <SplitCard title={`If you add ${formatPKR(preview.amount)}, it goes to:`} split={preview.split} showShort />}

      {lastIncome && (
        <SplitCard title={`Today's income ${formatPKR(todayTotal)} went to:`} split={todaySplit}>
          {!confirmUndo ? (
            <button type="button" className={buttonQuiet} onClick={() => setConfirmUndo(true)}>
              Undo last income ({formatPKR(lastIncome.amount)})
            </button>
          ) : (
            <div className="space-y-2">
              <p className="text-sm">Remove the {formatPKR(lastIncome.amount)} income? Balances will be worked out again.</p>
              <div className="flex gap-3">
                <button type="button" className={buttonQuiet} onClick={() => setConfirmUndo(false)}>
                  Keep it
                </button>
                <button type="button" className={buttonDanger} onClick={() => undoIncome(lastIncome.id)}>
                  Remove
                </button>
              </div>
            </div>
          )}
        </SplitCard>
      )}

      {view.today.foodShort > 0 && (
        <div className={`${card} text-sm text-danger`}>
          <p>Food budget not yet covered today: {formatPKR(view.today.foodShort)}</p>
        </div>
      )}

      <SpendCard />

      <div className="flex items-baseline justify-between">
        <h2 className="text-lg font-extrabold">Your buckets</h2>
        <span className="text-xs font-semibold text-muted">tap one to see or change it</span>
      </div>
      <BalanceCards balances={balances} onOpen={onOpenBucket} />

      <NextGoal goals={data.goals} progress={view.goals} today={today} onOpen={onOpenGoals} />

      <SafeToSpend value={view.safeToSpend} enoughData={view.averages.income30 !== null} />

      <div className={`${card} flex gap-3 text-sm`}>
        <IconTile name="medicine" />
        <div className="space-y-1">
          <p className="font-semibold text-muted">Medicine</p>
          <p>
            Next purchase: <strong>{formatDay(nextPurchase)}</strong>{" "}
            {overdue ? (
              <span className="text-danger">(overdue)</span>
            ) : (
              <span className="text-muted">({daysToPurchase === 0 ? "today" : `in ${daysToPurchase} days`})</span>
            )}
          </p>
          <p>
            Needed per day to be ready: <span className="num">{formatPKR(view.today.medTarget)}</span>
          </p>
          {view.today.medShort > 0 && (
            <p className="text-muted">
              Today's % gave {formatPKR(view.today.medTarget - view.today.medShort)} of that so far.
            </p>
          )}
          <p>
            Still needed this cycle: <span className="num">{formatPKR(stillNeeded)}</span>
          </p>
        </div>
      </div>

      <button type="button" className={buttonQuiet} onClick={() => setAdding(true)}>
        + Other entry (add to savings, emergency, bought medicine)
      </button>
    </div>
  );
}

// How a typed income would be split, worked out by replaying the log with it added.
// Nothing is saved. Returns null while the amount is empty or not valid.
function previewSplit(events, today, text) {
  if (text.trim() === "") return null;
  const parsed = parseAmount(text);
  if (!parsed.ok) return null;
  const seq = Math.max(0, ...events.map((e) => e.seq)) + 1;
  const probe = { id: "preview", seq, at: Date.now(), type: "income", date: today, amount: parsed.value };
  const split = replay([...events, probe], today).results.preview?.split;
  return split ? { amount: parsed.value, split } : null;
}
