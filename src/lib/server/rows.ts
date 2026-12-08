import type { Conversation, Post, Profile, Project } from "@/lib/types";

export type ProfileRow = {
  id: string;
  username: string;
  name: string;
  role: string;
  bio: string;
  location: string;
  avatar_url: string | null;
  skills: string[];
  looking_for: string[];
  availability: string;
  website: string | null;
  github: string | null;
};
export type CommentRow = {
  id: string;
  author_id: string;
  content: string;
  created_at: string;
};
export type PostRow = {
  id: string;
  author_id: string;
  content: string;
  kind: "update" | "launch" | "looking";
  project_id: string | null;
  created_at: string;
  post_likes: { count: number }[];
  comments: CommentRow[];
  author: ProfileRow;
};
export type ProjectRow = {
  id: string;
  owner_id: string;
  name: string;
  tagline: string;
  description: string;
  url: string | null;
  category: string;
  tags: string[];
  cover: Project["cover"];
  stage: string;
  project_upvotes: { count: number }[];
  owner: ProfileRow;
};
export function profileFromRow(p: ProfileRow): Profile {
  return {
    id: p.id,
    name: p.name,
    username: p.username,
    role: p.role,
    bio: p.bio,
    location: p.location,
    avatar: p.avatar_url || "",
    skills: p.skills,
    lookingFor: p.looking_for,
    availability: p.availability === "open" ? "open" : "busy",
    website: p.website || "",
    github: p.github || "",
  };
}
export function postFromRow(
  p: PostRow,
  liked: boolean,
  bookmarked: boolean,
): Post {
  return {
    id: p.id,
    authorId: p.author_id,
    content: p.content,
    kind: p.kind,
    projectId: p.project_id || undefined,
    createdAt: p.created_at,
    likes: p.post_likes[0]?.count || 0,
    liked,
    bookmarked,
    comments: p.comments
      .sort((a, b) => a.created_at.localeCompare(b.created_at))
      .map((c) => ({
        id: c.id,
        authorId: c.author_id,
        content: c.content,
        createdAt: c.created_at,
      })),
  };
}
export function projectFromRow(p: ProjectRow, upvoted: boolean): Project {
  return {
    id: p.id,
    ownerId: p.owner_id,
    name: p.name,
    tagline: p.tagline,
    description: p.description,
    url: p.url || "",
    category: p.category,
    tags: p.tags,
    cover: p.cover,
    stage:
      {
        idea: "Idea",
        building: "Building",
        beta: "Beta",
        launched: "Launched",
      }[p.stage] || "Building",
    upvotes: p.project_upvotes[0]?.count || 0,
    upvoted,
  };
}

export type ConversationRow = {
  id: string;
  conversation_members: { user_id: string }[];
  messages: {
    id: string;
    sender_id: string;
    content: string;
    created_at: string;
    read_at: string | null;
  }[];
};

export function conversationFromRow(c: ConversationRow): Conversation {
  return {
    id: c.id,
    memberIds: c.conversation_members.map((m) => m.user_id),
    messages: [...c.messages]
      .sort((a, b) => a.created_at.localeCompare(b.created_at))
      .map((m) => ({
        id: m.id,
        senderId: m.sender_id,
        content: m.content,
        createdAt: m.created_at,
        readAt: m.read_at || undefined,
      })),
  };
}
