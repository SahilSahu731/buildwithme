"use client";

import Link from "next/link";
import { useId, useRef, useState, type FormEvent } from "react";
import {
  PiLightbulbDuotone,
  PiBugDuotone,
  PiChatCircleDotsDuotone,
  PiCheckBold,
  PiLinkSimple,
  PiPaperPlaneTilt,
  PiSpinnerGap,
} from "react-icons/pi";
import { Modal } from "@/components/ui/modal";
import { useWorkspace } from "@/components/providers/workspace-provider";
import { feedbackSchema } from "@/lib/validation";
import { PiChatCircleTextDuotone } from "react-icons/pi";
import { tint } from "@/lib/tints";

const kinds = [
  {
    value: "idea",
    label: "Idea",
    hint: "Something new",
    Icon: PiLightbulbDuotone,
    tone: "gold",
  },
  {
    value: "bug",
    label: "Issue",
    hint: "Something broke",
    Icon: PiBugDuotone,
    tone: "rose",
  },
  {
    value: "other",
    label: "Other",
    hint: "Anything else",
    Icon: PiChatCircleDotsDuotone,
    tone: "azure",
  },
] as const;

/** One-tap openers, so a blank box isn't the first thing you face. */
const starters = {
  idea: ["It'd be great if", "I wish I could"],
  bug: ["When I tried to", "This page shows"],
  other: ["I love that", "I'm confused by"],
} as const;

/** Copy for requests that travel through the feedback inbox. */
const requests = {
  promotion: {
    prefix: "Product promotion request",
    title: "Promote your product",
    description:
      "Tell us about your product and the builders you want to reach. This is a placement request; no payment is taken.",
    label: "Your product, link, and ideal audience",
    placeholder:
      "What are you building? Include a product link and who it's for.",
    signIn: "Sign in to request a placement.",
    submit: "Send request",
    sent: "Your product promotion request has been received.",
  },
  pro: {
    prefix: "Pro early access request",
    title: "Get early access to Pro",
    description:
      "Paid plans aren't live yet. Tell us what you're building and which features you'd pay for; early members get first access. No payment is taken.",
    label: "What you're building, and what you'd use Pro for",
    placeholder:
      "e.g. A SaaS for dentists. I'd pay for the waitlist, Stripe-verified MRR and a featured launch.",
    signIn: "Sign in to request early access.",
    submit: "Request early access",
    sent: "You're on the Pro early-access list. We'll be in touch.",
  },
} as const;

