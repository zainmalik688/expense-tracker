// Entries grouped by day, newest first. Red entries needed money from Savings.
// "Leftover food → Savings" lines are not stored; the replay works them out.
import { useApp } from "../state/AppState.jsx";
import { formatDay } from "../core/dates.js";
import { formatPKR } from "../core/money.js";
import { Icon } from "../components/icons.jsx";
import { BUCKET_LABELS, TYPE_LABELS, card } from "../components/ui.js";

const newestFirst = (a, b) => (a.date !== b.date ? (a.date < b.date ? 1 : -1) : b.at - a.at || b.seq - a.seq);

export default function History({ onEdit }) {
  const { data, view } = useApp();
  const goalNames = new Map(data.goals.map((g) => [g.id, g.name]));
  const leftovers = Object.fromEntries(view.days.map((d) => [d.date, d.leftoverFood]));

  const groups = [];
  for (const event of [...data.events].sort(newestFirst)) {
    const last = groups[groups.length - 1];
    if (last?.date === event.date) last.events.push(event);
    else groups.push({ date: event.date, events: [event] });
  }

  return (
    <div className="space-y-4">
      <h1 className="text-[26px] font-extrabold tracking-tight">History</h1>
      <p className="text-sm text-muted">Tap an entry to change it or delete it.</p>
      {groups.map((group) => (
        <section key={group.date} className={card}>
          <h2 className="mb-2 text-sm text-muted">{formatDay(group.date)}</h2>
          {leftovers[group.date] > 0 && (
            <p className="flex justify-between py-1 text-sm text-muted">
              <span>Leftover food → Savings</span>
              <span className="num">{formatPKR(leftovers[group.date])}</span>
            </p>
          )}
          <ul>
            {group.events.map((event) => {
              const editable = event.type !== "setup" && event.type !== "settings";
              const red = view.results[event.id]?.red;
              const goalName = event.type === "goal_bought" ? goalNames.get(event.goalId) : undefined;
              const title =
                event.type === "spend"
                  ? `Spent · ${BUCKET_LABELS[event.bucket]}`
                  : TYPE_LABELS[event.type] + (goalName ? ` · ${goalName}` : "");
              const text = event.reason ?? event.note;
              const body = (
                <>
                  <span className="min-w-0 flex-1">
                    <span className={red ? "text-danger" : ""}>{title}</span>
                    {text && <span className="block truncate text-xs text-muted">{text}</span>}
                  </span>
                  {event.amount !== undefined && (
                    <span className={`num ml-3 shrink-0 font-semibold ${red ? "text-danger" : ""}`}>
                      {event.type === "income" || event.type === "deposit" ? "+" : "−"}
                      {formatPKR(event.amount)}
                    </span>
                  )}
                </>
              );
              return (
                <li key={event.id} className="border-t border-line first:border-t-0">
                  {editable ? (
                    <button
                      type="button"
                      onClick={() => onEdit(event.id)}
                      className="flex min-h-11 w-full items-center justify-between gap-2 py-2 text-left"
                    >
                      {body}
                      <Icon name="chevron" className="h-4 w-4 shrink-0 text-muted" />
                    </button>
                  ) : (
                    <div className="flex items-center justify-between py-2 text-muted">{body}</div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
