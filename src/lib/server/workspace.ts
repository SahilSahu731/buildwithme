import "server-only";
import type { SafetyState } from "@/lib/safety";
import { runRecruitAction } from "./recruiting";
import { loadShipping, runShipAction } from "./ship";
import { emptyShip } from "@/lib/ship";
import { loadSwap, runSwapAction } from "./swap";
import { emptySwap } from "@/lib/swap";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { WorkspaceData, Profile, Mutation } from "@/lib/types";

import {
  profileFromRow,
  postFromRow,
  projectFromRow,
  conversationFromRow,
  type ConversationRow,
  type ProfileRow,
  type PostRow,
  type ProjectRow,
} from "./rows";

export async function getWorkspace(
  client: SupabaseClient,
  userId: string,
): Promise<WorkspaceData> {
  // Ship week is additive: if it can't load (say, its migration isn't applied
  // yet), the rest of the workspace still works.
  const shippingLoad = loadShipping(client, userId).catch((error) => {
    console.error("Ship week unavailable:", error);
    return emptyShip;
  });
  const swapLoad = loadSwap(client, userId).catch((error) => {
    console.error("Feedback swap unavailable:", error);
    return emptySwap;
  });
  const results = await Promise.all([
    client
      .from("notification_reads")
      .select("item_keys")
      .eq("user_id", userId)
      .maybeSingle(),
    client.rpc("safety_summary"),
    client.from("project_members").select("project_id").eq("user_id", userId),
    client
      .from("profiles")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(200),
    client.from("profiles").select("*").eq("id", userId).single(),
    client
      .from("posts")
      .select(
        "*,post_likes(count),viewer_likes:post_likes(user_id),viewer_bookmarks:bookmarks(user_id),comments(*),author:profiles!posts_author_id_fkey(*)",
      )
      .order("created_at", { ascending: false })
      .limit(100)
      .eq("viewer_likes.user_id", userId)
      .eq("viewer_bookmarks.user_id", userId)
      .limit(30, { referencedTable: "comments" }),
    client
      .from("projects")
      .select(
        "*,project_upvotes(count),viewer_votes:project_upvotes(user_id),owner:profiles!projects_owner_id_fkey(*)",
      )
      .order("created_at", { ascending: false })
      .eq("viewer_votes.user_id", userId)
      .limit(100),
    client
      .from("connections")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(200),
    client
      .from("conversations")
      .select("id,conversation_members(user_id),messages(*)")
      .order("created_at", { ascending: false })
      .limit(50)
      .order("created_at", { referencedTable: "messages", ascending: false })
      .limit(100, { referencedTable: "messages" }),
    client
      .from("post_likes")
      .select("post_id,user_id,created_at,posts!inner(author_id)")
      .eq("posts.author_id", userId)
      .neq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(50),
    client
      .from("project_upvotes")
      .select("project_id,user_id,created_at,projects!inner(owner_id)")
      .eq("projects.owner_id", userId)
      .neq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(50),
  ]);
  for (const result of results)
    if (result.error)
      throw new Error(
        "Workspace data is unavailable. Check that the database migration has been applied.",
      );
  const shipping = await shippingLoad;
  const swap = await swapLoad;
  const [
    reads,
    safetyResult,
    teamMemberships,
    profilesResult,
    ownResult,
    postsResult,
    projectsResult,
    connectionsResult,
    conversationsResult,
    receivedLikes,
    receivedVotes,
  ] = results;
  const reactions = [
    ...(
      receivedLikes.data as unknown as {
        post_id: string;
        user_id: string;
        created_at: string;
      }[]
    ).map((row) => ({
      kind: "like" as const,
      targetId: row.post_id,
      actorId: row.user_id,
      createdAt: row.created_at,
    })),
    ...(
      receivedVotes.data as unknown as {
        project_id: string;
        user_id: string;
        created_at: string;
      }[]
    ).map((row) => ({
      kind: "upvote" as const,
      targetId: row.project_id,
      actorId: row.user_id,
      createdAt: row.created_at,
    })),
  ];
  const posts = postsResult.data as unknown as (PostRow & {
    viewer_likes: unknown[];
    viewer_bookmarks: unknown[];
  })[];
  const projects = projectsResult.data as unknown as (ProjectRow & {
    viewer_votes: unknown[];
  })[];
  const profiles = new Map<string, Profile>();
  for (const row of [
    ...(profilesResult.data as unknown as ProfileRow[]),
    ownResult.data as unknown as ProfileRow,
    ...posts.map((p) => p.author),
    ...projects.map((p) => p.owner),
  ]) {
    if (row) profiles.set(row.id, profileFromRow(row));
  }
  // The public directory is bounded, so fetch referenced peers/authors missing from it.
  const peerIds = new Set<string>();
  reactions.forEach((reaction) => peerIds.add(reaction.actorId));
  const conversationRows =
    conversationsResult.data as unknown as ConversationRow[];
  conversationRows.forEach((c) =>
    c.conversation_members.forEach((m) => peerIds.add(m.user_id)),
  );
  posts.forEach((p) => p.comments.forEach((c) => peerIds.add(c.author_id)));
  const connectionRows = connectionsResult.data as unknown as {
    id: string;
    sender_id: string;
    recipient_id: string;
    status: "pending" | "accepted" | "declined";
    created_at: string;
    updated_at: string;
    conversation_id: string | null;
  }[];
  connectionRows.forEach((c) => {
    peerIds.add(c.sender_id);
    peerIds.add(c.recipient_id);
  });
  shipping.goals.forEach((g) => peerIds.add(g.userId));
  shipping.cheers.forEach((c) => peerIds.add(c.userId));
  shipping.sprints.forEach((s) => {
    peerIds.add(s.ownerId);
    peerIds.add(s.partnerId);
  });
  swap.requests.forEach((r) => peerIds.add(r.ownerId));
  swap.reviews.forEach((r) => peerIds.add(r.reviewerId));
  swap.reputation.forEach((r) => peerIds.add(r.userId));
  const missing = [...peerIds].filter((id) => !profiles.has(id));
  if (missing.length) {
    const { data: rows, error } = await client
      .from("profiles")
      .select("*")
      .in("id", missing);
    if (error) throw new Error("Could not load conversation participants.");
    (rows as ProfileRow[]).forEach((row) =>
      profiles.set(row.id, profileFromRow(row)),
    );
  }
  return {
    readNotificationIds: reads.data?.item_keys ?? [],
    safety: safetyResult.data as SafetyState,
    teamProjectIds: (teamMemberships.data as { project_id: string }[]).map(
      (row) => row.project_id,
    ),
    reactions,
    shipping,
    swap,
    profiles: [...profiles.values()],
    posts: posts.map((p) =>
      postFromRow(p, p.viewer_likes.length > 0, p.viewer_bookmarks.length > 0),
    ),
    projects: projects.map((p) => projectFromRow(p, p.viewer_votes.length > 0)),
    connections: connectionRows.map((c) => ({
      id: c.id,
      senderId: c.sender_id,
      recipientId: c.recipient_id,
      status: c.status,
      createdAt: c.created_at,
      updatedAt: c.updated_at,
      conversationId: c.conversation_id ?? undefined,
    })),
    conversations: conversationRows.map(conversationFromRow),
  };
}

