// "Safe to spend today" on food, on the dark hero card. Under 7 days of history,
// only today's food money counts.
import { formatPKR } from "../core/money.js";
import { heroCard } from "./ui.js";

export default function SafeToSpend({ value, enoughData }) {
  return (
    <div className={heroCard}>
      <p className="text-sm font-semibold text-ink-muted">Safe to spend on food today</p>
      <p className="num mt-1 text-4xl font-extrabold tracking-tight">{formatPKR(value)}</p>
      {!enoughData && (
        <p className="mt-2 text-xs text-ink-muted">
          Not enough history yet (under 7 days), so only today's food money is counted.
        </p>
      )}
    </div>
  );
}
