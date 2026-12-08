"use client";

import { Select } from "@/components/ui/select";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  PiArrowRight as ArrowRight,
  PiArrowSquareOut as External,
  PiCheckBold as Check,
  PiClock as Clock,
  PiCoinsDuotone as Coins,
  PiEyeDuotone as Eye,
  PiFlagDuotone as Flag,
  PiLockSimpleDuotone as Lock,
  PiQuotesDuotone as Quote,
  PiSealCheckDuotone as Seal,
  PiSparkleDuotone as Sparkle,
  PiThumbsDown as ThumbsDown,
  PiThumbsUp as ThumbsUp,
} from "react-icons/pi";
import { PiChatsCircleDuotone as ReviewIcon } from "react-icons/pi";
import { useWorkspace } from "@/components/providers/workspace-provider";
import { Avatar } from "@/components/ui/avatar";
import { Modal } from "@/components/ui/modal";
import { ProfilePreview } from "@/components/ui/profile-preview";
import { SlidingIndicator } from "@/components/ui/sliding-indicator";
import { primaryButton, quietButton } from "./community-controls";
import {
  Burst,
  SharpEyeBadge,
  SprintInviteButton,
  fieldClass,
} from "./ship-ui";
import {
  REQUEST_COST,
  REVIEWS_PER_REQUEST,
  focusHints,
  focusLabels,
  isSharpEye,
  previewSwap,
  reputationOf,
  reviewLimits,
  reviewQueue,
  reviewsFor,
  sharpEyes,
  swapCredits,
  swapFocuses,
  unratedReviews,
  verdictLabels,
  verdicts,
  type SwapFocus,
  type SwapRequest,
  type SwapReview,
  type Verdict,
} from "@/lib/swap";
import { tint, type Tint } from "@/lib/tints";
import { relativeTime, safeUrl } from "@/lib/utils";
import type { Profile } from "@/lib/types";
import { PageHeader } from "@/components/ui/page";

const focusTint: Record<SwapFocus, Tint> = {
  "first-impression": "azure",
  onboarding: "mint",
  "landing-page": "clay",
  pricing: "gold",
  usability: "iris",
};
const verdictTint: Record<Verdict, Tint> = {
  yes: "mint",
  maybe: "gold",
  no: "rose",
};
const askExamples: Record<SwapFocus, string> = {
  "first-impression":
    "In 30 seconds on the homepage, can you tell what it does and who it's for?",
  onboarding: "Can you sign up and reach your first result in under 5 minutes?",
  "landing-page":
    "Would you sign up after reading the page? What would stop you?",
  pricing: "Is $8 a month fair for this? What would you actually pay?",
  usability: "Try to export a report. Where did you hesitate?",
};
const views = [
  ["queue", "Review queue"],
  ["requests", "Your requests"],
  ["given", "Reviews you gave"],
] as const;
type View = (typeof views)[number][0];

const card = "spotlight rounded-2xl bg-surface shadow-card";
const spot = (hue: Tint) =>
  ({ "--spot": tint[hue].spot }) as React.CSSProperties;
const host = (url: string) => {
  try {
    return new URL(url).host.replace(/^www\./, "");
  } catch {
    return url;
  }
};

function FocusChip({ focus }: { focus: SwapFocus }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11.5px] font-medium ${tint[focusTint[focus]].chip}`}
    >
      {focusLabels[focus]}
    </span>
  );
}

function VerdictChip({ verdict }: { verdict: Verdict }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11.5px] font-medium ${tint[verdictTint[verdict]].chip}`}
    >
      {verdictLabels[verdict]}
    </span>
  );
}

/** Three slots per request: filled as reviews land. */
function Slots({ count }: { count: number }) {
  return (
    <span
      className="inline-flex items-center gap-1"
      aria-label={`${count} of ${REVIEWS_PER_REQUEST} reviews`}
    >
      {Array.from({ length: REVIEWS_PER_REQUEST }, (_, i) => (
        <span
          key={i}
          className={`h-1.5 w-4 rounded-full ${i < count ? "bg-mint" : "bg-surface-active"}`}
        />
      ))}
    </span>
  );
}

/** Credit tokens: gold coins you hold toward your next request. */
function Tokens({ balance }: { balance: number }) {
  return (
    <span className="flex gap-1.5" aria-hidden="true">
      {Array.from({ length: REQUEST_COST }, (_, i) => (
        <span
          key={i}
          className={`grid size-7 place-items-center rounded-full transition-colors ${
            i < balance
              ? "bg-gold text-canvas"
              : "border border-dashed border-gold-line text-gold-line"
          }`}
        >
          <Coins size={14} />
        </span>
      ))}
    </span>
  );
}

