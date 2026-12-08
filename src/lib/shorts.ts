import type { Profile, Project, WorkspaceData } from "./types";
import { SPRINT_DAYS, previewShip, shipGraph, streak } from "./ship";
import { previewSwap, sharpEyes } from "./swap";
import type { Tint } from "./tints";

/*
 * Build shorts: the five most interesting things that happened this week,
 * each told as a tiny animated story. Everything is derived from real
 * workspace data; a kind with nothing to show is simply left out.
 */

type Base = {
  id: string;
  who: Profile;
  at: string | null;
  hue: Tint;
  title: string;
  href: string;
  cta: string;
};
export type Short =
  | (Base & { kind: "ship"; goal: string; proof: string | null })
  | (Base & { kind: "launch"; project: Project | null; upvotes: number })
  | (Base & { kind: "streak"; weeks: number; graph: number[] })
  | (Base & { kind: "review"; helpful: number; given: number })
  | (Base & { kind: "sprint"; partner: Profile; day: number; total: number })
  | (Base & { kind: "looking"; skills: string[] });

export const shortLabel: Record<Short["kind"], string> = {
  ship: "shipped",
  launch: "launch",
  streak: "streak",
  review: "sharp eye",
  sprint: "sprint",
  looking: "cofounder call",
};

const firstLine = (text: string) =>
  text.split(/(?<=[.!?])\s|\n/)[0].slice(0, 90);

export function buildShorts(
  data: WorkspaceData,
  meId: string,
  now = new Date(),
  limit = 5,
): Short[] {
  const blocked = new Set(data.safety?.blocked.map((b) => b.id) ?? []);
  const person = (id: string) =>
    blocked.has(id) ? undefined : data.profiles.find((p) => p.id === id);
  const ship = previewShip(data);
  const swap = previewSwap(data);
  const shorts: Short[] = [];
  const used = new Set<string>();
  const add = (short: Short | undefined) => {
    if (short && !used.has(short.id)) {
      used.add(short.id);
      shorts.push(short);
    }
  };

  // Newest launch.
  const launch = [...data.posts]
    .filter((p) => p.kind === "launch" && person(p.authorId))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
  if (launch) {
    const project =
      data.projects.find((p) => p.id === launch.projectId) ?? null;
    add({
      kind: "launch",
      id: `launch-${launch.id}`,
      who: person(launch.authorId)!,
      at: launch.createdAt,
      hue: "rose",
      title: project ? `${project.name} is live` : firstLine(launch.content),
      project,
      upvotes: project?.upvotes ?? launch.likes,
      href: project
        ? `/projects/${encodeURIComponent(project.id)}`
        : `/posts/${encodeURIComponent(launch.id)}`,
      cta: project ? "Open project" : "Read the launch",
    });
  }

  // Newest ships from other builders, one per person.
  const shipped = ship.goals
    .filter(
      (g) =>
        g.status === "shipped" &&
        g.doneAt &&
        g.userId !== meId &&
        person(g.userId),
    )
    .sort((a, b) => b.doneAt!.localeCompare(a.doneAt!));
  const shippers = new Set<string>();
  for (const goal of shipped) {
    if (shippers.has(goal.userId)) continue;
    shippers.add(goal.userId);
    if (shippers.size > 1) break;
    add({
      kind: "ship",
      id: `ship-${goal.id}`,
      who: person(goal.userId)!,
      at: goal.doneAt,
      hue: "mint",
      title: goal.text,
      goal: goal.text,
      proof: goal.proofUrl,
      href: "/ship",
      cta: "Ship your own",
    });
  }

  // Longest current streak.
  const streaker = data.profiles
    .filter((p) => p.id !== meId && person(p.id))
    .map((p) => ({ p, weeks: streak(ship, p.id, now) }))
    .sort((a, b) => b.weeks - a.weeks)[0];
  if (streaker && streaker.weeks >= 2)
    add({
      kind: "streak",
      id: `streak-${streaker.p.id}`,
      who: streaker.p,
      at: null,
      hue: "gold",
      title: `${streaker.weeks} weeks in a row`,
      weeks: streaker.weeks,
      graph: shipGraph(ship, streaker.p.id, 12, now).map((w) => w.shipped),
      href: `/builders/${encodeURIComponent(streaker.p.username)}`,
      cta: "See their build log",
    });

  // A running trial sprint.
  const sprint = ship.sprints.find(
    (s) =>
      s.status === "active" &&
      person(s.ownerId) &&
      person(s.partnerId) &&
      s.startsOn,
  );
  if (sprint) {
    const day = Math.min(
      SPRINT_DAYS,
      Math.max(
        1,
        Math.floor(
          (now.getTime() - Date.parse(`${sprint.startsOn}T00:00:00Z`)) /
            86_400_000,
        ) + 1,
      ),
    );
    add({
      kind: "sprint",
      id: `sprint-${sprint.id}`,
      who: person(sprint.ownerId)!,
      partner: person(sprint.partnerId)!,
      at: null,
      hue: "iris",
      title: sprint.title,
      day,
      total: SPRINT_DAYS,
      href: "/together",
      cta: "Start a sprint",
    });
  }

  // The reviewer makers keep rating helpful. Counts only: reviews are private.
  const eye = sharpEyes(swap).find((r) => person(r.userId));
  if (eye)
    add({
      kind: "review",
      id: `review-${eye.userId}`,
      who: person(eye.userId)!,
      at: null,
      hue: "azure",
      title: `${eye.helpful} reviews rated helpful`,
      helpful: eye.helpful,
      given: eye.given,
      href: "/swap",
      cta: "Swap feedback",
    });

  // Fill up with cofounder calls.
  for (const post of [...data.posts]
    .filter((p) => p.kind === "looking" && person(p.authorId))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))) {
    if (shorts.length >= limit) break;
    const who = person(post.authorId)!;
    add({
      kind: "looking",
      id: `looking-${post.id}`,
      who,
      at: post.createdAt,
      hue: "clay",
      title: firstLine(post.content),
      skills: who.lookingFor.slice(0, 3),
      href: `/posts/${encodeURIComponent(post.id)}`,
      cta: "Read the call",
    });
  }

  // Order: the strongest stories first, interleaving kinds.
  const order: Short["kind"][] = [
    "launch",
    "ship",
    "streak",
    "sprint",
    "review",
    "looking",
  ];
  return shorts
    .map((s, i) => ({ s, i }))
    .sort(
      (a, b) => order.indexOf(a.s.kind) - order.indexOf(b.s.kind) || a.i - b.i,
    )
    .map(({ s }) => s)
    .slice(0, limit);
}
