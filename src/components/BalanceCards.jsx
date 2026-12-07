// The four bucket balances in large numbers, in the order income fills them.
// Negative amounts are red.
import { formatPKR } from "../core/money.js";
import { IconTile } from "./icons.jsx";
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
      {BUCKETS.map(([key, name], i) => (
        <div key={key} className={`${card} space-y-3`}>
          <IconTile name={key} />
          <div>
            <p className="text-sm font-semibold text-muted">
              {i + 1} · {name}
            </p>
            <p className={`num text-xl font-extrabold ${balances[key] < 0 ? "text-danger" : ""}`}>
              {formatPKR(balances[key])}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}