export function FeedbackDialog({
  open,
  onClose,
  path,
  intent = "feedback",
}: {
  open: boolean;
  onClose: () => void;
  path: string;
  intent?: "feedback" | "promotion" | "pro";
}) {
  const { demo, notify } = useWorkspace();
  const messageId = useId();
  const noteId = useId();
  const formRef = useRef<HTMLFormElement>(null);
  // Requests that aren't general feedback get their own copy.
  const special = intent === "feedback" ? null : requests[intent];
  const promoting = !!special;
  const prefix = special ? `${special.prefix}\n\n` : "";
  const messageLimit = 3000 - prefix.length;
  const [category, setCategory] = useState<"idea" | "bug" | "other">("idea");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (sending || demo) return;
    const parsed = feedbackSchema.safeParse({
      category: promoting ? "other" : category,
      message: prefix + message,
      path,
    });
    if (!parsed.success) {
      setError(
        parsed.error.issues[0]?.message || "Please check your feedback.",
      );
      return;
    }
    setSending(true);
    setError("");
    try {
      const response = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      if (!response.ok) {
        const body = await response.json().catch(() => null);
        throw new Error(
          body?.error || "Couldn't send your feedback. Please try again.",
        );
      }
      setMessage("");
      onClose();
      notify(
        special
          ? special.sent
          : "Thanks for helping make BuildWithMe better. Feedback received.",
      );
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "Couldn't send your feedback. Please try again.",
      );
    } finally {
      setSending(false);
    }
  }
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={special ? special.title : "Help shape BuildWithMe"}
      icon={<PiChatCircleTextDuotone size={20} />}
      tone="azure"
      description={
        special
          ? special.description
          : "An idea, a rough edge, or something you love. We read every note."
      }
    >
      <form
        ref={formRef}
        onSubmit={submit}
        onKeyDown={(event) => {
          if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
            event.preventDefault();
            formRef.current?.requestSubmit();
          }
        }}
        className="space-y-5"
      >
        {!promoting && (
          <fieldset
            disabled={sending}
            className="mx-0 mt-0 min-w-0 border-0 p-0"
          >
            <legend className="mb-2.5 text-[13px] text-muted">
              What's on your mind?
            </legend>
            <div className="grid grid-cols-3 gap-2.5 max-[480px]:grid-cols-1">
              {kinds.map(({ value, label, hint, Icon, tone }) => (
                <label key={value} className="group/kind cursor-pointer">
                  <input
                    type="radio"
                    name="feedback-category"
                    value={value}
                    checked={category === value}
                    onChange={() => setCategory(value)}
                    className="peer sr-only"
                  />
                  <span className="relative flex h-full flex-col gap-3 rounded-2xl bg-canvas/70 p-3.5 transition-[background-color,translate] duration-300 ease-(--ease-out-expo) group-hover/kind:-translate-y-0.5 group-hover/kind:bg-surface-raised peer-checked:bg-surface-hover peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand max-[480px]:flex-row max-[480px]:items-center">
                    <span
                      className={`grid size-9 place-items-center rounded-xl transition-[rotate,scale] duration-500 ease-(--ease-out-expo) group-hover/kind:-rotate-8 group-hover/kind:scale-110 ${category === value ? tint[tone].tile : "bg-surface-raised text-muted"}`}
                    >
                      <Icon size={18} />
                    </span>
                    <span>
                      <span
                        className={`block text-[14px] font-medium ${category === value ? "text-ink" : "text-text"}`}
                      >
                        {label}
                      </span>
                      <span className="block text-[12px] text-muted">
                        {hint}
                      </span>
                    </span>
                    <span
                      aria-hidden="true"
                      className={`absolute top-3 right-3 grid size-4.5 place-items-center rounded-full transition-[scale,opacity] duration-300 ease-(--ease-out-expo) ${category === value ? `scale-100 opacity-100 ${tint[tone].solid} text-canvas` : "scale-50 opacity-0"}`}
                    >
                      <PiCheckBold size={10} />
                    </span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        )}
        <div>
          <label
            htmlFor={messageId}
            className="mb-2.5 block text-[13px] text-muted"
          >
            {special ? special.label : "Tell us a little more"}
          </label>
          <div className="rounded-2xl bg-canvas/80 transition-shadow focus-within:ring-2 focus-within:ring-azure/40">
            <textarea
              id={messageId}
              required
              minLength={10}
              maxLength={messageLimit}
              value={message}
              disabled={sending}
              onChange={(event) => setMessage(event.target.value)}
              aria-describedby={noteId}
              aria-invalid={!!error}
              placeholder={
                special
                  ? special.placeholder
                  : category === "bug"
                    ? "What happened, and what did you expect?"
                    : category === "idea"
                      ? "What would make building together better?"
                      : "Anything at all, big or small."
              }
              className="bg-transparent block min-h-36 w-full resize-none p-4 pb-2 text-[14.5px] leading-relaxed text-ink outline-none! placeholder:text-faint"
            />
            {!promoting && !message && (
              <div className="flex flex-wrap gap-1.5 px-4 pb-1">
                {starters[category].map((starter) => (
                  <button
                    key={starter}
                    type="button"
                    disabled={sending}
                    onClick={() => setMessage(starter + " ")}
                    className="rounded-full bg-surface-raised px-2.5 py-1 text-[12px] text-muted transition-colors hover:bg-surface-hover hover:text-ink"
                  >
                    {starter}…
                  </button>
                ))}
              </div>
            )}
            <div className="flex items-center justify-between gap-3 px-4 pt-2 pb-3 text-[11.5px] text-muted">
              <span
                id={noteId}
                className="inline-flex min-w-0 items-center gap-1.5"
              >
                <PiLinkSimple size={13} className="shrink-0" />
                <span className="truncate">
                  Sent with <code className="font-sans text-text">{path}</code>.
                  Please leave out sensitive details.
                </span>
              </span>
              <span className="inline-flex shrink-0 items-center gap-1.5 tabular-nums">
                <svg viewBox="0 0 20 20" className="size-3.5 -rotate-90">
                  <circle
                    cx="10"
                    cy="10"
                    r="8"
                    fill="none"
                    stroke="var(--color-surface-active)"
                    strokeWidth="3"
                  />
                  <circle
                    cx="10"
                    cy="10"
                    r="8"
                    fill="none"
                    stroke={
                      message.trim().length >= 10
                        ? "var(--color-azure)"
                        : "var(--color-faint)"
                    }
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeDasharray={`${Math.min(1, message.length / messageLimit) * 50.3} 50.3`}
                    className="transition-[stroke-dasharray] duration-300"
                  />
                </svg>
                {message.length}/{messageLimit}
              </span>
            </div>
          </div>
        </div>
        {error && (
          <p role="alert" className="m-0 text-sm text-danger-text">
            {error}
          </p>
        )}
        <div className="flex items-center justify-between gap-4 pt-1">
          {demo ? (
            <>
              <span className="text-[13px] text-muted">
                {special ? special.signIn : "Sign in to send your feedback."}
              </span>
              <Link
                href="/login"
                className="rounded-full bg-primary px-5 py-2.5 text-sm font-medium text-primary-ink hover:bg-primary-hover"
              >
                Sign in
              </Link>
            </>
          ) : (
            <>
              <span className="inline-flex items-center gap-1.5 text-[12px] text-muted max-[480px]:hidden">
                <kbd className="rounded-md bg-surface-raised px-1.5 py-0.5 font-sans text-[11px] text-text">
                  ⌘
                </kbd>
                <kbd className="rounded-md bg-surface-raised px-1.5 py-0.5 font-sans text-[11px] text-text">
                  Enter
                </kbd>
                to send
              </span>
              <button
                type="submit"
                disabled={sending || message.trim().length < 10}
                className="group/send ml-auto inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full bg-primary px-5 text-sm font-medium text-primary-ink hover:bg-primary-hover"
              >
                {sending ? (
                  <PiSpinnerGap
                    size={17}
                    className="animate-spin motion-reduce:animate-none"
                  />
                ) : (
                  <PiPaperPlaneTilt
                    size={17}
                    className="transition-transform duration-300 ease-(--ease-out-expo) group-enabled/send:group-hover/send:translate-x-0.5 group-enabled/send:group-hover/send:-translate-y-0.5"
                  />
                )}
                {sending
                  ? "Sending…"
                  : special
                    ? special.submit
                    : "Send feedback"}
              </button>
            </>
          )}
        </div>
      </form>
    </Modal>
  );
}
