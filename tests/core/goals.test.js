import { describe, expect, test } from "vitest";
import { goalProgress, goalsToCelebrate, moveGoal } from "../../src/core/goals.js";

const goals = [
  { id: "b", amount: 2000, order: 2 },
  { id: "a", amount: 1000, order: 1 },
];

describe("goalProgress", () => {
  test("fills goals strictly in order (not array order)", () => {
    const [first, second] = goalProgress(goals, 1500, 100);
    expect(first).toMatchObject({ id: "a", position: 1, saved: 1000, left: 0, done: true, eta: { state: "done" } });
    expect(second).toMatchObject({ id: "b", position: 2, saved: 500, left: 1500, done: false });
  });

  test("ETA counts the goals before it: (3,000 − 1,500) / 100 = 15 days", () => {
    expect(goalProgress(goals, 1500, 100)[1].eta).toEqual({ state: "ok", days: 15 });
  });

  test("ETA of a later goal waits for earlier ones: (3,000 − 0) / 100 = 30", () => {
    expect(goalProgress(goals, 0, 100)[1].eta).toEqual({ state: "ok", days: 30 });
  });

  test("ETA rounds up", () => {
    expect(goalProgress([{ id: "a", amount: 1000, order: 1 }], 0, 300)[0].eta.days).toBe(4);
  });

  test("not enough data (under 7 days)", () => {
    expect(goalProgress(goals, 0, null)[0].eta).toEqual({ state: "not_enough_data", days: null });
  });

  test("not reachable with a zero or negative saving rate", () => {
    expect(goalProgress(goals, 0, 0)[0].eta.state).toBe("not_reachable");
    expect(goalProgress(goals, 0, -50)[0].eta.state).toBe("not_reachable");
  });

  test("negative savings count as 0", () => {
    expect(goalProgress(goals, -700, 100)[0]).toMatchObject({ saved: 0, left: 1000 });
  });

  test("archived goals are skipped and positions renumber", () => {
    const list = goalProgress([{ ...goals[1], archivedAt: 1 }, goals[0]], 500, 100);
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({ id: "b", position: 1, saved: 500 });
  });
});

describe("moveGoal", () => {
  const list = [
    { id: "a", order: 0 },
    { id: "b", order: 1 },
    { id: "c", order: 2 },
    { id: "old", order: 5, archivedAt: 1 },
  ];
  const orderOf = (changed) => Object.fromEntries(changed.map((g) => [g.id, g.order]));

  test("moving up swaps with the goal before it", () => {
    expect(orderOf(moveGoal(list, "c", -1))).toEqual({ b: 2, c: 1 });
  });

  test("moving down swaps with the goal after it", () => {
    expect(orderOf(moveGoal(list, "a", 1))).toEqual({ a: 1, b: 0 });
  });

  test("the first cannot move up and the last cannot move down", () => {
    expect(moveGoal(list, "a", -1)).toEqual([]);
    expect(moveGoal(list, "c", 1)).toEqual([]);
  });

  test("archived goals are ignored and gaps in the order are closed", () => {
    const gappy = [
      { id: "a", order: 3 },
      { id: "b", order: 7 },
    ];
    expect(orderOf(moveGoal(gappy, "b", -1))).toEqual({ a: 1, b: 0 });
    expect(moveGoal(list, "old", -1)).toEqual([]);
  });

  test("after moving, goalProgress fills in the new order", () => {
    const two = [
      { id: "a", amount: 1000, order: 0 },
      { id: "b", amount: 1000, order: 1 },
    ];
    const moved = moveGoal(two, "b", -1);
    const next = two.map((g) => moved.find((m) => m.id === g.id) ?? g);
    expect(goalProgress(next, 1000, null).map((p) => [p.id, p.saved])).toEqual([
      ["b", 1000],
      ["a", 0],
    ]);
  });
});

describe("goalsToCelebrate", () => {
  const list = [
    { id: "a", amount: 1000, order: 0 },
    { id: "b", amount: 1000, order: 1, celebratedAt: 5 },
    { id: "c", amount: 1000, order: 2 },
  ];

  test("only reached goals that were not celebrated yet", () => {
    const progress = goalProgress(list, 3000, null);
    expect(goalsToCelebrate(list, progress).map((g) => g.id)).toEqual(["a", "c"]);
  });

  test("a goal not yet reached is not celebrated", () => {
    expect(goalsToCelebrate(list, goalProgress(list, 999, null))).toEqual([]);
  });

  test("a goal celebrated before is never celebrated again", () => {
    expect(goalsToCelebrate(list, goalProgress(list, 2000, null)).map((g) => g.id)).toEqual(["a"]);
  });
});
