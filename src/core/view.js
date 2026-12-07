// Everything the screens need, computed in one call from the events and goals.
import { replay } from "./replay.js";
import { goalProgress } from "./goals.js";

export function computeView(events, goals, today) {
  const result = replay(events, today);
  return {
    ...result,
    goals: goalProgress(goals, result.balances.savings, result.averages.savings30),
  };
}
