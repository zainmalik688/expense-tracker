import { describe, expect, test } from "vitest";
import { goalProgress } from "../../src/core/goals.js";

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
