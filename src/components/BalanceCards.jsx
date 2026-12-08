// The four bucket balances in large numbers. Food is filled first; the rest of each
// income is shared by %. Tap a bucket to open its own page. Negative amounts are red.
import { formatPKR } from "../core/money.js";
import { Icon, IconTile } from "./icons.jsx";
import { card } from "./ui.js";

const BUCKETS = [
  ["food", "Food"],
  ["medicine", "Medicine"],
  ["outing", "Outing Fund"],
  ["savings", "Savings"],
];

export default function BalanceCards({ balances, onOpen }) {
  return (
    <div className="grid grid-cols-2 gap-3">
      {BUCKETS.map(([key, name]) => (
        <button key={key} type="button" onClick={() => onOpen(key)} className={`${card} space-y-3 text-left`}>
          <div className="flex items-start justify-between">
            <IconTile name={key} />
            <Icon name="chevron" className="h-4 w-4 text-muted" />
          </div>
          <div>
            <p className="text-sm font-semibold text-muted">{name}</p>
            <p className={`num text-xl font-extrabold ${balances[key] < 0 ? "text-danger" : ""}`}>
              {formatPKR(balances[key])}
            </p>
          </div>
        </button>
      ))}
    </div>
  );
}
