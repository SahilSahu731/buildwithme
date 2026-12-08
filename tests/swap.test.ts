import { describe, expect, it } from "vitest";
import { makeDemoData, DEMO_USER_ID } from "@/lib/demo-data";
import { applyDemoMutation } from "@/lib/demo-reducer";
import { getNotifications } from "@/lib/notifications";
import {
  REVIEWS_PER_REQUEST,
  emptySwap,
  isSharpEye,
  previewSwap,
  reviewQueue,
  sharpEyes,
  swapActionSchema,
  swapCredits,
  unratedReviews,
  type SwapAction,
} from "@/lib/swap";
import { workspaceSchema } from "@/lib/validation";
import type { WorkspaceData } from "@/lib/types";

const NOW = "2026-12-09T10:00:00.000Z";
let seq = 0;
const act = (data: WorkspaceData, actor: string, change: SwapAction) =>
  applyDemoMutation(
    data,
    actor,
    { action: "swap", change },
    `id-${++seq}`,
    NOW,
  );
const fresh = (): WorkspaceData => ({ ...makeDemoData(), swap: emptySwap });
const ask = (title = "Folio"): SwapAction => ({
  type: "request",
  title,
  url: "https://example.com/app",
  ask: "Can you sign up and publish a page in five minutes?",
  focus: "onboarding",
});
const review = (requestId: string): SwapAction => ({
  type: "review",
  requestId,
  expected: "A template picker before anything else.",
  stuck: "The cover image step rejected my file without saying why.",
  change: "Make the cover image optional and say the size.",
  verdict: "maybe",
  minutes: 12,
});