export async function mutateWorkspace(
  client: SupabaseClient,
  userId: string,
  mutation: Mutation,
) {
  const check = (result: {
    error: { code?: string; message?: string } | null;
  }) => {
    if (result.error) {
      if (result.error.code === "23505")
        throw new Error("That username is already in use. Try another one.");
      if (result.error.code === "P0001")
        throw new Error(
          "You're moving fast. Please wait a minute and try again.",
        );
      throw new Error(
        "That change couldn't be saved. Check your access and try again.",
      );
    }
  };
  const toggle = async (table: string, column: string, id: string) => {
    const existing = await client
      .from(table)
      .select(column)
      .eq(column, id)
      .eq("user_id", userId)
      .maybeSingle();
    check(existing);
    const result = existing.data
      ? await client.from(table).delete().eq(column, id).eq("user_id", userId)
      : await client
          .from(table)
          .upsert(
            { [column]: id, user_id: userId },
            { ignoreDuplicates: true, onConflict: `${column},user_id` },
          );
    check(result);
  };
  switch (mutation.action) {
    case "safety": {
      const change = mutation.change;
      if (change.type === "block")
        check(
          await client.rpc("set_builder_block", {
            target_id: change.id,
            should_block: change.blocked,
          }),
        );
      if (change.type === "report")
        check(
          await client.rpc("report_abuse", {
            target_kind: change.kind,
            target_id: change.id,
            explanation: change.reason,
          }),
        );
      if (change.type === "review")
        check(
          await client.rpc("review_abuse", {
            report_id: change.id,
            decision: change.decision,
          }),
        );
      break;
    }
    case "ship":
      await runShipAction(client, mutation.change);
      break;
    case "swap":
      await runSwapAction(client, mutation.change);
      break;
    case "recruit":
      await runRecruitAction(client, mutation.change);
      break;
    case "updatePost":
      check(
        await client
          .from("posts")
          .update({ content: mutation.content })
          .eq("id", mutation.id)
          .eq("author_id", userId)
          .select("id")
          .single(),
      );
      break;
    case "deletePost":
      check(
        await client
          .from("posts")
          .delete()
          .eq("id", mutation.id)
          .eq("author_id", userId)
          .select("id")
          .single(),
      );
      break;
    case "updateProject": {
      const p = mutation.project;
      check(
        await client
          .from("projects")
          .update({
            name: p.name,
            tagline: p.tagline,
            description: p.description,
            url: p.url || null,
            category: p.category,
            tags: p.tags,
            cover: p.cover,
            stage: p.stage.toLowerCase(),
          })
          .eq("id", mutation.id)
          .eq("owner_id", userId)
          .select("id")
          .single(),
      );
      break;
    }
    case "deleteProject":
      check(
        await client
          .from("projects")
          .delete()
          .eq("id", mutation.id)
          .eq("owner_id", userId)
          .select("id")
          .single(),
      );
      break;
    case "createPost":
      check(
        await client.from("posts").insert({
          author_id: userId,
          content: mutation.content,
          kind: mutation.kind,
          project_id: mutation.projectId || null,
        }),
      );
      break;
    case "toggleLike":
      await toggle("post_likes", "post_id", mutation.id);
      break;
    case "toggleBookmark":
      await toggle("bookmarks", "post_id", mutation.id);
      break;
    case "upvoteProject":
      await toggle("project_upvotes", "project_id", mutation.id);
      break;
    case "addComment":
      check(
        await client.from("comments").insert({
          post_id: mutation.id,
          author_id: userId,
          content: mutation.content,
        }),
      );
      break;
    case "createProject": {
      const p = mutation.project;
      check(
        await client.from("projects").insert({
          owner_id: userId,
          name: p.name,
          tagline: p.tagline,
          description: p.description,
          url: p.url || null,
          category: p.category,
          tags: p.tags,
          cover: p.cover,
          stage: p.stage.toLowerCase(),
        }),
      );
      break;
    }
    case "requestConnection": {
      const result = await client.rpc("request_connection", {
        target: mutation.profileId,
      });
      check(result);
      if (result.data?.status === "declined")
        throw new Error(
          "That request was declined. Try saying hello to another builder.",
        );
      break;
    }
    case "respondConnection":
      check(
        await client.rpc(
          mutation.accept ? "accept_connection" : "decline_connection",
          { request_id: mutation.id },
        ),
      );
      break;
    case "readNotifications":
      check(
        await client.rpc("mark_notifications_read", {
          keys_to_mark: mutation.ids,
        }),
      );
      break;
    case "readConversation": {
      const through =
        Date.parse(mutation.through) <= Date.now()
          ? mutation.through
          : new Date().toISOString();
      check(
        await client
          .from("messages")
          .update({ read_at: new Date().toISOString() })
          .eq("conversation_id", mutation.id)
          .neq("sender_id", userId)
          .is("read_at", null)
          .lte("created_at", through),
      );
      break;
    }
    case "sendMessage":
      check(
        await client.from("messages").insert({
          conversation_id: mutation.id,
          sender_id: userId,
          content: mutation.content,
        }),
      );
      break;
    case "updateProfile": {
      const p = mutation.profile;
      const update = Object.fromEntries(
        Object.entries({
          name: p.name,
          username: p.username,
          role: p.role,
          bio: p.bio,
          location: p.location,
          skills: p.skills,
          looking_for: p.lookingFor,
          availability: p.availability,
          website: p.website === "" ? null : p.website,
          github: p.github === "" ? null : p.github,
          onboarding_completed: true,
        }).filter(([, v]) => v !== undefined),
      );
      check(await client.from("profiles").update(update).eq("id", userId));
      break;
    }
  }
}
