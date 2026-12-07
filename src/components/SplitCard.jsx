// Where income goes: Medicine, Food, Outing Fund, then Savings (the amount to put aside).
// Used for the live preview while typing and for today's total.
import { formatPKR } from "../core/money.js";
import { IconTile } from "./icons.jsx";
import { card } from "./ui.js";

const ROWS = [
  ["medicine", "Medicine"],
  ["food", "Food"],
  ["outing", "Outing Fund"],
  ["savings", "Savings (put this aside)"],
];

export default function SplitCard({ title, split, showShort = false, children }) {
  return (
    <div className={`${card} space-y-2`}>
      <p className="text-sm font-semibold text-muted">{title}</p>
      {ROWS.map(([key, name]) => (
        <div key={key} className="flex items-center gap-3">
          <IconTile name={key} small />
          <span className="flex-1">{name}</span>
          <span className="num font-bold">{formatPKR(split[key])}</span>
        </div>
      ))}
      {showShort && split.medShort > 0 && (
        <p className="text-sm text-danger">Medicine would still be short by {formatPKR(split.medShort)} today.</p>
      )}
      {showShort && split.foodShort > 0 && (
        <p className="text-sm text-danger">Food would still be short by {formatPKR(split.foodShort)} today.</p>
      )}
      {children}
    </div>
  );
}