describe("feedback swap", () => {
  it("makes the first request free and the next cost two helpful reviews", () => {
    let data = act(fresh(), "maya", ask());
    const first = previewSwap(data).requests[0];
    expect(first).toMatchObject({ ownerId: "maya", status: "open" });
    expect(() => act(data, "maya", ask("Again"))).toThrow(/already have/);
    data = act(data, "maya", { type: "closeRequest", requestId: first.id });
    expect(swapCredits(previewSwap(data), "maya")).toMatchObject({
      canRequest: false,
      needed: 2,
    });
    expect(() => act(data, "maya", ask("Again"))).toThrow(
      /Review 2 more products/,
    );
    // Earn two credits by reviewing others.
    data = act(data, "arjun", ask("Shiplog"));
    data = act(data, "nina", ask("tiny/ui"));
    const requests = previewSwap(data).requests;
    const a = requests.find((r) => r.ownerId === "arjun")!;
    const b = requests.find((r) => r.ownerId === "nina")!;
    data = act(data, "maya", review(a.id));
    data = act(data, "maya", review(b.id));
    expect(swapCredits(previewSwap(data), "maya").canRequest).toBe(true);
    // An unhelpful rating takes a credit back.
    const mine = previewSwap(data).reviews.find(
      (r) => r.reviewerId === "maya" && r.requestId === a.id,
    )!;
    data = act(data, "arjun", {
      type: "rate",
      reviewId: mine.id,
      helpful: false,
    });
    expect(swapCredits(previewSwap(data), "maya")).toMatchObject({
      balance: 1,
      canRequest: false,
    });
  });

  it("guards reviews: not your own, once each, three at most", () => {
    let data = act(fresh(), "maya", ask());
    const id = previewSwap(data).requests[0].id;
    expect(() => act(data, "maya", review(id))).toThrow(/someone else/);
    data = act(data, "arjun", review(id));
    expect(() => act(data, "arjun", review(id))).toThrow(/already reviewed/);
    data = act(data, "nina", review(id));
    data = act(data, "leo", review(id));
    const request = previewSwap(data).requests[0];
    expect(request).toMatchObject({
      reviewCount: REVIEWS_PER_REQUEST,
      status: "closed",
      closedAt: NOW,
    });
    expect(() => act(data, "sophie", review(id))).toThrow(/closed/);
  });

  it("lets only the maker rate, once, and builds reputation", () => {
    let data = act(fresh(), "maya", ask());
    const id = previewSwap(data).requests[0].id;
    data = act(data, "arjun", review(id));
    const reviewId = previewSwap(data).reviews[0].id;
    expect(unratedReviews(previewSwap(data), "maya")).toHaveLength(1);
    expect(() =>
      act(data, "arjun", { type: "rate", reviewId, helpful: true }),
    ).toThrow(/Only the maker/);
    data = act(data, "maya", {
      type: "rate",
      reviewId,
      helpful: true,
      thanks: "  Fixed it today!  ",
    });
    const rated = previewSwap(data).reviews[0];
    expect(rated).toMatchObject({
      rating: "helpful",
      thanks: "Fixed it today!",
    });
    expect(unratedReviews(previewSwap(data), "maya")).toHaveLength(0);
    expect(() =>
      act(data, "maya", { type: "rate", reviewId, helpful: false }),
    ).toThrow(/already rated/);
    expect(sharpEyes(previewSwap(data))[0]).toMatchObject({
      userId: "arjun",
      given: 1,
      helpful: 1,
    });
  });

  it("orders the queue by fewest reviews, then longest waiting", () => {
    const state = previewSwap(makeDemoData());
    const queue = reviewQueue(state, DEMO_USER_ID);
    expect(queue.length).toBeGreaterThan(0);
    expect(queue.every((r) => r.ownerId !== DEMO_USER_ID)).toBe(true);
    for (let i = 1; i < queue.length; i++)
      expect(queue[i].reviewCount).toBeGreaterThanOrEqual(
        queue[i - 1].reviewCount,
      );
    // Blocking a maker hides their request.
    const owner = queue[0].ownerId;
    expect(
      reviewQueue(state, DEMO_USER_ID, new Set([owner])).some(
        (r) => r.ownerId === owner,
      ),
    ).toBe(false);
  });

  it("validates actions and seeds a believable preview", () => {
    expect(
      swapActionSchema.safeParse({ ...ask(), url: "javascript:alert(1)" })
        .success,
    ).toBe(false);
    expect(
      swapActionSchema.safeParse({ ...review("x"), stuck: "meh" }).success,
    ).toBe(false);
    const data = makeDemoData();
    const state = previewSwap(data);
    expect(workspaceSchema.safeParse({ ...data, swap: state }).success).toBe(
      true,
    );
    expect(unratedReviews(state, DEMO_USER_ID).length).toBeGreaterThan(0);
    expect(swapCredits(state, DEMO_USER_ID).open).toBe(1);
    expect(
      isSharpEye({ userId: "x", given: 4, helpful: 3, unhelpful: 1 }),
    ).toBe(true);
    expect(
      isSharpEye({ userId: "x", given: 4, helpful: 2, unhelpful: 0 }),
    ).toBe(false);
  });

  it("notifies makers of reviews and reviewers of helpful ratings", () => {
    let data = act(fresh(), DEMO_USER_ID, ask());
    const id = previewSwap(data).requests[0].id;
    data = act(data, "maya", review(id));
    const reviewId = previewSwap(data).reviews[0].id;
    const forMaker = getNotifications(data, DEMO_USER_ID).find(
      (n) => n.kind === "review",
    );
    expect(forMaker).toMatchObject({
      href: "/swap?view=requests",
      read: false,
    });
    data = act(data, DEMO_USER_ID, {
      type: "rate",
      reviewId,
      helpful: true,
      thanks: "Shipping your fix",
    });
    expect(
      getNotifications(data, DEMO_USER_ID).find((n) => n.kind === "review")
        ?.read,
    ).toBe(true);
    expect(
      getNotifications(data, "maya").find((n) => n.kind === "helpful"),
    ).toMatchObject({ description: "Shipping your fix" });
  });
});
