// "Safe to spend today" on food. Under 7 days of history, only today's food money counts.
import { formatPKR } from "../core/money.js";
import { card } from "./ui.js";

export default function SafeToSpend({ value, enoughData }) {
  return (
    <div className={card}>
      <p className="text-sm text-slate-400">Safe to spend on food today</p>
      <p className="num text-3xl font-bold text-emerald-300">{formatPKR(value)}</p>
      {!enoughData && (
        <p className="mt-1 text-xs text-slate-500">
          Not enough history yet (under 7 days), so only today's food money is counted.
        </p>
      )}
    </div>
  );
}
