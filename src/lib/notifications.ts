import type { WorkspaceData } from "./types";
import { recordLink } from "./public-links";
import { previewShip } from "./ship";
import { previewSwap } from "./swap";

export type Notification = {
  id: string;
  kind:
    | "connection"
    | "message"
    | "comment"
    | "like"
    | "upvote"
    | "sprint"
    | "cheer"
    | "review"
    | "helpful";
  actorId: string;
  title: string;
  description: string;
  href: string;
  createdAt: string;
  read?: boolean;
};

/** Build personal activity from actual workspace records, never from anonymous totals. */
export function getNotifications(
  data: WorkspaceData,
  userId: string,
  preview = false,
): Notification[] {
  const items: Notification[] = [];
  const name = (id: string) =>
    data.profiles.find((profile) => profile.id === id)?.name || "A builder";
  for (const connection of data.connections) {
    if (connection.status === "pending" && connection.recipientId === userId) {
      items.push({
        id: `connection:${connection.id}:pending`,
        kind: "connection",
        actorId: connection.senderId,
        title: `${name(connection.senderId)} wants to connect`,
        description: "Meet your next collaborator.",
        href: "/cofounders",
        createdAt: connection.createdAt,
      });
    } else if (
      connection.status === "accepted" &&
      connection.senderId === userId
    ) {
      items.push({
        id: `connection:${connection.id}:accepted`,
        kind: "connection",
        actorId: connection.recipientId,
        title: `You're connected with ${name(connection.recipientId)}`,
        description: "Say hello and start building together.",
        href: connection.conversationId
          ? `/messages?conversation=${encodeURIComponent(connection.conversationId)}`
          : `/messages?peer=${encodeURIComponent(connection.recipientId)}`,
        createdAt: connection.updatedAt || connection.createdAt,
      });
    }
  }
  for (const conversation of data.conversations) {
    if (!conversation.memberIds.includes(userId)) continue;
    // One entry per conversation keeps busy chats from overwhelming other activity.
    const message = conversation.messages
      .filter((item) => item.senderId !== userId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
    if (!message) continue;
    items.push({
      id: `message:${message.id}`,
      kind: "message",
      actorId: message.senderId,
      title: `${name(message.senderId)} sent you a message`,
      description: message.content,
      href: `/messages?conversation=${encodeURIComponent(conversation.id)}`,
      createdAt: message.createdAt,
      read: conversation.messages
        .filter((item) => item.senderId !== userId)
        .every((item) => !!item.readAt),
    });
  }
  for (const post of data.posts) {
    if (post.authorId !== userId) continue;
    for (const comment of post.comments) {
      if (comment.authorId === userId) continue;
      items.push({
        id: `comment:${comment.id}`,
        kind: "comment",
        actorId: comment.authorId,
        title: `${name(comment.authorId)} replied to your post`,
        description: comment.content,
        href: recordLink("posts", post.id, preview),
        createdAt: comment.createdAt,
      });
    }
  }
  for (const reaction of data.reactions || []) {
    if (reaction.actorId === userId) continue;
    const project =
      reaction.kind === "upvote"
        ? data.projects.find((item) => item.id === reaction.targetId)
        : undefined;
    items.push({
      id: `${reaction.kind}:${reaction.targetId}:${reaction.actorId}:${reaction.createdAt}`,
      kind: reaction.kind,
      actorId: reaction.actorId,
      title: `${name(reaction.actorId)} ${reaction.kind === "like" ? "liked your post" : `upvoted ${project?.name || "your project"}`}`,
      description:
        reaction.kind === "like"
          ? "Your update resonated with a builder."
          : "Your project is getting noticed.",
      href:
        reaction.kind === "like"
          ? recordLink("posts", reaction.targetId, preview)
          : recordLink("projects", reaction.targetId, preview),
      createdAt: reaction.createdAt,
    });
  }
  const ship = data.shipping ?? (preview ? previewShip(data) : undefined);
  for (const sprint of ship?.sprints ?? []) {
    if (sprint.status === "invited" && sprint.partnerId === userId)
      items.push({
        id: `sprint:${sprint.id}:invited`,
        kind: "sprint",
        actorId: sprint.ownerId,
        title: `${name(sprint.ownerId)} invited you to a sprint`,
        description: sprint.title,
        href: "/together",
        createdAt: sprint.createdAt,
      });
    else if (
      sprint.status === "active" &&
      sprint.ownerId === userId &&
      sprint.startsOn
    )
      items.push({
        id: `sprint:${sprint.id}:active`,
        kind: "sprint",
        actorId: sprint.partnerId,
        title: `${name(sprint.partnerId)} is in. Your sprint has started`,
        description: sprint.title,
        href: "/together",
        // Day precision is all the record keeps; never place it ahead of now.
        createdAt:
          `${sprint.startsOn}T00:00:00.000Z` > sprint.createdAt
            ? `${sprint.startsOn}T00:00:00.000Z`
            : sprint.createdAt,
      });
  }
  // One entry per shipped goal, however many builders cheered it.
  const cheered = new Map<string, string[]>();
  for (const cheer of ship?.cheers ?? []) {
    if (cheer.userId === userId) continue;
    cheered.set(cheer.goalId, [
      ...(cheered.get(cheer.goalId) ?? []),
      cheer.userId,
    ]);
  }
  for (const goal of ship?.goals ?? []) {
    const fans = cheered.get(goal.id);
    if (goal.userId !== userId || goal.status !== "shipped" || !fans?.length)
      continue;
    items.push({
      id: `cheer:${goal.id}:${fans.length}`,
      kind: "cheer",
      actorId: fans[fans.length - 1],
      title:
        fans.length === 1
          ? `${name(fans[0])} cheered your ship`
          : `${name(fans[fans.length - 1])} and ${fans.length - 1} more cheered your ship`,
      description: goal.text,
      href: "/ship",
      createdAt: goal.doneAt ?? goal.createdAt,
    });
  }
  const swap = data.swap ?? (preview ? previewSwap(data) : undefined);
  for (const review of swap?.reviews ?? []) {
    const request = swap?.requests.find((r) => r.id === review.requestId);
    if (!request) continue;
    if (request.ownerId === userId && review.reviewerId !== userId)
      items.push({
        id: `review:${review.id}`,
        kind: "review",
        actorId: review.reviewerId,
        title: `${name(review.reviewerId)} reviewed ${request.title}`,
        description: review.change,
        href: "/swap?view=requests",
        createdAt: review.createdAt,
        read: !!review.rating,
      });
    else if (
      review.reviewerId === userId &&
      review.rating === "helpful" &&
      review.ratedAt
    )
      items.push({
        id: `helpful:${review.id}`,
        kind: "helpful",
        actorId: request.ownerId,
        title: `${name(request.ownerId)} found your review helpful`,
        description: review.thanks || request.title,
        href: "/swap?view=given",
        createdAt: review.ratedAt,
      });
  }
  return items
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 100);
}
