import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  authenticateWorkspace,
  privateHeaders as headers,
} from "@/lib/server/workspace-http";
import {
  postContentColumns,
  postContent,
  type ContentRow,
} from "./post-content";
import { makePostPage } from "@/lib/post-collection";

const paging = z
  .object({
    sort: z.enum(["recent", "popular"]).default("recent"),
    time: z.iso.datetime({ offset: true }).optional(),
    id: z.uuid().optional(),
    likes: z.coerce
      .number()
      .int()
      .nonnegative()
      .max(Number.MAX_SAFE_INTEGER)
      .default(0),
  })
  .refine((p) => Boolean(p.id) === Boolean(p.time));
export async function postCollection(
  request: NextRequest,
  collection: "bookmarks" | "following",
) {
  const query = paging.safeParse(
    Object.fromEntries(request.nextUrl.searchParams),
  );
  if (!query.success)
    return NextResponse.json(
      { error: "Invalid post cursor." },
      { status: 400, headers },
    );
  try {
    const auth = await authenticateWorkspace();
    if (auth.response) return auth.response;
    const { sort, time, id, likes } = query.data;
    const { data, error } = await auth.client
      .rpc(
        collection === "bookmarks"
          ? "bookmarked_posts_page"
          : "followed_posts_page",
        {
          sort_by: sort,
          before_time: time ?? null,
          before_id: id ?? null,
          before_likes: likes,
        },
      )
      .select(postContentColumns)
      .eq("my_like.user_id", auth.userId)
      .eq("my_bookmark.user_id", auth.userId)
      .order("created_at", { referencedTable: "comments", ascending: true })
      .limit(30, { referencedTable: "comments" });
    if (error) throw error;
    const content = postContent((data ?? []) as unknown as ContentRow[]);
    return NextResponse.json(
      makePostPage(content.posts, content.profiles, content.projects),
      { headers },
    );
  } catch {
    return NextResponse.json(
      { error: "Couldn’t load these posts. Try again." },
      { status: 503, headers },
    );
  }
}
