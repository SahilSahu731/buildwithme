import "server-only";
import type { Post, Profile, Project } from "@/lib/types";
import {
  postFromRow,
  profileFromRow,
  projectFromRow,
  type PostRow,
  type ProfileRow,
  type ProjectRow,
} from "./rows";

export const postContentColumns =
  "*,post_likes(count),my_like:post_likes(user_id),my_bookmark:bookmarks(user_id),author:profiles!posts_author_id_fkey!inner(*),comments(*,author:profiles!comments_author_id_fkey(*)),project:projects!posts_project_id_fkey(*,project_upvotes(count))";
export type ContentRow = PostRow & {
  my_like: { user_id: string }[];
  my_bookmark: { user_id: string }[];
  project: ProjectRow | null;
  comments: (PostRow["comments"][number] & { author: ProfileRow | null })[];
};
export function postContent(rows: ContentRow[]): {
  posts: Post[];
  profiles: Profile[];
  projects: Project[];
} {
  const profiles = new Map<string, ProfileRow>();
  for (const row of rows) {
    if (row.author) profiles.set(row.author.id, row.author);
    for (const comment of row.comments)
      if (comment.author) profiles.set(comment.author.id, comment.author);
  }
  return {
    posts: rows.map((row) =>
      postFromRow(row, row.my_like.length > 0, row.my_bookmark.length > 0),
    ),
    profiles: [...profiles.values()].map(profileFromRow),
    projects: rows.flatMap((row) =>
      row.project ? [projectFromRow(row.project, false)] : [],
    ),
  };
}
