// Today: income input with a live preview of the split (new rules: the person types
// how much of the recommended Savings to save), today's income split with "Undo", the
// "I spent money" card, balances (tap one to open it), safe-to-spend, medicine and
// subscription status and the backup reminder.
import { useState } from "react";
import { useApp } from "../state/AppState.jsx";
import { daysBetween, firstPurchaseOnOrAfter, formatDay } from "../core/dates.js";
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
  const [toSavings, setToSavings] = useState("");
  const [savingsError, setSavingsError] = useState("");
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
    const fields = { type: "income", date: today, amount: parsed.value };
    if (view.newRules) {
      const recommended = previewSplit(data.events, today, amount)?.split.recommended ?? 0;
      const chosen = readSaving(toSavings, recommended);
      if (!chosen.ok) {
        setSavingsError(chosen.error);
        return;
      }
      fields.toSavings = chosen.value;
    }
    setSavingsError("");
    setSaving(true);
    const result = await addEntry(fields);
    setSaving(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setError("");
    setAmount("");
    setToSavings("");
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

  const { balances, settings, nextPurchase, overdue, newRules } = view;
  const recommended = newRules ? (previewSplit(data.events, today, amount)?.split.recommended ?? 0) : 0;
  const typedSaving = readSaving(toSavings, recommended);
  const preview = previewSplit(data.events, today, amount, typedSaving.ok ? typedSaving.value : 0);
  const incomesToday = data.events.filter((ev) => ev.type === "income" && ev.date === today);
  const lastIncome = incomesToday.reduce((last, ev) => (!last || ev.seq > last.seq ? ev : last), null);
  const todaySplit = { medicine: 0, food: 0, subscription: 0, outing: 0, savings: 0 };
  for (const ev of incomesToday) {
    const split = view.results[ev.id]?.split;
    for (const key of Object.keys(todaySplit)) todaySplit[key] += split?.[key] ?? 0;
  }
  const todayTotal = incomesToday.reduce((sum, ev) => sum + ev.amount, 0);
  const stillNeeded = Math.max(0, settings.medicineCost - balances.medicine);
  const daysToPurchase = daysBetween(today, nextPurchase);
  const nextPayment = newRules ? firstPurchaseOnOrAfter(today, settings.subscriptionDay) : null;
  const daysToPayment = newRules ? daysBetween(today, nextPayment) : 0;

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
        {newRules && recommended > 0 && (
          <div className="space-y-2 rounded-2xl bg-sand p-3">
            <p className="font-extrabold">Recommended for Savings: {formatPKR(recommended)}</p>
            <p className="text-sm text-muted">
              You choose how much to put in Savings. What you do not save goes to Outing.
            </p>
            <AmountInput
              id="income-to-savings"
              label="How much will you put in Savings?"
              value={toSavings}
              onChange={(v) => {
                setToSavings(v);
                setSavingsError("");
              }}
              error={savingsError}
            />
            <div className="grid grid-cols-2 gap-2">
              <button type="button" className={buttonQuiet} onClick={() => setToSavings(String(recommended))}>
                Save all {formatPKR(recommended)}
              </button>
              <button type="button" className={buttonQuiet} onClick={() => setToSavings("0")}>
                Save nothing
              </button>
            </div>
          </div>
        )}
        <button type="submit" className={button} disabled={saving}>
          Add income
        </button>
      </form>

      {!newRules && (
        <div className="rounded-[22px] bg-mustard-soft p-4 text-sm text-ink">
          <p className="font-semibold">New money rules are ready.</p>
          <p>
            Subscription bucket, you choose your Savings, full buckets send extra to Savings, leftover food stays.
            Open Settings → Money settings, check the numbers and tap Save to switch them on.
          </p>
          <button type="button" className={`${buttonQuiet} mt-2`} onClick={onOpenSettings}>
            Open Settings
          </button>
        </div>
      )}

      {preview && (
        <SplitCard
          title={`If you add ${formatPKR(preview.amount)}, it goes to:`}
          split={preview.split}
          showShort
          showSubscription={newRules}
        />
      )}

      {lastIncome && (
        <SplitCard title={`Today's income ${formatPKR(todayTotal)} went to:`} split={todaySplit} showSubscription={newRules}>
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
      <BalanceCards balances={balances} room={view.room} onOpen={onOpenBucket} />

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

      {newRules && (
        <div className={`${card} flex gap-3 text-sm`}>
          <IconTile name="subscription" />
          <div className="space-y-1">
            <p className="font-semibold text-muted">Subscription</p>
            <p>
              Next payment: <strong>{formatDay(nextPayment)}</strong>{" "}
              <span className="text-muted">({daysToPayment === 0 ? "today" : `in ${daysToPayment} days`})</span>
            </p>
            {view.room.subscription === 0 ? (
              <p className="font-semibold text-forest">Full: goal completed ({formatPKR(settings.subscriptionCost)}).</p>
            ) : (
              <p>
                Still needed: <span className="num">{formatPKR(view.room.subscription)}</span> of{" "}
                {formatPKR(settings.subscriptionCost)}
              </p>
            )}
            <p className="text-muted">When you pay it, use "I spent money" → Subscription and pick the date.</p>
          </div>
        </div>
      )}

      <button type="button" className={buttonQuiet} onClick={() => setAdding(true)}>
        + Other entry (add to savings, emergency, bought medicine)
      </button>
    </div>
  );
}

// The typed Savings amount: empty or not a whole number is an error; more than the
// recommendation is refused (the rest of the income already has a place).
function readSaving(text, recommended) {
  const clean = text.replace(/[,\s]/g, "");
  if (recommended === 0) return { ok: true, value: 0 };
  if (clean === "") return { ok: false, error: "Type how much you put in Savings (0 is fine)." };
  if (!/^\d+$/.test(clean)) return { ok: false, error: "Use whole rupees only." };
  const value = Number(clean);
  if (value > recommended) return { ok: false, error: `At most ${formatPKR(recommended)} (the recommended amount).` };
  return { ok: true, value };
}

// How a typed income would be split, worked out by replaying the log with it added.
// Nothing is saved. Returns null while the amount is empty or not valid.
function previewSplit(events, today, text, toSavings = 0) {
  if (text.trim() === "") return null;
  const parsed = parseAmount(text);
  if (!parsed.ok) return null;
  const seq = Math.max(0, ...events.map((e) => e.seq)) + 1;
  const probe = { id: "preview", seq, at: Date.now(), type: "income", date: today, amount: parsed.value, toSavings };
  const split = replay([...events, probe], today).results.preview?.split;
  return split ? { amount: parsed.value, split } : null;
}
