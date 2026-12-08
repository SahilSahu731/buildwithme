import { z } from "zod";
import type { WorkspaceData } from "./types";

const id = z.string().min(1).max(100);
const kind = z.enum(["profile", "post", "comment", "project", "message"]);
const reason = z.string().trim().min(5).max(1000);
export type ReportKind = z.infer<typeof kind>;
export const safetyActionSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("report"), kind, id, reason }),
  z.object({ type: z.literal("block"), id, blocked: z.boolean() }),
  z.object({
    type: z.literal("review"),
    id,
    decision: z.enum(["dismiss", "warn", "remove"]),
  }),
]);
export type SafetyAction = z.infer<typeof safetyActionSchema>;
export const safetySchema = z.object({
  moderator: z.boolean(),
  blocked: z.array(z.object({ id, name: z.string().max(80) })),
  reports: z.array(
    z.object({
      id,
      kind,
      targetId: id,
      ownerId: id,
      reason,
      excerpt: z.string().max(1200),
      createdAt: z.string(),
    }),
  ),
  warnings: z.array(
    z.object({ id, kind, ownerId: id.optional(), createdAt: z.string() }),
  ),
});
export type SafetyState = z.infer<typeof safetySchema>;
export const previewSafety: SafetyState = {
  moderator: true,
  blocked: [],
  reports: [],
  warnings: [],
};

export function visiblePreview(data: WorkspaceData): WorkspaceData {
  if (!data.safety?.blocked.length) return data;
  const hidden = new Set(data.safety.blocked.map((b) => b.id));
  const projects = data.projects.filter((p) => !hidden.has(p.ownerId));
  const projectIds = new Set(projects.map((p) => p.id));
  const recruiting = data.recruiting;
  const roles =
    recruiting?.roles.filter((r) => projectIds.has(r.projectId)) ?? [];
  const roleIds = new Set(roles.map((r) => r.id));
  return {
    ...data,
    profiles: data.profiles.filter((p) => !hidden.has(p.id)),
    projects,
    posts: data.posts
      .filter((p) => !hidden.has(p.authorId))
      .map((p) => ({
        ...p,
        comments: p.comments.filter((c) => !hidden.has(c.authorId)),
      })),
    connections: data.connections.filter(
      (c) => !hidden.has(c.senderId) && !hidden.has(c.recipientId),
    ),
    conversations: data.conversations.filter((c) =>
      c.memberIds.every((id) => !hidden.has(id)),
    ),
    reactions: data.reactions?.filter((r) => !hidden.has(r.actorId)),
    recruiting: recruiting
      ? {
          roles,
          applications: recruiting.applications.filter(
            (a) => roleIds.has(a.roleId) && !hidden.has(a.applicantId),
          ),
          members: recruiting.members.filter(
            (m) => projectIds.has(m.projectId) && !hidden.has(m.userId),
          ),
        }
      : undefined,
  };
}
function previewSubject(
  data: WorkspaceData,
  me: string,
  type: ReportKind,
  target: string,
) {
  switch (type) {
    case "profile": {
      const p = data.profiles.find((p) => p.id === target);
      return (
        p && {
          ownerId: p.id,
          excerpt: [p.name, p.role, p.bio].filter(Boolean).join(" · "),
        }
      );
    }
    case "project": {
      const p = data.projects.find((p) => p.id === target);
      return (
        p && {
          ownerId: p.ownerId,
          excerpt: [p.name, p.tagline, p.description]
            .filter(Boolean)
            .join(" · "),
        }
      );
    }
    case "post":
    case "comment": {
      const p =
        type === "post"
          ? data.posts.find((p) => p.id === target)
          : data.posts.flatMap((p) => p.comments).find((c) => c.id === target);
      return p && { ownerId: p.authorId, excerpt: p.content };
    }
    case "message": {
      const m = data.conversations
        .filter((c) => c.memberIds.includes(me))
        .flatMap((c) => c.messages)
        .find((m) => m.id === target);
      return m && { ownerId: m.senderId, excerpt: m.content };
    }
  }
}
export function applyPreviewSafety(
  data: WorkspaceData,
  me: string,
  change: SafetyAction,
  newId: string,
  now: string,
): WorkspaceData {
  const safety = data.safety ?? previewSafety;
  if (change.type === "block") {
    const p = data.profiles.find((p) => p.id === change.id && p.id !== me);
    if (!p) return data;
    const blocked = safety.blocked.filter((b) => b.id !== p.id);
    if (change.blocked) blocked.push({ id: p.id, name: p.name });
    return { ...data, safety: { ...safety, blocked } };
  }
  if (change.type === "report") {
    const subject = previewSubject(
      visiblePreview(data),
      me,
      change.kind,
      change.id,
    );
    if (
      !subject ||
      subject.ownerId === me ||
      safety.reports.some(
        (r) => r.kind === change.kind && r.targetId === change.id,
      )
    )
      return data;
    const report = {
      id: newId,
      kind: change.kind,
      targetId: change.id,
      ownerId: subject.ownerId,
      excerpt: subject.excerpt.slice(0, 1200),
      reason: change.reason,
      createdAt: now,
    };
    return {
      ...data,
      safety: { ...safety, reports: [...safety.reports, report] },
    };
  }
  const report = safety.reports.find((r) => r.id === change.id);
  if (
    !safety.moderator ||
    !report ||
    (change.decision === "remove" && report.kind === "profile")
  )
    return data;
  const result = {
    ...data,
    safety: {
      ...safety,
      reports: safety.reports.filter((r) => r.id !== change.id),
    },
  };
  if (change.decision === "warn") {
    result.safety.warnings = [
      ...safety.warnings,
      {
        id: report.id,
        kind: report.kind,
        ownerId: report.ownerId,
        createdAt: now,
      },
    ];
  }
  if (change.decision !== "remove") return result;
  switch (report.kind) {
    case "post":
      result.posts = result.posts.filter((p) => p.id !== report.targetId);
      break;
    case "comment":
      result.posts = result.posts.map((p) => ({
        ...p,
        comments: p.comments.filter((c) => c.id !== report.targetId),
      }));
      break;
    case "message":
      result.conversations = result.conversations.map((c) => ({
        ...c,
        messages: c.messages.filter((m) => m.id !== report.targetId),
      }));
      break;
    case "project":
      result.projects = result.projects.filter((p) => p.id !== report.targetId);
      result.posts = result.posts.map((p) =>
        p.projectId === report.targetId ? { ...p, projectId: undefined } : p,
      );
      break;
  }
  return result;
}
