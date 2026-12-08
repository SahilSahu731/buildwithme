import type { Project, WorkspaceData } from "./types";

export type TrendWindow = "today" | "week";

const span: Record<TrendWindow, number> = {
  today: 86_400_000,
  week: 7 * 86_400_000,
};

export type Trending = {
  project: Project;
  /** Upvotes received inside the window. */
  upvotes: number;
  /** Build-log updates posted inside the window. */
  updates: number;
  score: number;
};

/**
 * Projects ranked by what happened to them in the window: an update counts
 * for three upvotes, likes on that update count once each. Ties, and quiet
 * windows, fall back to all-time upvotes so the list is never empty.
 */
export function trendingProjects(
  data: WorkspaceData,
  window: TrendWindow,
  { now = Date.now(), exclude = new Set<string>() } = {},
): Trending[] {
  const since = now - span[window];
  const inWindow = (at: string) => {
    const time = Date.parse(at);
    return time >= since && time <= now;
  };
  return data.projects
    .filter((project) => !exclude.has(project.ownerId))
    .map((project) => {
      const upvotes = (data.reactions ?? []).filter(
        (r) =>
          r.kind === "upvote" &&
          r.targetId === project.id &&
          inWindow(r.createdAt),
      ).length;
      const posts = data.posts.filter(
        (post) => post.projectId === project.id && inWindow(post.createdAt),
      );
      const likes = posts.reduce((sum, post) => sum + post.likes, 0);
      return {
        project,
        upvotes,
        updates: posts.length,
        score: upvotes + posts.length * 3 + likes,
      };
    })
    .sort((a, b) => b.score - a.score || b.project.upvotes - a.project.upvotes);
}
