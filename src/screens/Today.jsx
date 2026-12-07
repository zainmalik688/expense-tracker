// Today: income input, the split of the last income, balances, safe-to-spend,
// medicine status and the backup reminder.
import { useState } from "react";
import { useApp } from "../state/AppState.jsx";
import { daysBetween, formatDay } from "../core/dates.js";
import { formatPKR, parseAmount } from "../core/money.js";
import AmountInput from "../components/AmountInput.jsx";
import BalanceCards from "../components/BalanceCards.jsx";
import SplitCard from "../components/SplitCard.jsx";
import SafeToSpend from "../components/SafeToSpend.jsx";
import BackupReminder from "../components/BackupReminder.jsx";
import EntryForm from "../components/EntryForm.jsx";
import NextGoal from "../components/NextGoal.jsx";
import { Icon, IconTile } from "../components/icons.jsx";
import { button, buttonQuiet, card } from "../components/ui.js";

export default function Today({ onOpenSettings, onOpenGoals }) {
  const { today, view, data, addEntry, lock } = useApp();
  const [amount, setAmount] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [lastIncome, setLastIncome] = useState(null); // { id, date }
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
    setLastIncome({ id: result.id, date: today });
  }

  if (adding) {
    return (
      <div className="space-y-4">
        <h1 className="text-[26px] font-extrabold tracking-tight">New entry</h1>
        <EntryForm
          initial={null}
          today={today}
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
  const incomeEvent = lastIncome?.date === today ? data.events.find((ev) => ev.id === lastIncome.id) : null;
  const incomeResult = incomeEvent ? view.results[incomeEvent.id] : null;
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
        <AmountInput id="income" label="Income received" value={amount} onChange={setAmount} error={error} />
        <button type="submit" className={button} disabled={saving}>
          Add income
        </button>
      </form>

      {incomeResult?.split && <SplitCard amount={incomeEvent.amount} split={incomeResult.split} />}

      {(view.today.medShort > 0 || view.today.foodShort > 0) && (
        <div className={`${card} text-sm text-danger`}>
          {view.today.medShort > 0 && <p>Medicine share still needed today: {formatPKR(view.today.medShort)}</p>}
          {view.today.foodShort > 0 && <p>Food budget not yet covered today: {formatPKR(view.today.foodShort)}</p>}
        </div>
      )}

      <div className="flex items-baseline justify-between">
        <h2 className="text-lg font-extrabold">Your buckets</h2>
        <span className="text-xs font-semibold text-muted">filled in this order</span>
      </div>
      <BalanceCards balances={balances} />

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
            Today's share: <span className="num">{formatPKR(view.today.medTarget)}</span>
          </p>
          <p>
            Still needed this cycle: <span className="num">{formatPKR(stillNeeded)}</span>
          </p>
        </div>
      </div>

      <button type="button" className={buttonQuiet} onClick={() => setAdding(true)}>
        + Spend, deposit or other entry
      </button>
    </div>
  );
}
