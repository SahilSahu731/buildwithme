import { z } from "zod";
import type { WorkspaceData } from "./types";
import { DEMO_USER_ID } from "./demo-data";

/*
 * Ship week and trial sprints: BuildWithMe's proof-of-work loop.
 *
 * Every week a builder commits to a few goals, then marks each one shipped
 * (ideally with a link as proof) or missed. Consecutive weeks with at least one
 * shipped goal make a streak. Two builders can run a two-week trial sprint with
 * shared goals before deciding to build something bigger together.
 */

const id = z.string().min(1).max(100);
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const goalText = z.string().trim().min(3).max(140);
const proofUrl = z.union([
  z.literal(""),
  z
    .url()
    .max(2048)
    .refine((u) => /^https?:\/\//i.test(u), "Use an http or https link."),
]);

export const GOALS_PER_WEEK = 5;
export const SPRINT_DAYS = 14;
export const ACTIVE_SPRINT_LIMIT = 3;

export const shipActionSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("addGoal"),
    text: goalText,
    projectId: id.optional(),
    sprintId: id.optional(),
  }),
  z.object({
    type: z.literal("setGoal"),
    goalId: id,
    status: z.enum(["planned", "shipped", "missed"]),
    proofUrl: proofUrl.optional(),
  }),
  z.object({ type: z.literal("deleteGoal"), goalId: id }),
  z.object({ type: z.literal("cheer"), goalId: id }),
  z.object({
    type: z.literal("inviteSprint"),
    partnerId: id,
    title: z.string().trim().min(3).max(80),
    pitch: z.string().trim().min(10).max(600),
  }),
  z.object({
    type: z.literal("answerSprint"),
    sprintId: id,
    accept: z.boolean(),
  }),
  z.object({ type: z.literal("completeSprint"), sprintId: id }),
]);
export type ShipAction = z.infer<typeof shipActionSchema>;

const goalSchema = z.object({
  id,
  userId: id,
  projectId: id.nullable(),
  sprintId: id.nullable(),
  week: day,
  text: goalText,
  status: z.enum(["planned", "shipped", "missed"]),
  proofUrl: z.string().max(2048).nullable(),
  createdAt: z.iso.datetime({ offset: true }),
  doneAt: z.iso.datetime({ offset: true }).nullable(),
});
const sprintSchema = z.object({
  id,
  ownerId: id,
  partnerId: id,
  title: z.string().trim().min(3).max(80),
  pitch: z.string().trim().min(10).max(600),
  status: z.enum(["invited", "active", "declined", "completed"]),
  startsOn: day.nullable(),
  endsOn: day.nullable(),
  conversationId: id.nullable(),
  createdAt: z.iso.datetime({ offset: true }),
});
export const shipStateSchema = z.object({
  goals: z.array(goalSchema).max(2000),
  cheers: z.array(z.object({ goalId: id, userId: id })).max(5000),
  sprints: z.array(sprintSchema).max(500),
});
export type ShipState = z.infer<typeof shipStateSchema>;
export type ShipGoal = ShipState["goals"][number];
export type Sprint = ShipState["sprints"][number];

export const emptyShip: ShipState = { goals: [], cheers: [], sprints: [] };

const DAY = 86_400_000;
const isoDay = (time: number) => new Date(time).toISOString().slice(0, 10);

/** The Monday (UTC) that starts the week containing `date`, as YYYY-MM-DD. */
export function weekOf(date: Date | string = new Date()) {
  const d = new Date(date);
  const start = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  const weekday = (new Date(start).getUTCDay() + 6) % 7; // Monday = 0
  return isoDay(start - weekday * DAY);
}
export function addDays(dayKey: string, days: number) {
  return isoDay(Date.parse(`${dayKey}T00:00:00Z`) + days * DAY);
}
/** How far through the current week we are, from 0 to 1. */
export function weekProgress(now = new Date()) {
  const start = Date.parse(`${weekOf(now)}T00:00:00Z`);
  return Math.min(1, Math.max(0, (now.getTime() - start) / (7 * DAY)));
}
export function daysLeft(endsOn: string, now = new Date()) {
  return Math.max(
    0,
    Math.ceil((Date.parse(`${endsOn}T23:59:59Z`) - now.getTime()) / DAY),
  );
}

export function previewShip(data: WorkspaceData): ShipState {
  return data.shipping ?? seedShip(data);
}

/** Weeks in a row, up to now, in which the builder shipped at least one goal. */
export function streak(state: ShipState, userId: string, now = new Date()) {
  const shipped = new Set(
    state.goals
      .filter((g) => g.userId === userId && g.status === "shipped")
      .map((g) => g.week),
  );
  let week = weekOf(now);
  // The current week still counts as in progress, so it can't break a streak.
  if (!shipped.has(week)) week = addDays(week, -7);
  let count = 0;
  while (shipped.has(week)) {
    count++;
    week = addDays(week, -7);
  }
  return count;
}

