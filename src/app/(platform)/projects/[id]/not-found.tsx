"use client";
import { useEffect } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useWorkspace } from "@/components/providers/workspace-provider";
import { recordLink } from "@/lib/public-links";

export default function MissingProject() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data, demo, loading } = useWorkspace();
  const localProject = demo && data.projects.some((p) => p.id === id);
  useEffect(() => {
    // Older preview links did not identify browser-local UUIDs in the URL.
    if (!loading && localProject)
      router.replace(recordLink("projects", id, true));
  }, [id, localProject, loading, router]);
  return (
    <section className="mx-auto max-w-180 py-12">
      <h1 className="text-4xl font-medium tracking-[-0.03em]">
        Project unavailable
      </h1>
      <p className="my-3 text-muted">
        {localProject
          ? "Opening the project saved in this browser…"
          : "This project could not be found."}
      </p>
      <Link className="text-brand-text" href="/explore">
        Explore projects
      </Link>
    </section>
  );
}
