"use client";

import { Select } from "@/components/ui/select";
import { useState } from "react";
import { ProfilePreview } from "@/components/ui/profile-preview";
import type { Profile } from "@/lib/types";
import { PostCollection } from "./post-collection";
import { PageHeader } from "@/components/ui/page";

export function SavedPosts() {
  const [profile, setProfile] = useState<Profile>();
  const [sort, setSort] = useState("recent");
  return (
    <section className="mx-auto max-w-160" aria-labelledby="saved-heading">
      <PageHeader
        id="saved-heading"
        eyebrow="Saved"
        title="Saved"
        faint="posts."
        description="Your private collection of builder updates. Only you can see it."
        actions={
          <Select
            look="soft"
            aria-label="Sort saved posts"
            value={sort}
            onChange={setSort}
            options={[
              { value: "recent", label: "Latest" },
              { value: "popular", label: "Most liked" },
            ]}
          />
        }
      />
      <PostCollection
        key={sort}
        collection="bookmarks"
        sort={sort}
        onProfile={setProfile}
      />
      <ProfilePreview profile={profile} onClose={() => setProfile(undefined)} />
    </section>
  );
}