/** Shipped goals per week for the last `weeks` weeks, oldest first. */
export function shipGraph(
  state: ShipState,
  userId: string,
  weeks = 12,
  now = new Date(),
) {
  const current = weekOf(now);
  return Array.from({ length: weeks }, (_, i) => {
    const week = addDays(current, -7 * (weeks - 1 - i));
    const goals = state.goals.filter(
      (g) => g.userId === userId && g.week === week,
    );
    return {
      week,
      shipped: goals.filter((g) => g.status === "shipped").length,
      total: goals.length,
    };
  });
}

export function shipStats(state: ShipState, userId: string, now = new Date()) {
  const week = weekOf(now);
  const mine = state.goals.filter((g) => g.userId === userId);
  const thisWeek = mine.filter((g) => g.week === week);
  return {
    streak: streak(state, userId, now),
    shippedTotal: mine.filter((g) => g.status === "shipped").length,
    thisWeekShipped: thisWeek.filter((g) => g.status === "shipped").length,
    thisWeekTotal: thisWeek.length,
  };
}

/** Builders ranked by what they shipped this week, then by streak. */
export function weeklyBoard(state: ShipState, now = new Date()) {
  const week = weekOf(now);
  const people = new Map<string, number>();
  for (const goal of state.goals)
    if (goal.week === week && goal.status === "shipped")
      people.set(goal.userId, (people.get(goal.userId) ?? 0) + 1);
  return [...people.entries()]
    .map(([userId, shipped]) => ({
      userId,
      shipped,
      streak: streak(state, userId, now),
    }))
    .sort((a, b) => b.shipped - a.shipped || b.streak - a.streak);
}

export function cheersFor(state: ShipState, goalId: string) {
  return state.cheers.filter((c) => c.goalId === goalId);
}

export function sprintMembers(sprint: Sprint) {
  return [sprint.ownerId, sprint.partnerId];
}

function blockedBetween(data: WorkspaceData, a: string, b: string) {
  const blocked = data.safety?.blocked ?? [];
  return a !== b && blocked.some((x) => x.id === a || x.id === b);
}