export function Swap() {
  const { data, me } = useWorkspace();
  const state = previewSwap(data);
  const [view, setView] = useState<View>("queue");
  const [profile, setProfile] = useState<Profile>();
  const [reviewing, setReviewing] = useState<SwapRequest>();
  const tabsRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const wanted = new URLSearchParams(window.location.search).get("view");
    if (views.some(([v]) => v === wanted)) setView(wanted as View);
  }, []);
  const blocked = useMemo(
    () => new Set(data.safety?.blocked.map((b) => b.id) ?? []),
    [data.safety],
  );
  const queue = reviewQueue(state, me.id, blocked);
  const credits = swapCredits(state, me.id);
  const unrated = unratedReviews(state, me.id).length;
  const given = state.reviews.filter((r) => r.reviewerId === me.id);
  const person = (id: string) => data.profiles.find((p) => p.id === id);
  const select = (next: View) => {
    setView(next);
    const url = new URL(window.location.href);
    url.searchParams.set("view", next);
    window.history.replaceState(null, "", url);
  };

  return (
    <div className="mx-auto max-w-280">
      <PageHeader
        eyebrow="Feedback swap"
        title="Give two honest reviews."
        faint="Get three back."
        description={
          <>
            Real builders use your product for fifteen minutes and tell you
            where they got stuck. Each review you give earns a credit;{" "}
            {REQUEST_COST} credits buy a request that collects{" "}
            {REVIEWS_PER_REQUEST} reviews. No likes, no &ldquo;looks
            great!&rdquo;, just what to fix next.
          </>
        }
      />

      <section
        aria-label="How it works"
        className="stagger mb-10 grid grid-cols-[1.1fr_2fr] gap-3 max-[900px]:grid-cols-1"
      >
        <div
          style={spot("gold")}
          className={`${card} relative overflow-hidden border-gold-line/60 bg-linear-to-br from-gold-soft via-surface to-surface p-5.5`}
        >
          <p className="m-0 text-[12.5px] font-medium text-gold-text">
            Your credits
          </p>
          <div className="mt-2 flex items-end justify-between gap-3">
            <p className="m-0 text-[48px] leading-none font-medium tracking-[-0.05em] tabular-nums text-ink">
              {Math.max(0, credits.balance)}
            </p>
            <Tokens balance={credits.balance} />
          </div>
          <p className="m-0 mt-3 text-[13px] leading-relaxed text-muted">
            {credits.firstFree
              ? "Your first request is on us. Ask away."
              : credits.open
                ? "Your request is live. Review others while you wait."
                : credits.canRequest
                  ? "Enough for your next request."
                  : `Review ${credits.needed} more ${credits.needed === 1 ? "product" : "products"} to ask again.`}
          </p>
        </div>
        <ol className="m-0 grid list-none grid-cols-3 gap-3 p-0 max-[600px]:gap-2">
          {(
            [
              [
                "mint",
                "Review",
                "Use someone's product for 10 to 15 minutes. Answer their question honestly.",
                "+1 credit",
              ],
              [
                "gold",
                "Ask",
                "Post one specific question about your product. First one's free.",
                `${REQUEST_COST} credits`,
              ],
              [
                "iris",
                "Rate",
                "Three builders review it. Rate each; only helpful reviews keep their credit.",
                `${REVIEWS_PER_REQUEST} reviews`,
              ],
            ] as const
          ).map(([hue, title, body, meta], i) => (
            <li
              key={title}
              style={spot(hue)}
              className={`${card} relative overflow-hidden p-5 max-[600px]:p-3.5`}
            >
              <div className="mb-3 flex items-center justify-between">
                <span
                  className={`grid size-7 place-items-center rounded-full text-[12.5px] font-medium tabular-nums ${tint[hue].tile}`}
                >
                  {i + 1}
                </span>
                <span className={`text-[11.5px] font-medium ${tint[hue].text}`}>
                  {meta}
                </span>
              </div>
              <strong className="block text-[17px] font-medium tracking-[-0.02em]">
                {title}
              </strong>
              <span className="mt-1 block text-[13px] leading-relaxed text-muted max-[600px]:hidden">
                {body}
              </span>
            </li>
          ))}
        </ol>
      </section>

      <div className="grid grid-cols-[minmax(0,1fr)_300px] items-start gap-6 max-[1100px]:grid-cols-1">
        <div className="min-w-0">
          <div
            ref={tabsRef}
            role="tablist"
            aria-label="Feedback swap"
            className="relative mb-5 flex w-fit max-w-full gap-0.5 overflow-x-auto rounded-xl bg-surface p-1 shadow-card [scrollbar-width:none]"
          >
            <SlidingIndicator
              container={tabsRef}
              selector='[aria-selected="true"]'
              className="rounded-lg bg-surface-active shadow-[inset_0_1px_0_#ffffff12,0_2px_6px_-1px_#00000099]"
            />
            {views.map(([value, label]) => {
              const count =
                value === "queue"
                  ? queue.length
                  : value === "requests"
                    ? unrated
                    : 0;
              return (
                <button
                  key={value}
                  role="tab"
                  type="button"
                  aria-selected={view === value}
                  onClick={() => select(value)}
                  className="relative inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-transparent px-3.5 py-1.5 text-[13.5px] text-muted transition-colors hover:text-ink aria-selected:text-ink"
                >
                  {label}
                  {count > 0 && (
                    <span
                      className={`grid min-w-4.5 place-items-center rounded-full px-1 text-[10.5px] font-semibold tabular-nums ${value === "requests" ? "bg-brand text-brand-ink" : "bg-surface-active text-muted"}`}
                    >
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {view === "queue" && (
            <Queue
              queue={queue}
              onReview={setReviewing}
              onProfile={setProfile}
            />
          )}
          {view === "requests" && (
            <YourRequests
              onProfile={setProfile}
              onQueue={() => select("queue")}
            />
          )}
          {view === "given" && (
            <Given
              reviews={given}
              onQueue={() => select("queue")}
              onProfile={setProfile}
            />
          )}
        </div>
        <Aside onProfile={setProfile} person={person} />
      </div>

      <ReviewModal
        request={reviewing}
        onClose={() => setReviewing(undefined)}
        onNext={setReviewing}
        onAsk={() => {
          setReviewing(undefined);
          select("requests");
        }}
      />
      <ProfilePreview profile={profile} onClose={() => setProfile(undefined)} />
    </div>
  );
}

function Queue({
  queue,
  onReview,
  onProfile,
}: {
  queue: SwapRequest[];
  onReview: (request: SwapRequest) => void;
  onProfile: (profile: Profile) => void;
}) {
  const { data } = useWorkspace();
  if (!queue.length)
    return (
      <Empty
        icon={<Sparkle size={22} />}
        title="You've cleared the queue."
        body="Every open request has the reviews it needs, or you've already reviewed it. Check back soon, or ask for feedback on your own product."
      />
    );
  return (
    <ul className="stagger m-0 grid list-none gap-3 p-0">
      {queue.map((request, i) => {
        const owner = data.profiles.find((p) => p.id === request.ownerId);
        const hue = focusTint[request.focus];
        const left = REVIEWS_PER_REQUEST - request.reviewCount;
        return (
          <li key={request.id}>
            <article
              style={spot(hue)}
              className={`${card} lift relative overflow-hidden p-5.5 max-[600px]:p-4.5`}
            >
              {i === 0 && (
                <span className="absolute right-5 top-5 inline-flex items-center gap-1 rounded-full bg-azure-soft px-2 py-0.5 text-[11px] font-medium text-azure-text max-[600px]:hidden">
                  <Clock size={11} /> Waiting longest
                </span>
              )}
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  aria-label={`View ${owner?.name ?? "builder"}'s profile`}
                  onClick={() => owner && onProfile(owner)}
                  className="shrink-0 rounded-full bg-transparent p-0"
                >
                  <Avatar profile={owner} size={38} />
                </button>
                <div className="min-w-0">
                  <h3 className="m-0 truncate text-[17px] font-medium tracking-[-0.02em]">
                    {request.title}
                  </h3>
                  <p
                    className="m-0 truncate text-[12.5px] text-faint"
                    suppressHydrationWarning
                  >
                    {owner?.name ?? "A builder"} · {host(request.url)} ·{" "}
                    {relativeTime(request.createdAt)}
                  </p>
                </div>
              </div>
              <blockquote
                className={`m-0 mt-4 border-l-2 pl-4 text-[15.5px] leading-relaxed text-ink ${tint[hue].line}`}
              >
                {request.ask}
              </blockquote>
              <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2">
                <FocusChip focus={request.focus} />
                <span className="inline-flex items-center gap-2 text-[12px] text-muted">
                  <Slots count={request.reviewCount} />
                  Needs {left} more
                </span>
                <button
                  type="button"
                  onClick={() => onReview(request)}
                  className={`${primaryButton} ml-auto min-h-9 max-[600px]:w-full`}
                >
                  Review · earn 1 credit
                  <ArrowRight size={15} />
                </button>
              </div>
            </article>
          </li>
        );
      })}
    </ul>
  );
}

function Counter({ value, min }: { value: string; min: number }) {
  const length = value.trim().length;
  return (
    <span
      className={`text-[11.5px] tabular-nums ${length >= min ? "text-mint-text" : "text-faint"}`}
    >
      {length >= min ? (
        <Check size={11} className="inline" />
      ) : (
        `${length}/${min}`
      )}
    </span>
  );
}

function ReviewModal({
  request,
  onClose,
  onNext,
  onAsk,
}: {
  request?: SwapRequest;
  onClose: () => void;
  onNext: (request: SwapRequest) => void;
  onAsk: () => void;
}) {
  const { data, me, swap } = useWorkspace();
  const [opened, setOpened] = useState(false);
  const [expected, setExpected] = useState("");
  const [stuck, setStuck] = useState("");
  const [change, setChange] = useState("");
  const [verdict, setVerdict] = useState<Verdict>();
  const [minutes, setMinutes] = useState(10);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  // A fresh form for every request.
  useEffect(() => {
    setOpened(false);
    setExpected("");
    setStuck("");
    setChange("");
    setVerdict(undefined);
    setMinutes(10);
    setDone(false);
  }, [request?.id]);
  if (!request) return null;
  const owner = data.profiles.find((p) => p.id === request.ownerId);
  const first = owner?.name.split(" ")[0] ?? "the maker";
  const fields = [
    [expected, reviewLimits.expected[0]],
    [stuck, reviewLimits.stuck[0]],
    [change, reviewLimits.change[0]],
  ] as const;
  const progress =
    (fields.reduce(
      (sum, [value, min]) => sum + Math.min(1, value.trim().length / min),
      0,
    ) +
      (verdict ? 1 : 0) +
      (opened ? 1 : 0)) /
    5;
  const ready = progress >= 1;
  const link = safeUrl(request.url);
  const blocked = new Set(data.safety?.blocked.map((b) => b.id) ?? []);
  const next = reviewQueue(previewSwap(data), me.id, blocked).find(
    (r) => r.id !== request.id,
  );
  const submit = async () => {
    if (!ready || !verdict) return;
    setBusy(true);
    const ok = await swap({
      type: "review",
      requestId: request.id,
      expected,
      stuck,
      change,
      verdict,
      minutes,
    });
    setBusy(false);
    if (ok) setDone(true);
  };

  return (
    <Modal
      open={!!request}
      onClose={onClose}
      title={done ? "Review sent" : `Review ${request.title}`}
      icon={<ReviewIcon size={20} />}
      tone="gold"
      description={
        done
          ? undefined
          : `${first} asked one question. Use the product, then answer it.`
      }
      size="lg"
    >
      {done ? (
        <div className="grid justify-items-center py-6 text-center">
          <span className="relative grid size-16 place-items-center rounded-full bg-gold text-canvas">
            <Coins size={28} />
            <Burst />
          </span>
          <p className="m-0 mt-5 text-[26px] font-medium tracking-[-0.03em]">
            +1 credit
          </p>
          <p className="m-0 mt-1 max-w-sm text-[14px] leading-relaxed text-muted">
            {first} will rate your review. If it helped, the credit is yours to
            keep, and it counts toward your Sharp eye.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            {next ? (
              <button
                type="button"
                className={primaryButton}
                onClick={() => onNext(next)}
              >
                Review {next.title} next <ArrowRight size={15} />
              </button>
            ) : null}
            <button
              type="button"
              className={next ? quietButton : primaryButton}
              onClick={onAsk}
            >
              Ask for your own review
            </button>
          </div>
        </div>
      ) : (
        <form
          className="grid gap-5"
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
        >
          <div
            style={spot(focusTint[request.focus])}
            className={`spotlight rounded-xl p-4 ${tint[focusTint[request.focus]].line} bg-canvas/50`}
          >
            <div className="flex flex-wrap items-center gap-2">
              <FocusChip focus={request.focus} />
              <span className="text-[12.5px] text-muted">
                {focusHints[request.focus]}
              </span>
            </div>
            <p className="m-0 mt-3 flex gap-2.5 text-[16px] leading-relaxed text-ink">
              <Quote
                size={16}
                className={`mt-1 shrink-0 ${tint[focusTint[request.focus]].text}`}
              />
              {request.ask}
            </p>
            {link && (
              <a
                href={link}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setOpened(true)}
                className={`mt-4 inline-flex min-h-9 items-center gap-2 rounded-lg px-3.5 text-[13.5px] font-medium transition-colors ${
                  opened
                    ? "border border-mint-line bg-mint-soft text-mint-text"
                    : "bg-primary text-primary-ink hover:bg-primary-hover"
                }`}
              >
                {opened ? <Check size={14} /> : <External size={15} />}
                {opened ? "Opened" : "Open"} {host(request.url)}
              </a>
            )}
          </div>

          <ReviewField
            label="What did you expect?"
            hint="Before you clicked anything. What did you think it would do?"
            value={expected}
            onChange={setExpected}
            min={reviewLimits.expected[0]}
            max={reviewLimits.expected[1]}
            rows={2}
            placeholder="From the headline I expected…"
          />
          <ReviewField
            label="Where did you get stuck?"
            hint="Name the screen and the moment. This is the part makers value most."
            value={stuck}
            onChange={setStuck}
            min={reviewLimits.stuck[0]}
            max={reviewLimits.stuck[1]}
            rows={4}
            placeholder="On the sign-up step, I…"
            highlight
          />
          <ReviewField
            label="What would you change first?"
            hint="One change, the one you'd make tomorrow."
            value={change}
            onChange={setChange}
            min={reviewLimits.change[0]}
            max={reviewLimits.change[1]}
            rows={2}
            placeholder="I'd move… / I'd cut… / I'd explain…"
          />

          <div className="grid grid-cols-[1fr_auto] items-end gap-4 max-[600px]:grid-cols-1">
            <fieldset className="m-0 min-w-0 border-0 p-0">
              <legend className="mb-2 text-[13.5px] font-medium text-ink">
                Would you use it?
              </legend>
              <div className="flex flex-wrap gap-2">
                {verdicts.map((v) => (
                  <label
                    key={v}
                    className={`inline-flex min-h-9 cursor-pointer items-center rounded-full px-3.5 text-[13px] transition-colors has-checked:font-medium has-focus-visible:outline-2 ${
                      verdict === v
                        ? tint[verdictTint[v]].chip
                        : "border-border-strong text-muted hover:text-ink"
                    }`}
                  >
                    <input
                      type="radio"
                      name="verdict"
                      value={v}
                      checked={verdict === v}
                      onChange={() => setVerdict(v)}
                      className="sr-only"
                    />
                    {verdictLabels[v]}
                  </label>
                ))}
              </div>
            </fieldset>
            <label className="grid gap-2 text-[13.5px] font-medium">
              Time spent
              <Select
                value={String(minutes)}
                onChange={(v) => setMinutes(Number(v))}
                className="min-h-10 text-[14px] font-normal"
                options={[5, 10, 15, 20, 30, 45, 60].map((m) => ({
                  value: String(m),
                  label: `${m} minutes`,
                }))}
              />
            </label>
          </div>

          <div className="flex items-center gap-4 border-t border-border pt-4 max-[600px]:flex-col max-[600px]:items-stretch">
            <div className="min-w-0 flex-1">
              <div className="h-1.5 overflow-hidden rounded-full bg-surface-active">
                <div
                  className={`h-full rounded-full transition-[width,background-color] duration-500 ${ready ? "bg-mint" : "bg-linear-to-r from-gold to-brand"}`}
                  style={{ width: `${Math.max(4, progress * 100)}%` }}
                />
              </div>
              <p className="m-0 mt-1.5 text-[12px] text-faint">
                {ready
                  ? "Specific and ready. Thank you."
                  : !opened && link
                    ? "Open the product first, then write what you saw."
                    : "Specific beats long. Fill each part to send."}
              </p>
            </div>
            <button
              type="submit"
              disabled={!ready || busy}
              className={primaryButton}
            >
              {busy ? "Sending…" : "Send review"}
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}

function ReviewField({
  label,
  hint,
  value,
  onChange,
  min,
  max,
  rows,
  placeholder,
  highlight,
}: {
  label: string;
  hint: string;
  value: string;
  onChange: (value: string) => void;
  min: number;
  max: number;
  rows: number;
  placeholder: string;
  highlight?: boolean;
}) {
  return (
    <label className="grid gap-1.5">
      <span className="flex items-baseline justify-between gap-3">
        <span className="text-[13.5px] font-medium text-ink">
          {label}
          {highlight && (
            <span className="ml-2 rounded-full bg-rose-soft px-1.5 py-px text-[10.5px] font-medium text-rose-text">
              Most useful
            </span>
          )}
        </span>
        <Counter value={value} min={min} />
      </span>
      <span className="text-[12.5px] text-faint">{hint}</span>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        rows={rows}
        maxLength={max}
        placeholder={placeholder}
        className={`${fieldClass} resize-y leading-relaxed`}
      />
    </label>
  );
}

function YourRequests({
  onProfile,
  onQueue,
}: {
  onProfile: (profile: Profile) => void;
  onQueue: () => void;
}) {
  const { data, me } = useWorkspace();
  const state = previewSwap(data);
  const credits = swapCredits(state, me.id);
  const mine = state.requests
    .filter((r) => r.ownerId === me.id)
    .sort(
      (a, b) =>
        (a.status === "open" ? 0 : 1) - (b.status === "open" ? 0 : 1) ||
        b.createdAt.localeCompare(a.createdAt),
    );
  return (
    <div className="grid gap-4">
      {credits.canRequest ? (
        <RequestForm firstFree={credits.firstFree} />
      ) : credits.open ? null : (
        <div
          style={spot("gold")}
          className={`${card} flex items-center gap-4 p-5 max-[600px]:flex-col max-[600px]:items-start`}
        >
          <span
            className={`grid size-10 shrink-0 place-items-center rounded-xl ${tint.gold.tile}`}
          >
            <Lock size={18} />
          </span>
          <div className="min-w-0 flex-1">
            <strong className="block text-[15px] font-medium">
              Review {credits.needed} more{" "}
              {credits.needed === 1 ? "product" : "products"} to ask again
            </strong>
            <span className="mt-0.5 block text-[13px] text-muted">
              Everyone gives before they take. That&apos;s what keeps the
              reviews coming.
            </span>
          </div>
          <Tokens balance={credits.balance} />
          <button type="button" className={primaryButton} onClick={onQueue}>
            Open the queue
          </button>
        </div>
      )}
      {mine.map((request) => (
        <RequestCard key={request.id} request={request} onProfile={onProfile} />
      ))}
      {!mine.length && !credits.canRequest && (
        <Empty
          icon={<Seal size={22} />}
          title="No requests yet."
          body="Ask one specific question about your product and three builders will answer it."
        />
      )}
    </div>
  );
}

function RequestForm({ firstFree }: { firstFree: boolean }) {
  const { data, me, swap } = useWorkspace();
  const projects = data.projects.filter(
    (p) => p.ownerId === me.id || data.teamProjectIds?.includes(p.id),
  );
  const [projectId, setProjectId] = useState("");
  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");
  const [focus, setFocus] = useState<SwapFocus>("first-impression");
  const [ask, setAsk] = useState("");
  const [busy, setBusy] = useState(false);
  const validUrl = !!safeUrl(url) && /^https?:\/\//i.test(url);
  const ready = title.trim().length >= 2 && validUrl && ask.trim().length >= 10;
  const pick = (id: string) => {
    setProjectId(id);
    const project = projects.find((p) => p.id === id);
    if (project) {
      setTitle(project.name);
      if (project.url) setUrl(project.url);
    }
  };
  const submit = async () => {
    if (!ready) return;
    setBusy(true);
    const ok = await swap({
      type: "request",
      title,
      url,
      ask,
      focus,
      projectId: projectId || undefined,
    });
    setBusy(false);
    if (ok) {
      setProjectId("");
      setTitle("");
      setUrl("");
      setAsk("");
    }
  };
  return (
    <form
      style={spot("clay")}
      className={`${card} relative overflow-hidden p-5.5 max-[600px]:p-4.5`}
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="m-0 text-[19px] font-medium tracking-[-0.02em]">
            Ask for feedback
          </h2>
          <p className="m-0 mt-0.5 text-[13px] text-muted">
            One product, one honest question.
          </p>
        </div>
        <span
          className={`rounded-full px-2.5 py-1 text-[12px] font-medium ${firstFree ? tint.mint.chip : tint.gold.chip}`}
        >
          {firstFree ? "First one free" : `Costs ${REQUEST_COST} credits`}
        </span>
      </div>
      <div className="grid gap-3">
        <div className="grid grid-cols-3 gap-3 max-[700px]:grid-cols-1">
          {projects.length > 0 && (
            <label className="grid gap-1.5 text-[12.5px] font-medium text-muted">
              Project
              <Select
                value={projectId}
                onChange={pick}
                className="min-h-10 text-[14px] font-normal"
                options={[
                  { value: "", label: "Not listed" },
                  ...projects.map((p) => ({ value: p.id, label: p.name })),
                ]}
              />
            </label>
          )}
          <label className="grid gap-1.5 text-[12.5px] font-medium text-muted">
            Name
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={60}
              placeholder="Product name"
              className={`${fieldClass} text-[14px]`}
            />
          </label>
          <label
            className={`grid gap-1.5 text-[12.5px] font-medium text-muted ${projects.length ? "" : "col-span-2 max-[700px]:col-span-1"}`}
          >
            Link
            <input
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              type="url"
              inputMode="url"
              placeholder="https://"
              className={`${fieldClass} text-[14px]`}
            />
          </label>
        </div>
        <fieldset className="m-0 border-0 p-0">
          <legend className="mb-2 text-[12.5px] font-medium text-muted">
            What should reviewers focus on?
          </legend>
          <div className="flex flex-wrap gap-2">
            {swapFocuses.map((f) => (
              <label
                key={f}
                className={`inline-flex min-h-8.5 cursor-pointer items-center rounded-full px-3 text-[12.5px] transition-colors has-focus-visible:outline-2 ${
                  focus === f
                    ? `${tint[focusTint[f]].chip} font-medium`
                    : "border-border-strong text-muted hover:text-ink"
                }`}
              >
                <input
                  type="radio"
                  name="focus"
                  value={f}
                  checked={focus === f}
                  onChange={() => setFocus(f)}
                  className="sr-only"
                />
                {focusLabels[f]}
              </label>
            ))}
          </div>
          <p className="m-0 mt-2 text-[12px] text-faint">
            Reviewers will be told: {focusHints[focus]}
          </p>
        </fieldset>
        <label className="grid gap-1.5 text-[12.5px] font-medium text-muted">
          <span className="flex items-baseline justify-between">
            Your question
            <button
              type="button"
              onClick={() => setAsk(askExamples[focus])}
              className="bg-transparent p-0 text-[12px] font-normal text-brand-text hover:underline"
            >
              Use an example
            </button>
          </span>
          <textarea
            value={ask}
            onChange={(e) => setAsk(e.target.value)}
            rows={2}
            maxLength={280}
            placeholder={askExamples[focus]}
            className={`${fieldClass} resize-y text-[14.5px] leading-relaxed`}
          />
        </label>
        <div className="flex items-center justify-between gap-3 max-[600px]:flex-col max-[600px]:items-stretch">
          <p className="m-0 text-[12px] text-faint">
            Specific questions get specific answers. &ldquo;Any feedback?&rdquo;
            gets &ldquo;looks great&rdquo;.
          </p>
          <button
            type="submit"
            disabled={!ready || busy}
            className={primaryButton}
          >
            {busy ? "Posting…" : "Post request"}
          </button>
        </div>
      </div>
    </form>
  );
}

function RequestCard({
  request,
  onProfile,
}: {
  request: SwapRequest;
  onProfile: (profile: Profile) => void;
}) {
  const { data, swap } = useWorkspace();
  const [confirm, setConfirm] = useState(false);
  const reviews = reviewsFor(previewSwap(data), request.id);
  const tally = verdicts.map(
    (v) => [v, reviews.filter((r) => r.verdict === v).length] as const,
  );
  const open = request.status === "open";
  return (
    <article
      style={spot(focusTint[request.focus])}
      className={`${card} overflow-hidden`}
    >
      <div className="p-5.5 max-[600px]:p-4.5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="m-0 text-[18px] font-medium tracking-[-0.02em]">
                {request.title}
              </h3>
              <FocusChip focus={request.focus} />
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11.5px] ${open ? "bg-azure-soft text-azure-text" : "bg-surface-active text-muted"}`}
              >
                {open && (
                  <span className="size-1.5 animate-pulse rounded-full bg-azure motion-reduce:animate-none" />
                )}
                {open ? "Open" : "Closed"}
              </span>
            </div>
            <p className="m-0 mt-2 text-[14.5px] leading-relaxed text-text">
              {request.ask}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-2 text-[12px] text-muted">
              <Slots count={request.reviewCount} />
              {request.reviewCount}/{REVIEWS_PER_REQUEST}
            </span>
            {open &&
              (confirm ? (
                <span className="inline-flex gap-1.5">
                  <button
                    type="button"
                    className={`${quietButton} min-h-8 px-2.5 text-[12.5px]`}
                    onClick={() => setConfirm(false)}
                  >
                    Keep open
                  </button>
                  <button
                    type="button"
                    className={`${primaryButton} min-h-8 px-2.5 text-[12.5px]`}
                    onClick={() =>
                      void swap({
                        type: "closeRequest",
                        requestId: request.id,
                      })
                    }
                  >
                    Close it
                  </button>
                </span>
              ) : (
                <button
                  type="button"
                  className="rounded-lg bg-transparent px-2 py-1 text-[12.5px] text-muted hover:bg-surface-hover hover:text-ink"
                  onClick={() => setConfirm(true)}
                >
                  Close
                </button>
              ))}
          </div>
        </div>
        {reviews.length > 1 && (
          <div className="mt-4">
            <div
              className="flex h-2 overflow-hidden rounded-full"
              aria-hidden="true"
            >
              {tally.map(
                ([v, n]) =>
                  n > 0 && (
                    <span
                      key={v}
                      style={{ flexGrow: n }}
                      className={`${tint[verdictTint[v]].solid} border-r-2 border-surface last:border-0`}
                    />
                  ),
              )}
            </div>
            <p className="m-0 mt-1.5 text-[12px] text-muted">
              {tally
                .filter(([, n]) => n)
                .map(([v, n]) => `${n} ${verdictLabels[v].toLowerCase()}`)
                .join(" · ")}
            </p>
          </div>
        )}
      </div>
      {reviews.length > 0 ? (
        <ul className="m-0 grid list-none gap-0 border-t border-border p-0">
          {reviews.map((review) => (
            <ReceivedReview
              key={review.id}
              review={review}
              request={request}
              onProfile={onProfile}
            />
          ))}
        </ul>
      ) : (
        <p className="m-0 border-t border-border px-5.5 py-4 text-[13px] text-muted">
          Waiting for the first review. Requests usually get one within a day.
        </p>
      )}
    </article>
  );
}

function ReceivedReview({
  review,
  request,
  onProfile,
}: {
  review: SwapReview;
  request: SwapRequest;
  onProfile: (profile: Profile) => void;
}) {
  const { data, me, swap, ship } = useWorkspace();
  const reviewer = data.profiles.find((p) => p.id === review.reviewerId);
  const rep = reputationOf(previewSwap(data), review.reviewerId);
  const [thanking, setThanking] = useState(false);
  const [thanks, setThanks] = useState("");
  const [goalAdded, setGoalAdded] = useState(false);
  const rate = (helpful: boolean) =>
    void swap({
      type: "rate",
      reviewId: review.id,
      helpful,
      thanks: helpful ? thanks : undefined,
    });
  const ownProject =
    request.projectId &&
    data.projects.some(
      (p) =>
        p.id === request.projectId &&
        (p.ownerId === me.id || data.teamProjectIds?.includes(p.id)),
    )
      ? request.projectId
      : undefined;
  const goalText = `Fix: ${review.change}`.slice(0, 140);
  return (
    <li className="border-b border-border px-5.5 py-5 last:border-0 max-[600px]:px-4.5">
      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          aria-label={`View ${reviewer?.name ?? "reviewer"}'s profile`}
          onClick={() => reviewer && onProfile(reviewer)}
          className="shrink-0 rounded-full bg-transparent p-0"
        >
          <Avatar profile={reviewer} size={30} />
        </button>
        <span className="text-[13.5px] font-medium">
          {reviewer?.name ?? "A builder"}
        </span>
        {isSharpEye(rep) && <SharpEyeBadge size="sm" />}
        <VerdictChip verdict={review.verdict} />
        <span
          className="ml-auto inline-flex items-center gap-1 text-[12px] text-faint"
          suppressHydrationWarning
        >
          <Clock size={12} /> {review.minutes} min ·{" "}
          {relativeTime(review.createdAt)}
        </span>
      </div>
      <dl className="m-0 mt-3.5 grid gap-3">
        <ReviewPart label="Expected">{review.expected}</ReviewPart>
        <ReviewPart label="Got stuck" hue="rose">
          {review.stuck}
        </ReviewPart>
        <ReviewPart label="Change first" hue="mint">
          {review.change}
        </ReviewPart>
      </dl>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {review.rating ? (
          <span
            className={`inline-flex items-center gap-1.5 text-[12.5px] ${review.rating === "helpful" ? "text-mint-text" : "text-faint"}`}
          >
            {review.rating === "helpful" ? (
              <>
                <Seal size={14} /> You found this helpful
              </>
            ) : (
              "You marked this not helpful"
            )}
          </span>
        ) : thanking ? (
          <span className="flex w-full flex-wrap items-center gap-2">
            <input
              value={thanks}
              onChange={(e) => setThanks(e.target.value)}
              maxLength={280}
              placeholder={`Optional: tell ${reviewer?.name.split(" ")[0] ?? "them"} what you'll change`}
              className={`${fieldClass} min-w-0 flex-1 py-2 text-[13.5px]`}
              autoFocus
            />
            <button
              type="button"
              className={`${primaryButton} min-h-9`}
              onClick={() => rate(true)}
            >
              <ThumbsUp size={15} /> Mark helpful
            </button>
            <button
              type="button"
              className={`${quietButton} min-h-9`}
              onClick={() => setThanking(false)}
            >
              Back
            </button>
          </span>
        ) : (
          <>
            <span className="mr-1 text-[12.5px] text-muted">
              Was this helpful?
            </span>
            <button
              type="button"
              className="inline-flex min-h-8 items-center gap-1.5 rounded-full bg-mint-soft px-3 text-[12.5px] font-medium text-mint-text transition-[filter] hover:brightness-125"
              onClick={() => setThanking(true)}
            >
              <ThumbsUp size={14} /> Helpful
            </button>
            <button
              type="button"
              className="inline-flex min-h-8 items-center gap-1.5 rounded-full bg-transparent px-3 text-[12.5px] text-muted transition-colors hover:text-ink"
              onClick={() => rate(false)}
            >
              <ThumbsDown size={14} /> Not really
            </button>
          </>
        )}
        {review.thanks && (
          <span className="w-full text-[12.5px] text-muted">
            Your note: &ldquo;{review.thanks}&rdquo;
          </span>
        )}
        <span className="ml-auto flex flex-wrap gap-1.5">
          <button
            type="button"
            disabled={goalAdded}
            onClick={() =>
              void ship({
                type: "addGoal",
                text: goalText,
                projectId: ownProject,
              }).then((ok) => ok && setGoalAdded(true))
            }
            className="inline-flex min-h-8 items-center gap-1.5 rounded-lg bg-transparent px-2.5 text-[12.5px] text-muted transition-colors hover:bg-surface-hover hover:text-ink disabled:text-mint-text"
          >
            {goalAdded ? <Check size={13} /> : <Flag size={13} />}
            {goalAdded ? "In your ship week" : "Make it a ship goal"}
          </button>
          {review.rating === "helpful" && reviewer && (
            <SprintInviteButton
              partner={reviewer}
              className="inline-flex min-h-8 items-center gap-1.5 rounded-lg bg-transparent px-2.5 text-[12.5px] text-iris-text transition-colors hover:bg-iris-soft"
            />
          )}
        </span>
      </div>
    </li>
  );
}

function ReviewPart({
  label,
  hue,
  children,
}: {
  label: string;
  hue?: Tint;
  children: ReactNode;
}) {
  return (
    <div className="grid grid-cols-[104px_minmax(0,1fr)] gap-3 max-[600px]:grid-cols-1 max-[600px]:gap-0.5">
      <dt
        className={`m-0 text-[12px] font-medium uppercase tracking-[0.08em] ${hue ? tint[hue].text : "text-faint"}`}
      >
        {label}
      </dt>
      <dd className="m-0 text-[14.5px] leading-relaxed text-text">
        {children}
      </dd>
    </div>
  );
}

function Given({
  reviews,
  onQueue,
  onProfile,
}: {
  reviews: SwapReview[];
  onQueue: () => void;
  onProfile: (profile: Profile) => void;
}) {
  const { data } = useWorkspace();
  const state = previewSwap(data);
  if (!reviews.length)
    return (
      <Empty
        icon={<Coins size={22} />}
        title="No reviews yet."
        body="Each review you give earns a credit. Two credits buy a request of your own."
        action={
          <button type="button" className={primaryButton} onClick={onQueue}>
            Review your first product
          </button>
        }
      />
    );
  return (
    <ul className="stagger m-0 grid list-none gap-3 p-0">
      {[...reviews]
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .map((review) => {
          const request = state.requests.find((r) => r.id === review.requestId);
          const owner = data.profiles.find((p) => p.id === request?.ownerId);
          const status =
            review.rating === "helpful"
              ? (["mint", "Rated helpful · credit kept"] as const)
              : review.rating === "unhelpful"
                ? (["rose", "Not helpful this time · credit returned"] as const)
                : (["gold", "Waiting for a rating · +1 credit"] as const);
          return (
            <li key={review.id}>
              <article
                style={spot(status[0])}
                className={`${card} p-5 max-[600px]:p-4.5`}
              >
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    aria-label={`View ${owner?.name ?? "maker"}'s profile`}
                    onClick={() => owner && onProfile(owner)}
                    className="shrink-0 rounded-full bg-transparent p-0"
                  >
                    <Avatar profile={owner} size={30} />
                  </button>
                  <span className="min-w-0">
                    <strong className="block truncate text-[14.5px] font-medium">
                      {request?.title ?? "A product"}
                    </strong>
                    <span
                      className="block text-[12px] text-faint"
                      suppressHydrationWarning
                    >
                      for {owner?.name ?? "a builder"} ·{" "}
                      {relativeTime(review.createdAt)}
                    </span>
                  </span>
                  <span
                    className={`ml-auto rounded-full px-2.5 py-0.5 text-[11.5px] font-medium ${tint[status[0]].chip}`}
                  >
                    {status[1]}
                  </span>
                </div>
                <p className="m-0 mt-3 text-[14px] leading-relaxed text-muted">
                  <span className="text-faint">You suggested: </span>
                  {review.change}
                </p>
                {review.thanks && (
                  <p className="m-0 mt-3 flex gap-2 rounded-xl bg-mint-soft/50 px-3.5 py-2.5 text-[13.5px] leading-relaxed text-mint-text">
                    <Quote size={14} className="mt-0.5 shrink-0" />
                    {review.thanks}
                  </p>
                )}
              </article>
            </li>
          );
        })}
    </ul>
  );
}

function Aside({
  onProfile,
  person,
}: {
  onProfile: (profile: Profile) => void;
  person: (id: string) => Profile | undefined;
}) {
  const { data, me } = useWorkspace();
  const state = previewSwap(data);
  const rep = reputationOf(state, me.id);
  const leaders = sharpEyes(state)
    .map((r) => ({ ...r, profile: person(r.userId) }))
    .filter((r): r is typeof r & { profile: Profile } => !!r.profile)
    .slice(0, 5);
  const toSharp = Math.max(0, 3 - rep.helpful);
  return (
    <aside className="stagger grid gap-3 max-[1100px]:grid-cols-2 max-[700px]:grid-cols-1">
      <section
        aria-labelledby="swap-record"
        style={spot("iris")}
        className={`${card} p-5`}
      >
        <div className="flex items-center justify-between gap-2">
          <h2
            id="swap-record"
            className="m-0 text-[14px] font-medium tracking-normal"
          >
            Your reviewer record
          </h2>
          {isSharpEye(rep) && <SharpEyeBadge />}
        </div>
        <dl className="m-0 mt-4 grid grid-cols-3 gap-2 text-center">
          {(
            [
              ["Given", rep.given, "text-ink"],
              ["Helpful", rep.helpful, "text-mint-text"],
              [
                "Hit rate",
                rep.helpful + rep.unhelpful
                  ? `${Math.round((rep.helpful / (rep.helpful + rep.unhelpful)) * 100)}%`
                  : "–",
                "text-iris-text",
              ],
            ] as const
          ).map(([label, value, color]) => (
            <div key={label} className="rounded-xl bg-canvas/50 px-2 py-3">
              <dd
                className={`m-0 text-[22px] leading-none font-medium tabular-nums tracking-[-0.03em] ${color}`}
              >
                {value}
              </dd>
              <dt className="m-0 mt-1.5 text-[11px] text-faint">{label}</dt>
            </div>
          ))}
        </dl>
        {!isSharpEye(rep) && (
          <p className="m-0 mt-3.5 text-[12.5px] leading-relaxed text-muted">
            {toSharp > 0
              ? `${toSharp} more helpful ${toSharp === 1 ? "review" : "reviews"} to earn your Sharp eye. It shows on your profile.`
              : "Keep your reviews helpful to earn your Sharp eye."}
          </p>
        )}
      </section>

      <section
        aria-labelledby="swap-leaders"
        style={spot("gold")}
        className={`${card} overflow-hidden`}
      >
        <div className="flex items-center gap-3 px-4 pb-2 pt-4">
          <span
            aria-hidden="true"
            className={`grid size-8 place-items-center rounded-lg ${tint.iris.tile}`}
          >
            <Eye size={15} />
          </span>
          <div>
            <h2
              id="swap-leaders"
              className="m-0 text-[14px] font-medium tracking-normal"
            >
              Sharp eyes
            </h2>
            <p className="m-0 text-[12px] text-faint">
              Most helpful reviewers.
            </p>
          </div>
        </div>
        {leaders.length ? (
          <ol className="m-0 list-none px-1.5 pb-1.5">
            {leaders.map((r, i) => (
              <li key={r.userId}>
                <button
                  type="button"
                  onClick={() => onProfile(r.profile)}
                  className="flex w-full items-center gap-3 rounded-lg bg-transparent px-2.5 py-2 text-left transition-colors hover:bg-surface-hover"
                >
                  <span className="w-3 text-center text-[12px] font-medium tabular-nums text-faint">
                    {i + 1}
                  </span>
                  <Avatar profile={r.profile} size={30} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13.5px] font-medium">
                      {r.userId === me.id ? "You" : r.profile.name}
                    </span>
                    <span className="block text-[12px] tabular-nums text-mint-text">
                      {r.helpful} helpful of {r.given}
                    </span>
                  </span>
                  {isSharpEye(r) && (
                    <Eye
                      size={15}
                      className="text-iris-text"
                      aria-label="Sharp eye"
                    />
                  )}
                </button>
              </li>
            ))}
          </ol>
        ) : (
          <p className="m-0 px-4 pb-4 text-[13px] text-muted">
            Be the first helpful reviewer.
          </p>
        )}
      </section>

      <section
        aria-labelledby="swap-guide"
        className={`${card} p-5`}
        style={spot("rose")}
      >
        <h2
          id="swap-guide"
          className="m-0 text-[14px] font-medium tracking-normal"
        >
          What makes a review helpful
        </h2>
        <ul className="m-0 mt-3 grid list-none gap-2.5 p-0 text-[13px] leading-relaxed text-muted">
          {[
            [
              "azure",
              "Describe moments, not opinions: “I clicked Export and nothing happened.”",
            ],
            ["rose", "Say where you hesitated, even for a second."],
            ["mint", "Suggest one change, the one you'd make tomorrow."],
          ].map(([hue, text]) => (
            <li key={text} className="flex gap-2.5">
              <span
                className={`mt-2 size-1.5 shrink-0 rounded-full ${tint[hue as Tint].solid}`}
              />
              {text}
            </li>
          ))}
        </ul>
        <Link
          href="/together"
          className="mt-4 flex items-center justify-between rounded-lg bg-iris-soft/60 px-3 py-2.5 text-[12.5px] text-iris-text transition-[filter] hover:brightness-125"
        >
          Found a sharp reviewer? Sprint with them.
          <ArrowRight size={13} />
        </Link>
      </section>
    </aside>
  );
}

function Empty({
  icon,
  title,
  body,
  action,
}: {
  icon: ReactNode;
  title: string;
  body: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center rounded-2xl px-7 py-14 text-center bg-surface-raised">
      <span
        className={`grid size-12 place-items-center rounded-2xl ${tint.azure.tile}`}
      >
        {icon}
      </span>
      <h3 className="mb-2 mt-4 text-[21px] font-medium tracking-[-0.03em]">
        {title}
      </h3>
      <p className="m-0 max-w-md text-[14.5px] leading-relaxed text-muted">
        {body}
      </p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
