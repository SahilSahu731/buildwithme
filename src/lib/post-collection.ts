import type { Post, Profile, Project } from "./types";

export const postPageSize = 20;
export type PostCursor = { likes: number; time: string; id: string };
export type PostPage = {
  posts: Post[];
  profiles: Profile[];
  projects: Project[];
  next: PostCursor | null;
};

export function makePostPage(
  posts: Post[],
  profiles: Profile[],
  projects: Project[],
): PostPage {
  const page = posts.slice(0, postPageSize);
  const last = page.at(-1);
  return {
    posts: page,
    profiles,
    projects,
    next:
      posts.length > postPageSize && last
        ? { likes: last.likes, time: last.createdAt, id: last.id }
        : null,
  };
}
