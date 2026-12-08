import { describe, expect, it } from "vitest";
import { makeDemoData, DEMO_USER_ID } from "@/lib/demo-data";
import { applyDemoMutation } from "@/lib/demo-reducer";
import {
  addDays,
  emptyShip,
  previewShip,
  shipActionSchema,
  shipGraph,
  streak,
  weekOf,
  weeklyBoard,
  type ShipGoal,
  type ShipState,
} from "@/lib/ship";
import { workspaceSchema } from "@/lib/validation";
import type { Mutation, WorkspaceData } from "@/lib/types";

const NOW = "2026-12-09T10:00:00.000Z"; // A Wednesday.

function goal(
  userId: string,
  week: string,
  status: ShipGoal["status"],
  id = `${userId}-${week}-${status}`,
): ShipGoal {
  return {
    id,
    userId,
    projectId: null,
    sprintId: null,
    week,
    text: "A goal worth shipping",
    status,
    proofUrl: null,
    createdAt: `${week}T09:00:00.000Z`,
    doneAt: null,
  };
}

describe("ship week dates", () => {
  it("starts weeks on Monday in UTC", () => {
    expect(weekOf("2026-12-09T10:00:00Z")).toBe("2026-12-07");
    expect(weekOf("2026-12-07T00:00:00Z")).toBe("2026-12-07");
    expect(weekOf("2026-12-13T23:59:59Z")).toBe("2026-12-07");
    expect(weekOf("2027-01-01T12:00:00Z")).toBe("2026-12-28");
    expect(addDays("2026-12-28", 7)).toBe("2027-01-04");
  });
});

describe("streaks", () => {
  const now = new Date(NOW);
  const week = weekOf(now);
  const state = (goals: ShipGoal[]): ShipState => ({ ...emptyShip, goals });

  it("counts consecutive shipped weeks and keeps the current week open", () => {
    const goals = [
      goal("a", addDays(week, -7), "shipped"),
      goal("a", addDays(week, -14), "shipped"),
      goal("a", addDays(week, -28), "shipped"),
    ];
    // Nothing shipped yet this week: the streak still stands at two.
    expect(streak(state(goals), "a", now)).toBe(2);
    // Shipping this week extends it.
    expect(
      streak(state([...goals, goal("a", week, "shipped")]), "a", now),
    ).toBe(3);
  });

  it("ignores missed and planned goals", () => {
    expect(
      streak(
        state([
          goal("a", addDays(week, -7), "missed"),
          goal("a", week, "planned"),
        ]),
        "a",
        now,
      ),
    ).toBe(0);
  });

  it("charts twelve weeks oldest first and ranks the weekly board", () => {
    const s = state([
      goal("a", week, "shipped", "1"),
      goal("a", week, "shipped", "2"),
      goal("b", week, "shipped", "3"),
      goal("b", addDays(week, -7), "shipped", "4"),
      goal("c", week, "planned", "5"),
    ]);
    const graph = shipGraph(s, "a", 12, now);
    expect(graph).toHaveLength(12);
    expect(graph[11]).toEqual({ week, shipped: 2, total: 2 });
    expect(graph[0].week).toBe(addDays(week, -77));
    expect(weeklyBoard(s, now)).toEqual([
      { userId: "a", shipped: 2, streak: 1 },
      { userId: "b", shipped: 1, streak: 2 },
    ]);
  });
});

