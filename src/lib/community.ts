import { z } from "zod";
import { profileSchema } from "./validation";
import type { Conversation, Post, Profile } from "./types";

const labels = z.array(z.string().trim().min(1).max(60)).min(1).max(10);
export const matchingSchema = z.object({
  offers: labels,
  wants: labels,
  hours: z.number().int().min(1).max(80),
  timezone: z.string().trim().max(80),
  available: z.boolean(),
});
export type MatchingPreferences = z.infer<typeof matchingSchema>;
const id = z.string().min(1).max(100);
export const selectionSchema = z.enum(["shortlist", "pass"]);
export const communityAction = z.discriminatedUnion("action", [
  z.object({ action: z.literal("preferences"), preferences: matchingSchema }),
  z.object({
    action: z.literal("select"),
    id,
    value: selectionSchema.nullable(),
  }),
  z.object({
    action: z.literal("follow"),
    kind: z.enum(["builder", "project"]),
    id,
    value: z.boolean(),
  }),
]);
export type CommunityAction = z.infer<typeof communityAction>;
export const communitySchema = z.object({
  profiles: z
    .array(
      profileSchema.extend({
        id,
        avatar: z.string().max(2048),
        skills: z.array(z.string().max(60)).max(20),
        website: z.string().max(2048),
        github: z.string().max(2048),
      }),
    )
    .default([]),
  preferences: z.record(id, matchingSchema),
  selections: z.record(id, selectionSchema),
  builders: z.array(id),
  projects: z.array(id),
});
export type Community = z.infer<typeof communitySchema>;
export const emptyCommunity: Community = {
  profiles: [],
  preferences: {},
  selections: {},
  builders: [],
  projects: [],
};
export function previewCommunity(profiles: Profile[], meId: string): Community {
  const preferences = Object.fromEntries(
    profiles
      .filter((p) => p.id !== meId && p.skills.length && p.lookingFor.length)
      .map((p) => [
        p.id,
        {
          offers: p.skills,
          wants: p.lookingFor,
          hours: 8,
          timezone: "",
          available: p.availability === "open",
        },
      ]),
  );
  return { ...emptyCommunity, preferences };
}
export function updateCommunity(
  data: Community,
  meId: string,
  change: CommunityAction,
): Community {
  switch (change.action) {
    case "preferences":
      return {
        ...data,
        preferences: { ...data.preferences, [meId]: change.preferences },
      };
    case "select": {
      const selections = { ...data.selections };
      if (change.value) selections[change.id] = change.value;
      else delete selections[change.id];
      return { ...data, selections };
    }
    case "follow": {
      const field = change.kind === "builder" ? "builders" : "projects";
      const values = new Set(data[field]);
      if (change.value) values.add(change.id);
      else values.delete(change.id);
      return { ...data, [field]: [...values] };
    }
  }
}
const skillFamilies = [
  {
    roles: [
      "engineering",
      "developer",
      "technical",
      "engineer",
      "programmer",
      "full-stack",
    ],
    skills: ["react", "next.js", "typescript", "python"],
  },
  { roles: ["design", "designer"], skills: ["figma", "branding", "ux", "ui"] },
  { roles: ["marketing", "marketer"], skills: ["growth", "copywriting"] },
  { roles: ["product manager", "product management"], skills: ["strategy"] },
];
function skillsMatch(offered: string, wanted: string) {
  const offer = offered.trim().toLowerCase(),
    want = wanted.trim().toLowerCase();
  if (offer === want) return true;
  const words = (text: string) => [text, ...text.split(/[^a-z0-9.+#-]+/)];
  return skillFamilies.some(
    ({ roles, skills }) =>
      words(want).some((word) => roles.includes(word)) &&
      words(offer).some(
        (word) => roles.includes(word) || skills.includes(word),
      ),
  );
}
export function matchReasons(
  own: MatchingPreferences | undefined,
  peer: MatchingPreferences,
) {
  const reasons: string[] = [];
  let score = 0;
  if (own) {
    const offers = peer.offers.filter((skill) =>
      own.wants.some((w) => skillsMatch(skill, w)),
    );
    if (offers.length) {
      reasons.push(`Offers ${offers.slice(0, 2).join(" and ")}`);
      score += 4;
    }
    const needs = own.offers.filter((skill) =>
      peer.wants.some((w) => skillsMatch(skill, w)),
    );
    if (needs.length) {
      reasons.push(`Looking for your ${needs[0]} skills`);
      score += 4;
    }
    if (Math.abs(own.hours - peer.hours) <= 2) {
      reasons.push(`Similar weekly commitment (${peer.hours}h)`);
      score += 1;
    }
    if (
      peer.timezone &&
      peer.timezone.toLowerCase() === own.timezone.toLowerCase()
    ) {
      reasons.push("Same time zone");
      score += 1;
    }
  }
  return { reasons, score };
}
export function followsPost(data: Community, post: Post) {
  return (
    data.builders.includes(post.authorId) ||
    (!!post.projectId && data.projects.includes(post.projectId))
  );
}
export function conversationLink(
  conversations: Conversation[],
  me: string,
  peer: string,
) {
  const thread = conversations.find(
    (c) => c.memberIds.includes(me) && c.memberIds.includes(peer),
  );
  return thread
    ? `/messages?conversation=${encodeURIComponent(thread.id)}`
    : `/messages?peer=${encodeURIComponent(peer)}`;
}

export function builderHref(username: string, preview = false) {
  return `/builders/${encodeURIComponent(username)}${preview ? "?preview=1" : ""}`;
}

export type BuilderDirectoryPage = {
  profiles: Profile[];
  preferences: Record<string, MatchingPreferences>;
  next: boolean;
};
export const roleWords: Record<string, string[]> = {
  Engineering: ["engineer", "developer", "react", "python"],
  Design: ["design", "figma"],
  Product: ["founder", "product", "indie"],
  Marketing: ["marketing", "growth", "writing"],
};
