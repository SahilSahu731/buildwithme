import { z } from "zod";
import type { WorkspaceData } from "./types";
import { DEMO_USER_ID } from "./demo-data";

/*
 * Feedback swap: honest eyes on what you built.
 *
 * A builder asks one specific question about their product. Other builders
 * use it and answer in a short structured review: what they expected, where
 * they got stuck, what they would change first. Reviewing earns credits;
 * asking spends them, so everyone gives before they take. Makers rate each
 * review, and only reviews rated helpful keep their credit, which keeps the
 * quality honest. Reviews stay between the maker and the reviewer; only the
 * counts are public.
 */

const id = z.string().min(1).max(100);
const httpUrl = z
  .url()
  .max(2048)
  .refine((u) => /^https?:\/\//i.test(u), "Use an http or https link.");

/** Reviews a request collects before it closes on its own. */
export const REVIEWS_PER_REQUEST = 3;
/** Credits each request costs after your first, which is free. */
export const REQUEST_COST = 2;
/** Requests you can have open at once. */
export const OPEN_REQUEST_LIMIT = 1;

export const swapFocuses = [
  "first-impression",
  "onboarding",
  "landing-page",
  "pricing",
  "usability",
] as const;
export type SwapFocus = (typeof swapFocuses)[number];
export const focusLabels: Record<SwapFocus, string> = {
  "first-impression": "First impression",
  onboarding: "Onboarding",
  "landing-page": "Landing page",
  pricing: "Pricing",
  usability: "Usability",
};
export const focusHints: Record<SwapFocus, string> = {
  "first-impression": "Land on it cold. What is it, and is it for you?",
  onboarding: "Sign up and try to reach the first useful moment.",
  "landing-page": "Read the page. Would you sign up, and why not?",
  pricing: "Look at the plans. What would you pay, if anything?",
  usability: "Do the main task. Where did you hesitate?",
};

export const verdicts = ["yes", "maybe", "no"] as const;
export type Verdict = (typeof verdicts)[number];
export const verdictLabels: Record<Verdict, string> = {
  yes: "I'd use it",
  maybe: "Maybe, if…",
  no: "Not for me",
};

export const reviewLimits = {
  expected: [20, 600],
  stuck: [30, 1000],
  change: [20, 600],
} as const;
const text = (min: number, max: number) => z.string().trim().min(min).max(max);

export const swapActionSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("request"),
    title: text(2, 60),
    url: httpUrl,
    ask: text(10, 280),
    focus: z.enum(swapFocuses),
    projectId: id.optional(),
  }),
  z.object({ type: z.literal("closeRequest"), requestId: id }),
  z.object({
    type: z.literal("review"),
    requestId: id,
    expected: text(...reviewLimits.expected),
    stuck: text(...reviewLimits.stuck),
    change: text(...reviewLimits.change),
    verdict: z.enum(verdicts),
    minutes: z.number().int().min(1).max(120),
  }),
  z.object({
    type: z.literal("rate"),
    reviewId: id,
    helpful: z.boolean(),
    thanks: z.string().trim().max(280).optional(),
  }),
]);
export type SwapAction = z.infer<typeof swapActionSchema>;

const stamp = z.iso.datetime({ offset: true });
const requestSchema = z.object({
  id,
  ownerId: id,
  projectId: id.nullable(),
  title: text(2, 60),
  url: z.string().max(2048),
  ask: text(10, 280),
  focus: z.enum(swapFocuses),
  status: z.enum(["open", "closed"]),
  reviewCount: z.number().int().min(0).max(REVIEWS_PER_REQUEST),
  createdAt: stamp,
  closedAt: stamp.nullable(),
});
const reviewSchema = z.object({
  id,
  requestId: id,
  reviewerId: id,
  expected: z.string().max(600),
  stuck: z.string().max(1000),
  change: z.string().max(600),
  verdict: z.enum(verdicts),
  minutes: z.number().int().min(1).max(120),
  rating: z.enum(["helpful", "unhelpful"]).nullable(),
  thanks: z.string().max(280).nullable(),
  createdAt: stamp,
  ratedAt: stamp.nullable(),
});
const reputationSchema = z.object({
  userId: id,
  given: z.number().int().min(0),
  helpful: z.number().int().min(0),
  unhelpful: z.number().int().min(0),
});
export const swapStateSchema = z.object({
  requests: z.array(requestSchema).max(1000),
  reviews: z.array(reviewSchema).max(3000),
  reputation: z.array(reputationSchema).max(1000),
});
export type SwapState = z.infer<typeof swapStateSchema>;
export type SwapRequest = SwapState["requests"][number];
export type SwapReview = SwapState["reviews"][number];
export type Reputation = SwapState["reputation"][number];

