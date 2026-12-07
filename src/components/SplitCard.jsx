// How one income entry was split, with red shortfall warnings.
import { formatPKR } from "../core/money.js";
import { card } from "./ui.js";

export default function SplitCard({ amount, split }) {
  const rows = [
    ["Medicine", split.medicine],
    ["Food", split.food],
    ["Outing Fund", split.outing],
    ["Savings", split.savings],
  ];
  return (
    <div className={`${card} border border-forest/30`}>
      <p className="mb-2 text-sm text-muted">{formatPKR(amount)} was split like this:</p>
      {rows.map(([name, value]) => (
        <div key={name} className="flex justify-between py-0.5">
          <span>{name}</span>
          <span className="num font-semibold">{formatPKR(value)}</span>
        </div>
      ))}
      {split.medShort > 0 && (
        <p className="mt-2 text-sm text-danger">Medicine is still short by {formatPKR(split.medShort)} today.</p>
      )}
      {split.foodShort > 0 && (
        <p className="mt-1 text-sm text-danger">Food is still short by {formatPKR(split.foodShort)} today.</p>
      )}
    </div>
  );
}
