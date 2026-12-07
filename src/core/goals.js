// Ordered savings goals (PROPOSAL §3.11).
// Savings fill the goals strictly in order. Negative savings count as 0.
// ETA for a goal = days until savings reach this goal's amount PLUS every goal before it.

export function goalProgress(goals, savings, avgDailySavings) {
  const pool = Math.max(0, savings);
  const active = goals.filter((goal) => !goal.archivedAt).sort((a, b) => a.order - b.order);
  let total = 0; // this goal's amount plus every goal before it

  return active.map((goal, index) => {
    const before = total;
    total += goal.amount;
    const saved = Math.min(goal.amount, Math.max(0, pool - before));
    const left = goal.amount - saved;

    let eta;
    if (left === 0) {
      eta = { state: "done", days: 0 };
    } else if (avgDailySavings === null) {
      eta = { state: "not_enough_data", days: null };
    } else if (avgDailySavings <= 0) {
      eta = { state: "not_reachable", days: null };
    } else {
      eta = { state: "ok", days: Math.ceil((total - pool) / avgDailySavings) };
    }

    return { id: goal.id, position: index + 1, amount: goal.amount, saved, left, done: left === 0, eta };
  });
}

// Moves an active goal one place up (-1) or down (+1). Returns only the goals whose
// `order` changed (orders become 0, 1, 2 … in the new sequence), or [] if it cannot move.
export function moveGoal(goals, id, direction) {
  const active = goals.filter((goal) => !goal.archivedAt).sort((a, b) => a.order - b.order);
  const from = active.findIndex((goal) => goal.id === id);
  const to = from + direction;
  if (from === -1 || to < 0 || to >= active.length) return [];
  [active[from], active[to]] = [active[to], active[from]];
  const changed = [];
  active.forEach((goal, index) => {
    if (goal.order !== index) changed.push({ ...goal, order: index });
  });
  return changed;
}

// Goals that are reached but have not had their celebration yet (shown once each).
export function goalsToCelebrate(goals, progress) {
  const done = new Set(progress.filter((p) => p.done).map((p) => p.id));
  return goals.filter((goal) => done.has(goal.id) && !goal.archivedAt && goal.celebratedAt === undefined);
}