export const emptySwap: SwapState = {
  requests: [],
  reviews: [],
  reputation: [],
};

export function previewSwap(data: WorkspaceData): SwapState {
  return data.swap ?? seedSwap(data);
}

/**
 * Your credit balance. Every review you give earns one, unless the maker rated
 * it not helpful. Your first request is free; each one after costs two.
 */
export function swapCredits(state: SwapState, userId: string) {
  const given = state.reviews.filter((r) => r.reviewerId === userId);
  const earned = given.filter((r) => r.rating !== "unhelpful").length;
  const mine = state.requests.filter((r) => r.ownerId === userId);
  const spent = Math.max(0, mine.length - 1) * REQUEST_COST;
  const balance = earned - spent;
  const open = mine.filter((r) => r.status === "open").length;
  return {
    balance,
    earned,
    firstFree: mine.length === 0,
    open,
    canRequest:
      open < OPEN_REQUEST_LIMIT &&
      (mine.length === 0 || balance >= REQUEST_COST),
    /** Reviews still to give before you can ask again. */
    needed:
      mine.length === 0 ? 0 : Math.max(0, REQUEST_COST - Math.max(0, balance)),
  };
}

const emptyRep = (userId: string): Reputation => ({
  userId,
  given: 0,
  helpful: 0,
  unhelpful: 0,
});
export function reputationOf(state: SwapState, userId: string) {
  return state.reputation.find((r) => r.userId === userId) ?? emptyRep(userId);
}
/** A reviewer makers keep finding useful: three helpful, mostly helpful. */
export function isSharpEye(rep: Reputation) {
  return rep.helpful >= 3 && rep.helpful >= rep.unhelpful * 3;
}
/** Reviewers ranked by helpful reviews, then by how rarely they miss. */
export function sharpEyes(state: SwapState) {
  return [...state.reputation]
    .filter((r) => r.helpful > 0)
    .sort(
      (a, b) =>
        b.helpful - a.helpful || a.unhelpful - b.unhelpful || b.given - a.given,
    );
}

/**
 * Requests you can review: open, not yours, not yet reviewed by you, and not
 * full. The ones waiting longest with the fewest reviews come first.
 */
export function reviewQueue(
  state: SwapState,
  userId: string,
  blocked: ReadonlySet<string> = new Set(),
) {
  const reviewed = new Set(
    state.reviews
      .filter((r) => r.reviewerId === userId)
      .map((r) => r.requestId),
  );
  return state.requests
    .filter(
      (r) =>
        r.status === "open" &&
        r.ownerId !== userId &&
        !blocked.has(r.ownerId) &&
        !reviewed.has(r.id) &&
        r.reviewCount < REVIEWS_PER_REQUEST,
    )
    .sort(
      (a, b) =>
        a.reviewCount - b.reviewCount || a.createdAt.localeCompare(b.createdAt),
    );
}

