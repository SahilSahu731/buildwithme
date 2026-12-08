import { z } from "zod";
import type { Post, WorkspaceData } from "./types";

const id = z.string().min(1).max(100);
const title = z.string().trim().min(1).max(80);
const skills = z.array(z.string().trim().min(1).max(40)).max(10);
const commitment = z.string().trim().min(1).max(120);
const workSample = z
  .union([
    z.literal(""),
    z
      .url()
      .max(2048)
      .refine(
        (u) => /^https?:\/\//i.test(u),
        "Enter an http or https work sample URL.",
      ),
  ])
  .optional();
const introduction = z.string().trim().min(10).max(1200);

export const recruitActionSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("addRole"),
    projectId: id,
    title,
    skills,
    commitment,
  }),
  z.object({ type: z.literal("closeRole"), roleId: id }),
  z.object({ type: z.literal("apply"), roleId: id, introduction, workSample }),
  z.object({
    type: z.literal("review"),
    applicationId: id,
    decision: z.enum(["reply", "accepted", "declined"]),
  }),
]);
export type RecruitAction = z.infer<typeof recruitActionSchema>;
export const recruitingStateSchema = z.object({
  roles: z.array(
    z.object({
      id,
      projectId: id,
      title,
      skills,
      commitment,
      open: z.boolean(),
    }),
  ),
  applications: z.array(
    z.object({
      id,
      roleId: id,
      applicantId: id,
      introduction,
      workSample,
      status: z.enum(["pending", "accepted", "declined"]),
      conversationId: id.nullable(),
      startedAt: z.iso.datetime().nullable(),
    }),
  ),
  members: z.array(z.object({ projectId: id, userId: id, title })),
});
export type RecruitingState = z.infer<typeof recruitingStateSchema>;
export type ProjectRole = RecruitingState["roles"][number];
export type PublicAuthor = { id: string; name: string; username: string };
export type PublicPost = Pick<Post, "id" | "content" | "kind" | "createdAt"> & {
  author: PublicAuthor;
  project: { id: string; name: string } | null;
};
export type ProjectDetail = {
  id: string;
  name: string;
  tagline: string;
  description: string;
  stage: string;
  url: string;
  cover: "violet" | "mint" | "peach" | "blue";
  owner: PublicAuthor;
  roles: ProjectRole[];
  team: { user: PublicAuthor; title: string }[];
  applications: (RecruitingState["applications"][number] & {
    applicant: PublicAuthor;
  })[];
  updates: PublicPost[];
  twoWayThreads: number;
};