describe("ship actions in the preview", () => {
  const start = (): WorkspaceData => ({
    ...makeDemoData(Date.parse(NOW)),
    shipping: { ...emptyShip },
  });
  const run = (
    data: WorkspaceData,
    actor: string,
    change: Extract<Mutation, { action: "ship" }>["change"],
    id: string,
  ) => applyDemoMutation(data, actor, { action: "ship", change }, id, NOW);

  it("commits, ships with proof, collects cheers and gives them back when un-shipped", () => {
    let data = start();
    data = run(
      data,
      DEMO_USER_ID,
      { type: "addGoal", text: "Ship invites", projectId: "buildboard" },
      "g1",
    );
    expect(previewShip(data).goals[0]).toMatchObject({
      id: "g1",
      week: "2026-12-07",
      status: "planned",
      projectId: "buildboard",
    });
    // Nobody can cheer a goal that hasn't shipped, or their own.
    expect(() =>
      run(data, "maya", { type: "cheer", goalId: "g1" }, "x"),
    ).toThrow();
    data = run(
      data,
      DEMO_USER_ID,
      {
        type: "setGoal",
        goalId: "g1",
        status: "shipped",
        proofUrl: "https://example.com/invites",
      },
      "x",
    );
    expect(() =>
      run(data, DEMO_USER_ID, { type: "cheer", goalId: "g1" }, "x"),
    ).toThrow();
    expect(() =>
      run(
        data,
        "maya",
        { type: "setGoal", goalId: "g1", status: "missed" },
        "x",
      ),
    ).toThrow();
    data = run(data, "maya", { type: "cheer", goalId: "g1" }, "x");
    data = run(data, "arjun", { type: "cheer", goalId: "g1" }, "x");
    expect(previewShip(data).cheers).toHaveLength(2);
    data = run(data, "maya", { type: "cheer", goalId: "g1" }, "x");
    expect(previewShip(data).cheers).toHaveLength(1);
    data = run(
      data,
      DEMO_USER_ID,
      { type: "setGoal", goalId: "g1", status: "planned" },
      "x",
    );
    expect(previewShip(data).goals[0]).toMatchObject({
      status: "planned",
      proofUrl: null,
      doneAt: null,
    });
    expect(previewShip(data).cheers).toHaveLength(0);
    // The result is still a valid stored preview.
    expect(workspaceSchema.safeParse(data).success).toBe(true);
  });

  it("caps a week at five goals and rejects other people's projects", () => {
    let data = start();
    for (let i = 0; i < 5; i++)
      data = run(
        data,
        DEMO_USER_ID,
        { type: "addGoal", text: `Goal number ${i}` },
        `g${i}`,
      );
    expect(() =>
      run(data, DEMO_USER_ID, { type: "addGoal", text: "One more" }, "g6"),
    ).toThrow(/5 goals/);
    expect(() =>
      run(
        start(),
        DEMO_USER_ID,
        { type: "addGoal", text: "Borrowed", projectId: "folio" },
        "g7",
      ),
    ).toThrow(/your own projects/);
  });

  it("runs a trial sprint from invite to shared goals to wrap-up", () => {
    let data = start();
    const invite = {
      type: "inviteSprint" as const,
      partnerId: "maya",
      title: "Folio for teams",
      pitch: "Two weeks to see if we build well together.",
    };
    data = run(data, DEMO_USER_ID, invite, "s1");
    expect(() => run(data, DEMO_USER_ID, invite, "s2")).toThrow(/already/);
    expect(() =>
      run(data, DEMO_USER_ID, { ...invite, partnerId: DEMO_USER_ID }, "s3"),
    ).toThrow();
    // Goals can't join a sprint that hasn't started, and only the partner answers.
    expect(() =>
      run(
        data,
        DEMO_USER_ID,
        { type: "addGoal", text: "Early goal", sprintId: "s1" },
        "g1",
      ),
    ).toThrow(/sprint/);
    expect(() =>
      run(
        data,
        DEMO_USER_ID,
        { type: "answerSprint", sprintId: "s1", accept: true },
        "x",
      ),
    ).toThrow();
    data = run(
      data,
      "maya",
      { type: "answerSprint", sprintId: "s1", accept: true },
      "x",
    );
    const sprint = previewShip(data).sprints[0];
    expect(sprint).toMatchObject({
      status: "active",
      startsOn: "2026-12-09",
      endsOn: "2026-12-22",
    });
    // Accepting reuses the pair's existing conversation.
    const thread = data.conversations.find(
      (c) => c.memberIds.includes("maya") && c.memberIds.includes(DEMO_USER_ID),
    );
    expect(sprint.conversationId).toBe(thread?.id);
    data = run(
      data,
      "maya",
      { type: "addGoal", text: "Team workspaces", sprintId: "s1" },
      "g2",
    );
    expect(previewShip(data).goals[0].sprintId).toBe("s1");
    expect(() =>
      run(data, "arjun", { type: "completeSprint", sprintId: "s1" }, "x"),
    ).toThrow();
    data = run(
      data,
      DEMO_USER_ID,
      { type: "completeSprint", sprintId: "s1" },
      "x",
    );
    expect(previewShip(data).sprints[0].status).toBe("completed");
    expect(workspaceSchema.safeParse(data).success).toBe(true);
  });

  it("validates goal text and only accepts web links as proof", () => {
    expect(
      shipActionSchema.safeParse({ type: "addGoal", text: "x" }).success,
    ).toBe(false);
    expect(
      shipActionSchema.safeParse({
        type: "setGoal",
        goalId: "g1",
        status: "shipped",
        proofUrl: "javascript:alert(1)",
      }).success,
    ).toBe(false);
  });

  it("seeds a believable preview with a pending invite for you", () => {
    const seeded = previewShip(makeDemoData());
    expect(seeded.goals.length).toBeGreaterThan(10);
    expect(
      seeded.sprints.some(
        (s) => s.partnerId === DEMO_USER_ID && s.status === "invited",
      ),
    ).toBe(true);
    expect(streak(seeded, "maya")).toBeGreaterThanOrEqual(9);
  });
});

describe("ship notifications", () => {
  it("tells the partner about an invite, the owner about a start, and groups cheers per goal", async () => {
    const { getNotifications } = await import("@/lib/notifications");
    let data: WorkspaceData = {
      ...makeDemoData(Date.parse(NOW)),
      shipping: { ...emptyShip },
    };
    const run = (
      actor: string,
      change: Extract<Mutation, { action: "ship" }>["change"],
      id: string,
    ) => {
      data = applyDemoMutation(
        data,
        actor,
        { action: "ship", change },
        id,
        NOW,
      );
    };
    run(
      DEMO_USER_ID,
      {
        type: "inviteSprint",
        partnerId: "maya",
        title: "Folio for teams",
        pitch: "Two weeks to see if we click.",
      },
      "s1",
    );
    expect(
      getNotifications(data, "maya").some(
        (n) => n.kind === "sprint" && n.href === "/together",
      ),
    ).toBe(true);
    expect(
      getNotifications(data, DEMO_USER_ID).some((n) => n.kind === "sprint"),
    ).toBe(false);
    run("maya", { type: "answerSprint", sprintId: "s1", accept: true }, "x");
    expect(
      getNotifications(data, DEMO_USER_ID).find((n) => n.kind === "sprint")
        ?.title,
    ).toMatch(/started/);
    run(DEMO_USER_ID, { type: "addGoal", text: "Ship invites" }, "g1");
    run(
      DEMO_USER_ID,
      { type: "setGoal", goalId: "g1", status: "shipped" },
      "x",
    );
    run("maya", { type: "cheer", goalId: "g1" }, "x");
    run("arjun", { type: "cheer", goalId: "g1" }, "x");
    const cheers = getNotifications(data, DEMO_USER_ID).filter(
      (n) => n.kind === "cheer",
    );
    expect(cheers).toHaveLength(1);
    expect(cheers[0].title).toMatch(/and 1 more cheered your ship/);
  });
});