export function reviewsFor(state: SwapState, requestId: string) {
  return state.reviews
    .filter((r) => r.requestId === requestId)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

/** Reviews on your requests that you haven't rated yet. */
export function unratedReviews(state: SwapState, userId: string) {
  const mine = new Set(
    state.requests.filter((r) => r.ownerId === userId).map((r) => r.id),
  );
  return state.reviews.filter((r) => mine.has(r.requestId) && !r.rating);
}

/** Counts every reviewer's record from the reviews themselves (preview only). */
export function tallyReputation(reviews: SwapReview[]): Reputation[] {
  const map = new Map<string, Reputation>();
  for (const review of reviews) {
    const rep = map.get(review.reviewerId) ?? emptyRep(review.reviewerId);
    rep.given++;
    if (review.rating === "helpful") rep.helpful++;
    if (review.rating === "unhelpful") rep.unhelpful++;
    map.set(review.reviewerId, rep);
  }
  return [...map.values()];
}

function blockedBetween(data: WorkspaceData, a: string, b: string) {
  const blocked = data.safety?.blocked ?? [];
  return a !== b && blocked.some((x) => x.id === a || x.id === b);
}

/** Apply a swap action to preview data. Mirrors the database rules. */
export function applySwapAction(
  data: WorkspaceData,
  actor: string,
  change: SwapAction,
  newId: string,
  now: string,
): WorkspaceData {
  const state = previewSwap(data);
  const save = (next: Omit<SwapState, "reputation">): WorkspaceData => ({
    ...data,
    swap: { ...next, reputation: tallyReputation(next.reviews) },
  });
  switch (change.type) {
    case "request": {
      const credits = swapCredits(state, actor);
      if (credits.open >= OPEN_REQUEST_LIMIT)
        throw new Error(
          "You already have a request open. Close it or wait for its reviews.",
        );
      if (!credits.canRequest)
        throw new Error(
          `Review ${credits.needed} more ${credits.needed === 1 ? "product" : "products"} to earn your next request.`,
        );
      if (
        change.projectId &&
        !data.projects.some(
          (p) =>
            p.id === change.projectId &&
            (p.ownerId === actor || data.teamProjectIds?.includes(p.id)),
        )
      )
        throw new Error("Pick one of your own projects.");
      return save({
        ...state,
        requests: [
          {
            id: newId,
            ownerId: actor,
            projectId: change.projectId ?? null,
            title: change.title.trim(),
            url: change.url,
            ask: change.ask.trim(),
            focus: change.focus,
            status: "open",
            reviewCount: 0,
            createdAt: now,
            closedAt: null,
          },
          ...state.requests,
        ],
      });
    }
    case "closeRequest": {
      const request = state.requests.find((r) => r.id === change.requestId);
      if (!request || request.ownerId !== actor || request.status !== "open")
        throw new Error("This request is already closed.");
      return save({
        ...state,
        requests: state.requests.map((r) =>
          r.id === request.id ? { ...r, status: "closed", closedAt: now } : r,
        ),
      });
    }
    case "review": {
      const request = state.requests.find((r) => r.id === change.requestId);
      if (!request || request.status !== "open")
        throw new Error("This request has closed. Pick another one.");
      if (request.ownerId === actor)
        throw new Error("Swap with someone else. You can't review your own.");
      if (blockedBetween(data, actor, request.ownerId))
        throw new Error("This request isn't available.");
      if (
        state.reviews.some(
          (r) => r.requestId === request.id && r.reviewerId === actor,
        )
      )
        throw new Error("You already reviewed this one.");
      if (request.reviewCount >= REVIEWS_PER_REQUEST)
        throw new Error("This request has all its reviews. Pick another one.");
      const count = request.reviewCount + 1;
      const full = count >= REVIEWS_PER_REQUEST;
      return save({
        ...state,
        requests: state.requests.map((r) =>
          r.id === request.id
            ? {
                ...r,
                reviewCount: count,
                status: full ? "closed" : r.status,
                closedAt: full ? now : r.closedAt,
              }
            : r,
        ),
        reviews: [
          ...state.reviews,
          {
            id: newId,
            requestId: request.id,
            reviewerId: actor,
            expected: change.expected.trim(),
            stuck: change.stuck.trim(),
            change: change.change.trim(),
            verdict: change.verdict,
            minutes: change.minutes,
            rating: null,
            thanks: null,
            createdAt: now,
            ratedAt: null,
          },
        ],
      });
    }
    case "rate": {
      const review = state.reviews.find((r) => r.id === change.reviewId);
      const request = review
        ? state.requests.find((r) => r.id === review.requestId)
        : undefined;
      if (!review || !request || request.ownerId !== actor)
        throw new Error("Only the maker can rate a review.");
      if (review.rating) throw new Error("You already rated this review.");
      return save({
        ...state,
        reviews: state.reviews.map((r) =>
          r.id === review.id
            ? {
                ...r,
                rating: change.helpful ? "helpful" : "unhelpful",
                thanks: change.thanks?.trim() || null,
                ratedAt: now,
              }
            : r,
        ),
      });
    }
  }
}

/** A lively few days of swapping for the local preview. */
function seedSwap(data: WorkspaceData): SwapState {
  const has = (id: string) => data.profiles.some((p) => p.id === id);
  const project = (id: string) =>
    data.projects.some((p) => p.id === id) ? id : null;
  const me = has(DEMO_USER_ID) ? DEMO_USER_ID : undefined;
  // Seeded times are whole hours in the past, so previews stay stable.
  const hour = Math.floor(Date.now() / 3_600_000) * 3_600_000;
  const ago = (hours: number) =>
    new Date(hour - hours * 3_600_000).toISOString();
  const requests: SwapRequest[] = [];
  const reviews: SwapReview[] = [];
  const ask = (
    ownerId: string,
    hours: number,
    fields: Pick<SwapRequest, "title" | "ask" | "focus"> & {
      projectId?: string;
      closed?: number;
    },
  ) => {
    if (!has(ownerId)) return;
    requests.push({
      id: `swap-${ownerId}-${requests.length}`,
      ownerId,
      projectId: fields.projectId ? project(fields.projectId) : null,
      title: fields.title,
      url: "https://example.com",
      ask: fields.ask,
      focus: fields.focus,
      status: fields.closed === undefined ? "open" : "closed",
      reviewCount: 0,
      createdAt: ago(hours),
      closedAt: fields.closed === undefined ? null : ago(fields.closed),
    });
    return requests[requests.length - 1].id;
  };
  const review = (
    requestId: string | undefined,
    reviewerId: string,
    hours: number,
    fields: Pick<
      SwapReview,
      "expected" | "stuck" | "change" | "verdict" | "minutes"
    > & { rating?: SwapReview["rating"]; thanks?: string; rated?: number },
  ) => {
    const request = requests.find((r) => r.id === requestId);
    if (!request || !has(reviewerId)) return;
    request.reviewCount++;
    reviews.push({
      id: `review-${reviewerId}-${reviews.length}`,
      requestId: request.id,
      reviewerId,
      expected: fields.expected,
      stuck: fields.stuck,
      change: fields.change,
      verdict: fields.verdict,
      minutes: fields.minutes,
      rating: fields.rating ?? null,
      thanks: fields.thanks ?? null,
      createdAt: ago(hours),
      ratedAt: fields.rating ? ago(fields.rated ?? hours - 1) : null,
    });
  };

  // Last week: Folio's onboarding got three reviews, all useful.
  const folio = ask("maya", 140, {
    title: "Folio",
    projectId: "folio",
    focus: "onboarding",
    ask: "Can you get from sign-up to a published portfolio without help? Where did you pause?",
    closed: 90,
  });
  review(folio, "arjun", 130, {
    expected:
      "A template picker first, then upload. That's how most portfolio tools start, so I came in expecting to choose a look.",
    stuck:
      "The upload step asked for a cover image before I had any projects. I didn't know what size it wanted and the error only said 'invalid file'.",
    change:
      "Let me skip the cover image and add it later. Say the size up front.",
    verdict: "yes",
    minutes: 15,
    rating: "helpful",
    thanks: "The cover image step is gone now. Completions went up a lot.",
  });
  review(folio, "nina", 118, {
    expected:
      "Something that looks good on mobile out of the box, since that's where people will open my link.",
    stuck:
      "Preview on mobile was hidden behind a tiny icon. I published, then found my images were cropped badly on a phone.",
    change:
      "Show the mobile preview side by side with desktop before publishing.",
    verdict: "maybe",
    minutes: 12,
    rating: "helpful",
  });
  if (me)
    review(folio, me, 96, {
      expected:
        "To publish in under five minutes. The landing page promises 'live in minutes'.",
      stuck:
        "Custom domain setup was the last step and it asked for DNS records with no explanation. I gave up and used the default link.",
      change:
        "Make the custom domain optional and move it after publishing, with a short guide for each registrar.",
      verdict: "yes",
      minutes: 20,
      rating: "helpful",
      thanks:
        "This one changed my roadmap. Domains now come after publish, with guides. Thank you!",
      rated: 80,
    });

  const daylight = ask("james", 200, {
    title: "Daylight",
    projectId: "daylight",
    focus: "usability",
    ask: "Plan tomorrow in Daylight. Does blocking focus time feel faster than your calendar?",
    closed: 150,
  });
  review(daylight, "arjun", 190, {
    expected:
      "Drag to create a focus block, like in a calendar, and see it next to my meetings.",
    stuck:
      "Dragging created a block but snapped it to the hour, so 25-minute sessions were impossible. Meetings didn't import, so I planned around nothing.",
    change: "Snap to 15 minutes and import today's meetings read-only.",
    verdict: "yes",
    minutes: 16,
    rating: "helpful",
    thanks: "15-minute snapping shipped the next day.",
  });
  review(daylight, "maya", 170, {
    expected: "A calm, minimal planner. The screenshots promise that.",
    stuck:
      "Three colours for block types plus red for overdue felt noisy. I wasn't sure which colour meant focus.",
    change: "Use one accent for focus and keep everything else neutral.",
    verdict: "maybe",
    minutes: 7,
    rating: "unhelpful",
  });

  // Open now: what the queue looks like.
  ask("sophie", 30, {
    title: "Gather",
    projectId: "gather",
    focus: "landing-page",
    ask: "Would you sign your community up after reading the landing page? What would stop you?",
  });
  const shiplog = ask("arjun", 22, {
    title: "Shiplog pricing",
    projectId: "shiplog",
    focus: "pricing",
    ask: "Is $6 a month for streak reminders and a public changelog fair, or should there be a free plan?",
  });
  const context = ask("leo", 20, {
    title: "Context",
    projectId: "context",
    focus: "first-impression",
    ask: "Within 30 seconds on the homepage, can you tell what Context does and who it's for?",
  });
  review(context, "nina", 8, {
    expected:
      "From the name I guessed a browser extension that remembers what I was doing.",
    stuck:
      "The hero says 'Your second brain' which a dozen apps say. I only understood it searches my notes semantically after watching the video.",
    change:
      "Lead with the concrete thing: 'Ask questions across all your notes.' Show one real query in the hero.",
    verdict: "maybe",
    minutes: 8,
  });
  const tiny = ask("nina", 50, {
    title: "tiny/ui",
    projectId: "tinyui",
    focus: "usability",
    ask: "Try installing and using the date picker in a fresh app. How long until it worked?",
  });
  review(tiny, "maya", 40, {
    expected: "A copy-paste snippet like other headless libraries have.",
    stuck:
      "The install worked but the styles didn't load until I found the CSS import in the third section of the README.",
    change: "Put the CSS import right in the quick start, before any props.",
    verdict: "yes",
    minutes: 10,
    rating: "helpful",
  });
  review(tiny, "arjun", 36, {
    expected: "Keyboard navigation that works like a native date input.",
    stuck:
      "Arrow keys moved by day as expected, but Page Up and Page Down did nothing. Screen reader announced the grid but not the selected date.",
    change: "Announce the selected date and support Page Up and Page Down.",
    verdict: "yes",
    minutes: 18,
    rating: "helpful",
  });
  review(shiplog, "leo", 6, {
    expected:
      "A free plan, since changelog tools usually have one for small projects.",
    stuck:
      "Paying before I'd seen a single reminder felt like a lot. The page didn't show what a reminder looks like.",
    change:
      "Add a free tier with one project, or a 14-day trial, and show a sample reminder email.",
    verdict: "maybe",
    minutes: 6,
  });

  // Yours: Buildboard's onboarding, with two fresh reviews to rate.
  if (me) {
    const mine = ask(me, 26, {
      title: "Buildboard",
      projectId: "buildboard",
      focus: "onboarding",
      ask: "Can you invite a teammate and see this week's progress within five minutes?",
    });
    review(mine, "maya", 5, {
      expected:
        "To land on a board with sample data so I could see what 'progress' means here.",
      stuck:
        "The empty board after sign-up had no hint of what to do. I found 'Invite' in the settings menu, not on the board itself.",
      change:
        "Put an 'Invite your team' button on the empty board, and show a sample week so it isn't blank.",
      verdict: "yes",
      minutes: 14,
    });
    review(mine, "arjun", 2, {
      expected:
        "That inviting someone by link would work. Most tools let you copy an invite link.",
      stuck:
        "Invites only work by email, and the email took a few minutes to arrive. My teammate thought it was broken.",
      change: "Add a copyable invite link next to the email field.",
      verdict: "maybe",
      minutes: 9,
    });
  }
  return { requests, reviews, reputation: tallyReputation(reviews) };
}
