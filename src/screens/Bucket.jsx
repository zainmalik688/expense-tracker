// One bucket on its own page (Food, Medicine, Subscription, Outing or Savings): what it holds now,
// a quick "I spent money" form for it, and every entry that put money in or took
// money out, newest first. Tap an entry to change it or delete it.
import { useState } from "react";
import { useApp } from "../state/AppState.jsx";
import { formatDay } from "../core/dates.js";
import { formatPKR } from "../core/money.js";
import SpendCard from "../components/SpendCard.jsx";
import EntryForm from "../components/EntryForm.jsx";
import { Icon, IconTile } from "../components/icons.jsx";
import { buttonQuiet, card, heroCard } from "../components/ui.js";

export const BUCKET_PAGES = {
  food: { name: "Food", spendBucket: "food" },
  medicine: { name: "Medicine", spendBucket: "medicine" },
  subscription: { name: "Subscription", spendBucket: "subscription" },
  outing: { name: "Outing Fund", spendBucket: "outing" },
  savings: { name: "Savings", spendBucket: "other" },
};

const newestFirst = (a, b) => (a.date !== b.date ? (a.date < b.date ? 1 : -1) : b.at - a.at || b.seq - a.seq);

// The rows for this bucket: [event, title, signed amount] (amount > 0 means money in).
function rowsFor(key, events, results) {
  const page = BUCKET_PAGES[key];
  const rows = [];
  for (const event of [...events].sort(newestFirst)) {
    if (event.type === "income") {
      const share = results[event.id]?.split?.[key] ?? 0;
      if (share > 0) rows.push([event, `From income of ${formatPKR(event.amount)}`, share]);
    } else if (event.type === "spend" && event.bucket === page.spendBucket) {
      rows.push([event, key === "savings" ? "Spent (other)" : "Spent", -event.amount]);
    } else if (key === "medicine" && event.type === "medicine_bought") {
      rows.push([event, "Bought medicine", -event.amount]);
    } else if (key === "savings" && event.type === "deposit") {
      rows.push([event, "Added to Savings", event.amount]);
    } else if (key === "savings" && event.type === "withdrawal") {
      rows.push([event, "Emergency withdrawal", -event.amount]);
    }
  }
  return rows;
}

export default function Bucket({ bucketKey, onBack, onEdit }) {
  const { data, view, today, addEntry } = useApp();
  const [adding, setAdding] = useState(null); // null or an entry type
  const page = BUCKET_PAGES[bucketKey];

  if (adding) {
    return (
      <div className="space-y-4">
        <h1 className="text-[26px] font-extrabold tracking-tight">New entry</h1>
        <EntryForm
          initial={null}
          today={today}
          startType={adding}
          onCancel={() => setAdding(null)}
          onSubmit={async (fields) => {
            const result = await addEntry(fields);
            if (result.ok) setAdding(null);
            return result;
          }}
        />
      </div>
    );
  }

  const rows = rowsFor(bucketKey, data.events, view.results);
  const balance = view.balances[bucketKey];

  return (
    <div className="space-y-4">
      <button type="button" onClick={onBack} className="flex min-h-11 items-center gap-1 font-semibold text-muted">
        <Icon name="chevron" className="h-4 w-4 rotate-180" /> Back
      </button>
      <div className={`${heroCard} flex items-center gap-4`}>
        <IconTile name={bucketKey} />
        <div>
          <p className="text-sm font-semibold text-ink-muted">{page.name} has</p>
          <p className={`num text-3xl font-extrabold ${balance < 0 ? "text-danger-soft" : ""}`}>{formatPKR(balance)}</p>
          {view.room?.[bucketKey] === 0 && (
            <p className="text-sm font-semibold text-forest-light">Bucket is full: goal completed. Extra income goes to Savings.</p>
          )}
        </div>
      </div>

      <SpendCard key={bucketKey} fixedBucket={page.spendBucket} />

      {bucketKey === "medicine" && (
        <button type="button" className={buttonQuiet} onClick={() => setAdding("medicine_bought")}>
          I bought this month's medicine
        </button>
      )}
      {bucketKey === "savings" && (
        <div className="grid grid-cols-2 gap-3">
          <button type="button" className={buttonQuiet} onClick={() => setAdding("deposit")}>
            Add money
          </button>
          <button type="button" className={buttonQuiet} onClick={() => setAdding("withdrawal")}>
            Emergency take-out
          </button>
        </div>
      )}

      <section className={card}>
        <h2 className="text-lg font-extrabold">Money in and out</h2>
        <p className="mb-2 text-sm text-muted">Tap an entry to change it or delete it.</p>
        {rows.length === 0 && <p className="py-2 text-sm text-muted">Nothing here yet.</p>}
        <ul>
          {rows.map(([event, title, amount]) => (
            <li key={event.id} className="border-t border-line first:border-t-0">
              <button
                type="button"
                onClick={() => onEdit(event.id)}
                className="flex min-h-11 w-full items-center justify-between gap-2 py-2 text-left"
              >
                <span className="min-w-0 flex-1">
                  <span>{title}</span>
                  <span className="block truncate text-xs text-muted">
                    {formatDay(event.date)}
                    {event.note || event.reason ? ` · ${event.reason ?? event.note}` : ""}
                  </span>
                </span>
                <span className={`num ml-3 shrink-0 font-semibold ${amount < 0 ? "text-ink" : "text-forest"}`}>
                  {amount > 0 ? "+" : "−"}
                  {formatPKR(Math.abs(amount))}
                </span>
                <Icon name="chevron" className="h-4 w-4 shrink-0 text-muted" />
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
