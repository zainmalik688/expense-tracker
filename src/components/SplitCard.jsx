// Where income goes: Food first, then Medicine, Subscription (new rules), Outing Fund
// and Savings by %.
// Used for the live preview while typing and for today's total.
import { formatPKR } from "../core/money.js";
import { IconTile } from "./icons.jsx";
import { card } from "./ui.js";

const ROWS = [
  ["food", "Food"],
  ["medicine", "Medicine"],
  ["subscription", "Subscription"],
  ["outing", "Outing Fund"],
  ["savings", "Savings"],
];

export default function SplitCard({ title, split, showShort = false, showSubscription = false, children }) {
  return (
    <div className={`${card} space-y-2`}>
      <p className="text-sm font-semibold text-muted">{title}</p>
      {ROWS.filter(([key]) => split[key] !== undefined && (key !== "subscription" || showSubscription)).map(([key, name]) => (
        <div key={key} className="flex items-center gap-3">
          <IconTile name={key} small />
          <span className="flex-1">{name}</span>
          <span className="num font-bold">{formatPKR(split[key])}</span>
        </div>
      ))}
      {showShort && split.foodShort > 0 && (
        <p className="text-sm text-danger">Food would still be short by {formatPKR(split.foodShort)} today.</p>
      )}
      {split.overflow > 0 && (
        <p className="text-sm text-forest">
          {formatPKR(split.overflow)} went to Savings because a bucket is full (goal completed).
        </p>
      )}
      {children}
    </div>
  );
}
