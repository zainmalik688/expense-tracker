// The bucket balances in large numbers. Food is filled first; the rest of each income
// is shared by %. Tap a bucket to open its own page. Negative amounts are red; a bucket
// that reached its goal says so (new rules).
import { formatPKR } from "../core/money.js";
import { Icon, IconTile } from "./icons.jsx";
import { card } from "./ui.js";

const BUCKETS = [
  ["food", "Food"],
  ["medicine", "Medicine"],
  ["subscription", "Subscription"],
  ["outing", "Outing Fund"],
  ["savings", "Savings"],
];

// room: how much each capped bucket can still take (null with the old rules).
export default function BalanceCards({ balances, room, onOpen }) {
  const shown = BUCKETS.filter(([key]) => key !== "subscription" || room || balances.subscription !== 0);
  return (
    <div className="grid grid-cols-2 gap-3">
      {shown.map(([key, name]) => (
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
            {room?.[key] === 0 && <p className="text-xs font-semibold text-forest">Full: goal completed</p>}
          </div>
        </button>
      ))}
    </div>
  );
}