/** Apply a ship action to preview data. Mirrors the database rules. */
export function applyShipAction(
  data: WorkspaceData,
  actor: string,
  change: ShipAction,
  newId: string,
  now: string,
): WorkspaceData {
  const state = previewShip(data);
  const at = new Date(now);
  const week = weekOf(at);
  const save = (next: ShipState): WorkspaceData => ({
    ...data,
    shipping: next,
  });
  const goal = (goalId: string) => state.goals.find((g) => g.id === goalId);
  switch (change.type) {
    case "addGoal": {
      const count = state.goals.filter(
        (g) => g.userId === actor && g.week === week,
      ).length;
      if (count >= GOALS_PER_WEEK)
        throw new Error(
          `You can commit to ${GOALS_PER_WEEK} goals a week. Ship one first.`,
        );
      if (
        change.projectId &&
        !data.projects.some(
          (p) =>
            p.id === change.projectId &&
            (p.ownerId === actor ||
              data.teamProjectIds?.includes(p.id) ||
              data.recruiting?.members.some(
                (m) => m.projectId === p.id && m.userId === actor,
              )),
        )
      )
        throw new Error("Pick one of your own projects.");
      if (change.sprintId) {
        const sprint = state.sprints.find((s) => s.id === change.sprintId);
        if (
          !sprint ||
          sprint.status !== "active" ||
          !sprintMembers(sprint).includes(actor)
        )
          throw new Error("That sprint isn't active.");
      }
      return save({
        ...state,
        goals: [
          ...state.goals,
          {
            id: newId,
            userId: actor,
            projectId: change.projectId ?? null,
            sprintId: change.sprintId ?? null,
            week,
            text: change.text.trim(),
            status: "planned",
            proofUrl: null,
            createdAt: now,
            doneAt: null,
          },
        ],
      });
    }
    case "setGoal": {
      const target = goal(change.goalId);
      if (!target || target.userId !== actor)
        throw new Error("Only you can update your goals.");
      return save({
        ...state,
        goals: state.goals.map((g) =>
          g.id === target.id
            ? {
                ...g,
                status: change.status,
                proofUrl:
                  change.status === "shipped"
                    ? change.proofUrl || g.proofUrl || null
                    : null,
                doneAt: change.status === "planned" ? null : now,
              }
            : g,
        ),
        // Un-shipping a goal takes back the cheers it collected.
        cheers:
          change.status === "shipped"
            ? state.cheers
            : state.cheers.filter((c) => c.goalId !== target.id),
      });
    }
    case "deleteGoal": {
      const target = goal(change.goalId);
      if (!target || target.userId !== actor)
        throw new Error("Only you can remove your goals.");
      return save({
        ...state,
        goals: state.goals.filter((g) => g.id !== target.id),
        cheers: state.cheers.filter((c) => c.goalId !== target.id),
      });
    }
    case "cheer": {
      const target = goal(change.goalId);
      if (!target || target.status !== "shipped" || target.userId === actor)
        throw new Error("You can cheer other builders' shipped goals.");
      const has = state.cheers.some(
        (c) => c.goalId === target.id && c.userId === actor,
      );
      return save({
        ...state,
        cheers: has
          ? state.cheers.filter(
              (c) => !(c.goalId === target.id && c.userId === actor),
            )
          : [...state.cheers, { goalId: target.id, userId: actor }],
      });
    }
    case "inviteSprint": {
      if (change.partnerId === actor)
        throw new Error("Invite another builder to sprint with you.");
      if (!data.profiles.some((p) => p.id === change.partnerId))
        throw new Error("That builder isn't available.");
      if (blockedBetween(data, actor, change.partnerId))
        throw new Error("That builder isn't available.");
      const open = state.sprints.filter(
        (s) =>
          sprintMembers(s).includes(actor) &&
          (s.status === "active" || s.status === "invited"),
      );
      if (open.some((s) => sprintMembers(s).includes(change.partnerId)))
        throw new Error("You already have a sprint going with this builder.");
      if (open.length >= ACTIVE_SPRINT_LIMIT)
        throw new Error(
          `You can run ${ACTIVE_SPRINT_LIMIT} sprints at once. Wrap one up first.`,
        );
      return save({
        ...state,
        sprints: [
          {
            id: newId,
            ownerId: actor,
            partnerId: change.partnerId,
            title: change.title.trim(),
            pitch: change.pitch.trim(),
            status: "invited",
            startsOn: null,
            endsOn: null,
            conversationId: null,
            createdAt: now,
          },
          ...state.sprints,
        ],
      });
    }
    case "answerSprint": {
      const sprint = state.sprints.find((s) => s.id === change.sprintId);
      if (!sprint || sprint.partnerId !== actor || sprint.status !== "invited")
        throw new Error("This invitation is no longer open.");
      if (!change.accept)
        return save({
          ...state,
          sprints: state.sprints.map((s) =>
            s.id === sprint.id ? { ...s, status: "declined" } : s,
          ),
        });
      // Accepting opens (or reuses) the pair's conversation.
      const existing = data.conversations.find(
        (c) =>
          c.memberIds.includes(sprint.ownerId) &&
          c.memberIds.includes(sprint.partnerId),
      );
      const conversationId = existing?.id ?? `sprint-${sprint.id}`;
      const startsOn = now.slice(0, 10);
      return {
        ...save({
          ...state,
          sprints: state.sprints.map((s) =>
            s.id === sprint.id
              ? {
                  ...s,
                  status: "active",
                  startsOn,
                  endsOn: addDays(startsOn, SPRINT_DAYS - 1),
                  conversationId,
                }
              : s,
          ),
        }),
        conversations: existing
          ? data.conversations
          : [
              {
                id: conversationId,
                memberIds: [sprint.ownerId, sprint.partnerId],
                messages: [],
              },
              ...data.conversations,
            ],
      };
    }
    case "completeSprint": {
      const sprint = state.sprints.find((s) => s.id === change.sprintId);
      if (
        !sprint ||
        sprint.status !== "active" ||
        !sprintMembers(sprint).includes(actor)
      )
        throw new Error("This sprint isn't running.");
      return save({
        ...state,
        sprints: state.sprints.map((s) =>
          s.id === sprint.id
            ? { ...s, status: "completed", endsOn: now.slice(0, 10) }
            : s,
        ),
      });
    }
  }
}

