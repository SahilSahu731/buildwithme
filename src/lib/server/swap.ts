import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { SwapAction, SwapState } from "@/lib/swap";
import { liveIdentifier } from "./recruiting";

export async function runSwapAction(
  client: SupabaseClient,
  change: SwapAction,
) {
  const ids = [
    "requestId" in change ? change.requestId : undefined,
    "reviewId" in change ? change.reviewId : undefined,
    "projectId" in change ? change.projectId : undefined,
  ].filter((value): value is string => !!value);
  if (ids.some((value) => !liveIdentifier.test(value)))
    throw new Error("Invalid record identifier.");
  const result = await (() => {
    switch (change.type) {
      case "request":
        return client.rpc("create_swap_request", {
          req_title: change.title,
          req_url: change.url,
          req_ask: change.ask,
          req_focus: change.focus,
          project: change.projectId ?? null,
        });
      case "closeRequest":
        return client.rpc("close_swap_request", { target: change.requestId });
      case "review":
        return client.rpc("submit_swap_review", {
          target: change.requestId,
          r_expected: change.expected,
          r_stuck: change.stuck,
          r_change: change.change,
          r_verdict: change.verdict,
          r_minutes: change.minutes,
        });
      case "rate":
        return client.rpc("rate_swap_review", {
          target: change.reviewId,
          is_helpful: change.helpful,
          thanks_note: change.thanks || null,
        });
    }
  })();
  if (result.error) {
    if (result.error.code === "P0001")
      throw new Error("You're moving fast. Please wait a minute.");
    // The database's own messages for these codes are written for people.
    if (result.error.code === "22023" || result.error.code === "42501")
      throw new Error(result.error.message);
    throw new Error("Could not save that. Please try again.");
  }
}

type RequestRow = {
  id: string;
  owner_id: string;
  project_id: string | null;
  title: string;
  url: string;
  ask: string;
  focus: SwapState["requests"][number]["focus"];
  status: "open" | "closed";
  review_count: number;
  created_at: string;
  closed_at: string | null;
};
type ReviewRow = {
  id: string;
  request_id: string;
  reviewer_id: string;
  expected: string;
  stuck: string;
  change: string;
  verdict: SwapState["reviews"][number]["verdict"];
  minutes: number;
  rating: "helpful" | "unhelpful" | null;
  thanks: string | null;
  created_at: string;
  rated_at: string | null;
};
type ReputationRow = {
  user_id: string;
  given: number;
  helpful: number;
  unhelpful: number;
};

/**
 * Open requests, your own requests, the reviews you can see (yours, and
 * those on your requests) and everyone's review counts.
 */
export async function loadSwap(
  client: SupabaseClient,
  userId: string,
): Promise<SwapState> {
  const [requests, reviews, reputation] = await Promise.all([
    client
      .from("swap_requests")
      .select("*")
      .or(`status.eq.open,owner_id.eq.${userId}`)
      .order("created_at", { ascending: false })
      .limit(300),
    // Row security already limits this to reviews you wrote or received.
    client
      .from("swap_reviews")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(500),
    client.rpc("swap_reputation"),
  ]);
  if (requests.error || reviews.error || reputation.error)
    throw new Error(
      "Feedback swap is unavailable. Check that the database migration has been applied.",
    );
  const requestRows = requests.data as RequestRow[];
  const reviewRows = reviews.data as ReviewRow[];
  // Requests you reviewed may have closed since; load them for context.
  const known = new Set(requestRows.map((r) => r.id));
  const missing = [
    ...new Set(
      reviewRows.map((r) => r.request_id).filter((id) => !known.has(id)),
    ),
  ];
  if (missing.length) {
    const extra = await client
      .from("swap_requests")
      .select("*")
      .in("id", missing.slice(0, 200));
    if (extra.error) throw new Error("Could not load reviewed requests.");
    requestRows.push(...(extra.data as RequestRow[]));
  }
  return {
    requests: requestRows.map((r) => ({
      id: r.id,
      ownerId: r.owner_id,
      projectId: r.project_id,
      title: r.title,
      url: r.url,
      ask: r.ask,
      focus: r.focus,
      status: r.status,
      reviewCount: r.review_count,
      createdAt: r.created_at,
      closedAt: r.closed_at,
    })),
    reviews: reviewRows.map((r) => ({
      id: r.id,
      requestId: r.request_id,
      reviewerId: r.reviewer_id,
      expected: r.expected,
      stuck: r.stuck,
      change: r.change,
      verdict: r.verdict,
      minutes: r.minutes,
      rating: r.rating,
      thanks: r.thanks,
      createdAt: r.created_at,
      ratedAt: r.rated_at,
    })),
    reputation: (reputation.data as ReputationRow[]).map((r) => ({
      userId: r.user_id,
      given: Number(r.given),
      helpful: Number(r.helpful),
      unhelpful: Number(r.unhelpful),
    })),
  };
}