export function previewRecruiting(data: WorkspaceData): RecruitingState {
  if (data.recruiting) return data.recruiting;
  const roles: ProjectRole[] = [];
  const applications: RecruitingState["applications"] = [];
  if (data.projects.some((p) => p.id === "folio"))
    roles.push({
      id: "folio-engineer",
      projectId: "folio",
      title: "Frontend engineer",
      skills: ["React", "CSS"],
      commitment: "5–10 hours a week",
      open: true,
    });
  if (data.projects.some((p) => p.id === "buildboard")) {
    roles.push({
      id: "buildboard-designer",
      projectId: "buildboard",
      title: "Product designer",
      skills: ["Figma", "Prototyping"],
      commitment: "4 hours a week",
      open: true,
    });
    applications.push({
      id: "buildboard-application",
      roleId: "buildboard-designer",
      applicantId: "sophie",
      introduction:
        "I would love to prototype the first weekly progress board with you.",
      status: "pending",
      conversationId: null,
      startedAt: null,
    });
  }
  return { roles, applications, members: [] };
}
export function applyRecruitAction(
  data: WorkspaceData,
  actor: string,
  change: RecruitAction,
  id: string,
  now: string,
): WorkspaceData {
  const state = previewRecruiting(data);
  const save = (patch: Partial<RecruitingState>) => ({
    ...data,
    recruiting: { ...state, ...patch },
  });
  if (change.type === "addRole") {
    if (
      !data.projects.some(
        (p) => p.id === change.projectId && p.ownerId === actor,
      )
    )
      return data;
    return save({
      roles: [
        ...state.roles,
        {
          id,
          projectId: change.projectId,
          title: change.title,
          skills: change.skills,
          commitment: change.commitment,
          open: true,
        },
      ],
    });
  }
  const application =
    change.type === "review"
      ? state.applications.find((a) => a.id === change.applicationId)
      : undefined;
  const role = state.roles.find(
    (r) => r.id === ("roleId" in change ? change.roleId : application?.roleId),
  );
  const project = data.projects.find((p) => p.id === role?.projectId);
  if (!role || !project) return data;
  if (change.type === "apply") {
    if (
      !role.open ||
      project.ownerId === actor ||
      state.members.some(
        (m) => m.projectId === project.id && m.userId === actor,
      ) ||
      state.applications.some(
        (a) => a.roleId === role.id && a.applicantId === actor,
      )
    )
      return data;
    return save({
      applications: [
        ...state.applications,
        {
          id,
          roleId: role.id,
          applicantId: actor,
          introduction: change.introduction,
          workSample: change.workSample,
          status: "pending",
          conversationId: null,
          startedAt: null,
        },
      ],
    });
  }
  if (project.ownerId !== actor) return data;
  if (change.type === "closeRole")
    return save({
      roles: state.roles.map((r) =>
        r.id === role.id ? { ...r, open: false } : r,
      ),
    });
  if (!application) return data;
  if (change.decision === "reply") {
    if (application.status === "declined") return data;
    const pair = [actor, application.applicantId];
    const existing = data.conversations.find((c) =>
      pair.every((uid) => c.memberIds.includes(uid)),
    );
    const conversationId = existing?.id ?? id;
    return {
      ...save({
        applications: state.applications.map((a) =>
          a.id === application.id
            ? { ...a, conversationId, startedAt: a.startedAt ?? now }
            : a,
        ),
      }),
      conversations: existing
        ? data.conversations
        : [
            ...data.conversations,
            { id: conversationId, memberIds: pair, messages: [] },
          ],
    };
  }
  if (application.status !== "pending") return data;
  const members = [...state.members];
  if (
    change.decision === "accepted" &&
    !members.some(
      (m) => m.projectId === project.id && m.userId === application.applicantId,
    )
  )
    members.push({
      projectId: project.id,
      userId: application.applicantId,
      title: role.title,
    });
  return save({
    members,
    applications: state.applications.map((a) =>
      a.id === application.id
        ? { ...a, status: change.decision as "accepted" | "declined" }
        : a,
    ),
  });
}

export function previewPost(
  data: WorkspaceData,
  id: string,
): PublicPost | null {
  const post = data.posts.find((p) => p.id === id);
  const author = data.profiles.find((p) => p.id === post?.authorId);
  if (!post || !author) return null;
  const project = data.projects.find((p) => p.id === post.projectId);
  return {
    id: post.id,
    content: post.content,
    kind: post.kind,
    createdAt: post.createdAt,
    author,
    project: project ? { id: project.id, name: project.name } : null,
  };
}
export function previewProject(
  data: WorkspaceData,
  id: string,
  actor: string,
): ProjectDetail | null {
  const project = data.projects.find((p) => p.id === id);
  const owner = data.profiles.find((p) => p.id === project?.ownerId);
  if (!project || !owner) return null;
  const recruitment = previewRecruiting(data);
  const roles = recruitment.roles.filter((r) => r.projectId === id);
  const applications = recruitment.applications
    .filter(
      (a) =>
        roles.some((r) => r.id === a.roleId) &&
        (actor === owner.id || actor === a.applicantId),
    )
    .flatMap((a) => {
      const applicant = data.profiles.find((p) => p.id === a.applicantId);
      return applicant ? [{ ...a, applicant }] : [];
    });
  const team = recruitment.members
    .filter((m) => m.projectId === id)
    .flatMap((m) => {
      const user = data.profiles.find((p) => p.id === m.userId);
      return user ? [{ user, title: m.title }] : [];
    });
  const twoWayThreads = new Set(
    applications
      .filter((a) => {
        const chat = data.conversations.find((c) => c.id === a.conversationId);
        return (
          a.startedAt &&
          chat &&
          [owner.id, a.applicantId].every((uid) =>
            chat.messages.some(
              (m) => m.senderId === uid && m.createdAt >= a.startedAt!,
            ),
          )
        );
      })
      .map((a) => a.conversationId),
  ).size;
  const updates = data.posts
    .filter((p) => p.projectId === id)
    .map((p) => previewPost(data, p.id))
    .filter((p) => p !== null)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return {
    ...project,
    owner,
    roles,
    team,
    applications,
    updates,
    twoWayThreads,
  };
}