/** A believable few weeks of shipping for the local preview. */
function seedShip(data: WorkspaceData): ShipState {
  const has = (id: string) => data.profiles.some((p) => p.id === id);
  const me = has(DEMO_USER_ID) ? DEMO_USER_ID : undefined;
  const now = new Date();
  const week = weekOf(now);
  const goals: ShipGoal[] = [];
  // Seeded times never land in the future, even early in the week.
  let seq = 0;
  const at = (w: string, offset = 2) => {
    const planned = Date.parse(`${addDays(w, offset)}T15:00:00.000Z`);
    const latest = Math.floor(now.getTime() / 3_600_000) * 3_600_000;
    return new Date(
      Math.min(planned, latest - (++seq % 9) * 2_700_000 - 1_800_000),
    ).toISOString();
  };
  const add = (
    userId: string,
    weeksAgo: number,
    text: string,
    status: ShipGoal["status"],
    extra: Partial<ShipGoal> = {},
  ) => {
    if (!has(userId)) return;
    const w = addDays(week, -7 * weeksAgo);
    goals.push({
      id: `goal-${userId}-${weeksAgo}-${goals.length}`,
      userId,
      projectId: null,
      sprintId: null,
      week: w,
      text,
      status,
      proofUrl: null,
      createdAt: at(w, 0),
      doneAt: status === "planned" ? null : at(w),
      ...extra,
    });
  };
  // Maya: a long streak, launched Folio.
  for (let w = 9; w >= 1; w--)
    add("maya", w, `Folio: polish week ${10 - w}`, "shipped", {
      projectId: has("maya") ? "folio" : null,
    });
  add("maya", 0, "Ship custom domains for Folio portfolios", "shipped", {
    projectId: "folio",
    proofUrl: "https://example.com/folio/domains",
  });
  add("maya", 0, "Write the launch retro", "planned");
  // Arjun: ships daily logs.
  for (let w = 5; w >= 1; w--)
    add("arjun", w, `Shiplog: weekly release ${6 - w}`, "shipped", {
      projectId: "shiplog",
    });
  add("arjun", 0, "Streak reminders over email", "shipped", {
    projectId: "shiplog",
    proofUrl: "https://example.com/shiplog/changelog",
  });
  add("arjun", 0, "Public changelog page", "shipped", { projectId: "shiplog" });
  // Sophie and Leo: newer to the habit.
  add("sophie", 2, "Interview five community organisers", "shipped");
  add("sophie", 1, "Gather: invite-only beta", "shipped", {
    projectId: "gather",
  });
  add("sophie", 0, "Event RSVPs in Gather", "planned", { projectId: "gather" });
  add("leo", 1, "Context: import from Notion", "missed", {
    projectId: "context",
  });
  add("leo", 0, "Context: semantic search over notes", "shipped", {
    projectId: "context",
    proofUrl: "https://example.com/context/search",
  });
  add("nina", 0, "tiny/ui: date picker component", "shipped", {
    projectId: "tinyui",
  });
  // You: a two-week streak and a fresh week to plan.
  if (me) {
    add(me, 2, "Sketch the Buildboard progress view", "shipped", {
      projectId: "buildboard",
    });
    add(me, 1, "Buildboard: team invites", "shipped", {
      projectId: "buildboard",
    });
    add(me, 1, "Landing page copy", "missed");
    add(me, 0, "Buildboard: weekly digest email", "planned", {
      projectId: "buildboard",
    });
  }
  const cheers = goals
    .filter((g) => g.status === "shipped" && g.week === week)
    .flatMap((g, i) =>
      ["maya", "arjun", "sophie", "leo", "nina"]
        .filter((p) => p !== g.userId && has(p))
        .slice(0, 1 + (i % 3))
        .map((userId) => ({ goalId: g.id, userId })),
    );
  const sprints: Sprint[] = [];
  if (has("arjun") && has("nina"))
    sprints.push({
      id: "sprint-arjun-nina",
      ownerId: "arjun",
      partnerId: "nina",
      title: "Shiplog widgets",
      pitch:
        "Two weeks to see if a design-system builder and a backend builder can ship embeddable streak widgets together.",
      status: "active",
      startsOn: addDays(week, -4),
      endsOn: addDays(week, 9),
      conversationId: null,
      createdAt: at(addDays(week, -7), 3),
    });
  if (me && has("sophie"))
    sprints.push({
      id: "sprint-sophie-me",
      ownerId: "sophie",
      partnerId: me,
      title: "Community dashboard for Gather",
      pitch:
        "I'm building Gather for small communities and need someone who loves dashboards. Two weeks, one shared goal: a weekly activity view organisers actually open.",
      status: "invited",
      startsOn: null,
      endsOn: null,
      conversationId: null,
      // Stable within the hour so re-derived previews don't shift.
      createdAt: new Date(
        Math.floor(now.getTime() / 3_600_000) * 3_600_000 - 3 * 3_600_000,
      ).toISOString(),
    });
  if (has("arjun") && has("nina"))
    goals.push(
      {
        id: "goal-sprint-arjun",
        userId: "arjun",
        projectId: null,
        sprintId: "sprint-arjun-nina",
        week,
        text: "Streak widget API",
        status: "shipped",
        proofUrl: null,
        createdAt: at(week, 0),
        doneAt: at(week, 1),
      },
      {
        id: "goal-sprint-nina",
        userId: "nina",
        projectId: null,
        sprintId: "sprint-arjun-nina",
        week,
        text: "Embeddable widget styles",
        status: "planned",
        proofUrl: null,
        createdAt: at(week, 0),
        doneAt: null,
      },
    );
  return { goals, cheers, sprints };
}
