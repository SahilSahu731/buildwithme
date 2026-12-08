import "server-only";
import { cache } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  postContent,
  postContentColumns,
  type ContentRow,
} from "./post-content";
import { projectFromRow, type ProjectRow as WorkspaceProjectRow } from "./rows";
import { createClient } from "@/lib/supabase/server";
import type {
  ProjectDetail,
  ProjectRole,
  PublicAuthor,
  PublicPost,
  RecruitAction,
  RecruitingState,
} from "@/lib/recruiting";

export const liveIdentifier =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function runRecruitAction(
  client: SupabaseClient,
  change: RecruitAction,
) {
  const id =
    "projectId" in change
      ? change.projectId
      : "roleId" in change
        ? change.roleId
        : change.applicationId;
  if (!liveIdentifier.test(id)) throw new Error("Invalid recruiting record.");
  const result = await (() => {
    switch (change.type) {
      case "addRole":
        return client.rpc("add_project_role", {
          project: id,
          role_title: change.title,
          required_skills: change.skills,
          time_commitment: change.commitment,
        });
      case "closeRole":
        return client.rpc("close_project_role", { target: id });
      case "apply":
        return client.rpc("apply_to_project_role", {
          target: id,
          intro: change.introduction,
          sample_url: change.workSample || null,
        });
      case "review":
        return client.rpc("review_project_application", {
          target: id,
          decision: change.decision,
        });
    }
  })();
  if (result.error) {
    if (result.error.code === "P0001")
      throw new Error("Please wait a minute before trying again.");
    if (result.error.code === "22023" || result.error.code === "42501")
      throw new Error(
        "This role or application is no longer available for that action.",
      );
    throw new Error("Could not save the recruiting change. Please try again.");
  }
}

const authorColumns = "id,name,username";
const postColumns = `id,content,kind,created_at,author:profiles!posts_author_id_fkey!inner(${authorColumns}),project:projects(id,name)`;
type PostRow = Omit<PublicPost, "createdAt"> & { created_at: string };
const fromPost = (row: PostRow): PublicPost => ({
  id: row.id,
  content: row.content,
  kind: row.kind,
  createdAt: row.created_at,
  author: row.author,
  project: row.project,
});
export const publicPost = cache(
  async (id: string): Promise<PublicPost | null> => {
    const client = await createClient();
    const result = await client
      .from("posts")
      .select(postColumns)
      .eq("id", id)
      .maybeSingle();
    if (result.error) throw new Error("Could not load this update.");
    return result.data ? fromPost(result.data as unknown as PostRow) : null;
  },
);
type ProjectRow = Pick<
  ProjectDetail,
  "id" | "name" | "tagline" | "description" | "stage" | "owner" | "cover"
> & { url: string | null };
type RoleRow = Pick<ProjectRole, "id" | "skills" | "title" | "commitment"> & {
  is_open: boolean;
};
type ApplicationRow = {
  id: string;
  role_id: string;
  introduction: string;
  work_sample: string | null;
  status: RecruitingState["applications"][number]["status"];
  applicant: PublicAuthor;
  conversation_id: string | null;
  conversation_started_at: string | null;
};
export const publicProject = cache(
  async (id: string, page = 1): Promise<ProjectDetail | null> => {
    const client = await createClient();
    const projectResult = await client
      .from("projects")
      .select(
        `id,name,tagline,description,stage,cover,url,owner:profiles!projects_owner_id_fkey!inner(${authorColumns})`,
      )
      .eq("id", id)
      .maybeSingle();
    if (projectResult.error) throw new Error("Could not load this project.");
    if (!projectResult.data) return null;
    const project = projectResult.data as unknown as ProjectRow;
    const [
      {
        data: { user },
      },
      roles,
      members,
      posts,
    ] = await Promise.all([
      client.auth.getUser(),
      client
        .from("project_roles")
        .select("id,title,skills,commitment,is_open")
        .eq("project_id", id)
        .order("created_at"),
      client
        .from("project_members")
        .select(
          `role_title,user:profiles!project_members_user_id_fkey!inner(${authorColumns})`,
        )
        .eq("project_id", id),
      client
        .from("posts")
        .select(postColumns)
        .eq("project_id", id)
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .range((page - 1) * 20, page * 20),
    ]);
    if (roles.error || members.error || posts.error)
      throw new Error("Could not load roles, team or updates.");
    const [applications, metric] = await Promise.all([
      user
        ? client
            .from("project_applications")
            .select(
              `id,role_id,introduction,work_sample,status,conversation_id,conversation_started_at,applicant:profiles!project_applications_applicant_id_fkey!inner(${authorColumns}),project_roles!inner(project_id)`,
            )
            .eq("project_roles.project_id", id)
            .order("created_at")
        : Promise.resolve({ data: [], error: null }),
      user?.id === project.owner.id
        ? client.rpc("two_way_recruiting_threads", { project: id })
        : Promise.resolve({ data: 0, error: null }),
    ]);
    if (applications.error || metric.error)
      throw new Error("Could not load project applications.");
    return {
      ...project,
      url: project.url ?? "",
      stage: project.stage.charAt(0).toUpperCase() + project.stage.slice(1),
      roles: (roles.data as RoleRow[]).map((r) => ({
        id: r.id,
        projectId: id,
        title: r.title,
        skills: r.skills,
        commitment: r.commitment,
        open: r.is_open,
      })),
      team: (
        members.data as unknown as { role_title: string; user: PublicAuthor }[]
      ).map((m) => ({ title: m.role_title, user: m.user })),
      updates: (posts.data as unknown as PostRow[]).map(fromPost),
      applications: (applications.data as unknown as ApplicationRow[]).map(
        (a) => ({
          id: a.id,
          roleId: a.role_id,
          applicantId: a.applicant.id,
          applicant: a.applicant,
          introduction: a.introduction,
          workSample: a.work_sample ?? "",
          status: a.status,
          conversationId: a.conversation_id,
          startedAt: a.conversation_started_at,
        }),
      ),
      twoWayThreads: Number(metric.data),
    };
  },
);

export async function signedPostContent(id: string) {
  const client = await createClient();
  const {
    data: { user },
  } = await client.auth.getUser();
  if (!user) return null;
  const { data, error } = await client
    .from("posts")
    .select(postContentColumns)
    .eq("id", id)
    .eq("my_like.user_id", user.id)
    .eq("my_bookmark.user_id", user.id)
    .order("created_at", { referencedTable: "comments", ascending: true })
    .limit(30, { referencedTable: "comments" })
    .maybeSingle();
  if (error) throw new Error("Could not load this post.");
  return data ? postContent([data as unknown as ContentRow]) : null;
}
export async function ownedProject(id: string) {
  const client = await createClient();
  const {
    data: { user },
  } = await client.auth.getUser();
  if (!user) return null;
  const { data, error } = await client
    .from("projects")
    .select("*,project_upvotes(count),my_vote:project_upvotes(user_id)")
    .eq("id", id)
    .eq("owner_id", user.id)
    .eq("my_vote.user_id", user.id)
    .maybeSingle();
  if (error) throw new Error("Could not load the project editor.");
  if (!data) return null;
  const row = data as unknown as WorkspaceProjectRow & { my_vote: unknown[] };
  return projectFromRow(row, row.my_vote.length > 0);
}
