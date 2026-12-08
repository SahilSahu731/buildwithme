import type { Project, WorkspaceData } from "./types";
export type PortfolioProject = Pick<
  Project,
  "id" | "name" | "category" | "tagline"
> & { credit: string };
export type PortfolioPage = { projects: PortfolioProject[]; hasNext: boolean };
export const portfolioPageSize = 12;
export function previewPortfolio(
  data: WorkspaceData,
  builder: string,
  page: number,
): PortfolioPage {
  const roles = new Map(
    (data.recruiting?.members ?? [])
      .filter((m) => m.userId === builder)
      .map((m) => [m.projectId, m.title]),
  );
  const start = (page - 1) * portfolioPageSize;
  const items = data.projects
    .flatMap((p) =>
      p.ownerId === builder || roles.has(p.id)
        ? [
            {
              id: p.id,
              name: p.name,
              category: p.category,
              tagline: p.tagline,
              credit: p.ownerId === builder ? "Maker" : roles.get(p.id)!,
            },
          ]
        : [],
    )
    .slice(start, start + portfolioPageSize + 1);
  return {
    projects: items.slice(0, portfolioPageSize),
    hasNext: items.length > portfolioPageSize,
  };
}
