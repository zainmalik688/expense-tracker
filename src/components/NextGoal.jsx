// The next unfinished goal on Today: progress bar, amount left and ETA.
import { addDays, formatDay } from "../core/dates.js";
import { formatPKR } from "../core/money.js";
import ProgressBar from "./ProgressBar.jsx";
import { card } from "./ui.js";

export function etaText(eta, today) {
  if (eta.state === "done") return "Reached";
  if (eta.state === "not_enough_data") return "Not enough data yet (under 7 days)";
  if (eta.state === "not_reachable") return "Not reachable at the current rate";
  return `About ${eta.days} day${eta.days === 1 ? "" : "s"} (around ${formatDay(addDays(today, eta.days))})`;
}

export default function NextGoal({ goals, progress, today, onOpen }) {
  const next = progress.find((p) => !p.done);
  if (!next) return null;
  const goal = goals.find((g) => g.id === next.id);
  return (
    <button type="button" onClick={onOpen} className={`${card} w-full space-y-2 text-left`}>
      <p className="text-sm text-slate-400">Next goal</p>
      <p className="flex justify-between gap-3">
        <span className="truncate font-semibold">{goal.name}</span>
        <span className="num shrink-0">{formatPKR(next.amount)}</span>
      </p>
      <ProgressBar value={next.saved} max={next.amount} label={`${goal.name} progress`} />
      <p className="text-sm">
        <span className="num">{formatPKR(next.left)}</span> left · {etaText(next.eta, today)}
      </p>
    </button>
  );
}
