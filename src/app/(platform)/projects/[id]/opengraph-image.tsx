import { makeDemoData } from "@/lib/demo-data";
import { supabaseConfigured } from "@/lib/env";
import { liveIdentifier, publicProject } from "@/lib/server/recruiting";
import { shareCard } from "@/lib/server/share-card";

export const alt = "Project on BuildWithMe";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export default async function Image({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const project =
    makeDemoData().projects.find((p) => p.id === id) ??
    (supabaseConfigured && liveIdentifier.test(id)
      ? await publicProject(id)
      : null);
  return shareCard(
    project?.name ?? "BuildWithMe",
    project?.tagline ?? "Projects from the builder community.",
    "Project",
  );
}
