// The next unfinished goal on Today: progress bar, amount left and ETA.
import { addDays, formatDay } from "../core/dates.js";
import { formatPKR } from "../core/money.js";
import ProgressBar from "./ProgressBar.jsx";
import { IconTile } from "./icons.jsx";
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
    <button type="button" onClick={onOpen} className={`${card} flex w-full gap-3 text-left`}>
      <IconTile name="goals" />
      <span className="min-w-0 flex-1 space-y-2">
        <span className="block text-xs font-semibold text-muted">Next goal</span>
        <span className="flex justify-between gap-3">
          <span className="truncate font-extrabold">{goal.name}</span>
          <span className="num shrink-0 font-semibold">{formatPKR(next.amount)}</span>
        </span>
        <ProgressBar value={next.saved} max={next.amount} label={`${goal.name} progress`} />
        <span className="block text-sm">
          <span className="num">{formatPKR(next.left)}</span> left · {etaText(next.eta, today)}
        </span>
      </span>
    </button>
  );
}
