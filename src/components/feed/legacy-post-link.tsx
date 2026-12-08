"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useWorkspace } from "@/components/providers/workspace-provider";
import { recordLink } from "@/lib/public-links";

export function LegacyPostLink() {
  const router = useRouter();
  const { data, demo, loading } = useWorkspace();
  useEffect(() => {
    if (loading) return;
    function openSharedPost() {
      const id = /^#post-([a-zA-Z0-9_-]{1,100})$/.exec(
        window.location.hash,
      )?.[1];
      if (id)
        router.replace(
          recordLink("posts", id, demo && data.posts.some((p) => p.id === id)),
        );
    }
    openSharedPost();
    window.addEventListener("hashchange", openSharedPost);
    return () => window.removeEventListener("hashchange", openSharedPost);
  }, [router, loading, demo, data.posts]);
  return null;
}
