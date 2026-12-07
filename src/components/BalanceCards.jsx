// The four bucket balances in large numbers. Negative amounts are red.
import { formatPKR } from "../core/money.js";
import { card } from "./ui.js";

const BUCKETS = [
  ["medicine", "Medicine"],
  ["food", "Food"],
  ["outing", "Outing Fund"],
  ["savings", "Savings"],
];

export default function BalanceCards({ balances }) {
  return (
    <div className="grid grid-cols-2 gap-3">
      {BUCKETS.map(([key, name]) => (
        <div key={key} className={card}>
          <p className="text-sm text-slate-400">{name}</p>
          <p className={`num text-xl font-bold ${balances[key] < 0 ? "text-red-400" : ""}`}>
            {formatPKR(balances[key])}
          </p>
        </div>
      ))}
    </div>
  );
}
