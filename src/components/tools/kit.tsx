"use client";

import Link from "next/link";
import {
  useEffect,
  useId,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  PiArrowLeft as Back,
  PiCheckBold as Check,
  PiCopyBold as Copy,
  PiPushPin as Pin,
  PiPushPinFill as Pinned,
  PiRocketLaunchDuotone as Rocket,
  PiShieldCheckDuotone as Shield,
} from "react-icons/pi";
import { useWorkspace } from "@/components/providers/workspace-provider";
import { tint } from "@/lib/tints";
import { tools, type ToolInfo } from "./registry";

/* --------------------------------------------------------------------------
 * The shelf: pinned and recently used tools, kept in this browser only.
 * ------------------------------------------------------------------------ */

type Shelf = { pinned: string[]; recent: string[] };
const KEY = "buildwithme:tools";
const empty: Shelf = { pinned: [], recent: [] };
let cache: Shelf | null = null;
const listeners = new Set<() => void>();

function read(): Shelf {
  if (cache) return cache;
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "null");
    const known = new Set(tools.map((t) => t.slug));
    const clean = (list: unknown) =>
      Array.isArray(list)
        ? list.filter((s): s is string => typeof s === "string" && known.has(s))
        : [];
    cache = { pinned: clean(raw?.pinned), recent: clean(raw?.recent) };
  } catch {
    cache = empty;
  }
  return cache;
}
function write(next: Shelf) {
  cache = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Private mode or full storage: the shelf just won't persist.
  }
  listeners.forEach((l) => l());
}

export function useShelf() {
  const shelf = useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    read,
    () => empty,
  );
  return {
    ...shelf,
    togglePin: (slug: string) => {
      const s = read();
      write({
        ...s,
        pinned: s.pinned.includes(slug)
          ? s.pinned.filter((p) => p !== slug)
          : [slug, ...s.pinned],
      });
    },
    visit: (slug: string) => {
      const s = read();
      write({
        ...s,
        recent: [slug, ...s.recent.filter((r) => r !== slug)].slice(0, 6),
      });
    },
  };
}

export function PinButton({ tool }: { tool: ToolInfo }) {
  const { pinned, togglePin } = useShelf();
  const on = pinned.includes(tool.slug);
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={on ? `Unpin ${tool.name}` : `Pin ${tool.name}`}
      title={on ? "Unpin" : "Pin to your tools"}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        togglePin(tool.slug);
      }}
      className={`grid size-8 shrink-0 place-items-center rounded-lg transition-colors hover:bg-surface-hover ${on ? "text-brand-text" : "text-faint hover:text-ink"}`}
    >
      {on ? <Pinned size={15} /> : <Pin size={15} />}
    </button>
  );
}

/* --------------------------------------------------------------------------
 * Layout.
 * ------------------------------------------------------------------------ */

export function ToolShell({
  tool,
  inputs,
  result,
  notes,
}: {
  tool: ToolInfo;
  inputs: ReactNode;
  result: ReactNode;
  /** "How it's worked out", shown under the tool. */
  notes?: ReactNode;
}) {
  const { visit } = useShelf();
  useEffect(() => visit(tool.slug), [tool.slug]);
  const related = tools
    .filter((t) => t.category === tool.category && t.slug !== tool.slug)
    .slice(0, 3);
  const { Icon } = tool;

  return (
    <div className="mx-auto max-w-280">
      <Link
        href="/tools"
        className="mb-6 inline-flex items-center gap-1.5 font-mono text-[12.5px] text-muted transition-colors hover:text-ink"
      >
        <Back size={13} /> tools
      </Link>
      <header className="mb-8 flex items-start gap-4 animate-[content-reveal_0.7s_var(--ease-out-expo)_both] motion-reduce:animate-none">
        <span
          className={`grid size-14 shrink-0 place-items-center rounded-2xl ${tint[tool.hue].tile}`}
        >
          <Icon size={28} />
        </span>
        <div className="min-w-0 flex-1">
          <h1 className="m-0 text-[38px] leading-[1.05] font-medium tracking-[-0.045em] max-[760px]:text-[30px]">
            {tool.name}
          </h1>
          <p className="m-0 mt-2 max-w-150 text-[15.5px] leading-relaxed text-muted">
            {tool.blurb}
          </p>
        </div>
        <PinButton tool={tool} />
      </header>

      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] items-start gap-4 max-[1000px]:grid-cols-1">
        <section
          aria-label="Your numbers"
          className="rounded-[24px] bg-surface p-6 shadow-card max-[760px]:p-5"
        >
          {inputs}
          <p className="m-0 mt-6 flex items-center gap-2 font-mono text-[11.5px] text-faint">
            <Shield size={14} className="text-mint-text" />
            runs in your browser · nothing is sent unless you post it
          </p>
        </section>
        <section
          aria-label="Result"
          aria-live="polite"
          className="sticky top-24 overflow-hidden rounded-[24px] bg-surface shadow-card max-[1000px]:static"
        >
          <div className="blueprint pointer-events-none absolute inset-0 mask-b-from-10%" />
          <div className="relative">{result}</div>
        </section>
      </div>

      {notes && (
        <details className="group/notes mt-4 rounded-[20px] bg-surface shadow-card">
          <summary className="cursor-pointer list-none px-5 py-4 text-[14px] font-medium text-text [&::-webkit-details-marker]:hidden">
            How it&rsquo;s worked out
            <span className="ml-2 font-mono text-[12px] text-faint group-open/notes:hidden">
              +
            </span>
          </summary>
          <div className="px-5 pb-5 text-[14px] leading-relaxed text-muted [&_p]:m-0 [&_p+p]:mt-2">
            {notes}
          </div>
        </details>
      )}

      {related.length > 0 && (
        <nav aria-label="Related tools" className="mt-10">
          <p className="m-0 mb-3 font-mono text-[12px] text-faint">
            › also useful
          </p>
          <div className="grid grid-cols-3 gap-3 max-[900px]:grid-cols-1">
            {related.map((t) => (
              <ToolCard key={t.slug} tool={t} compact />
            ))}
          </div>
        </nav>
      )}
    </div>
  );
}

export function ToolCard({
  tool,
  compact = false,
}: {
  tool: ToolInfo;
  compact?: boolean;
}) {
  const { Icon } = tool;
  return (
    <Link
      href={`/tools/${tool.slug}`}
      className="group/tool spotlight relative flex flex-col rounded-[20px] bg-surface p-4.5 shadow-card transition-colors hover:bg-surface-raised"
    >
      <span className="flex items-start justify-between gap-3">
        <span
          className={`grid size-11 place-items-center rounded-xl transition-transform duration-500 ease-(--ease-out-expo) group-hover/tool:-rotate-6 group-hover/tool:scale-105 ${tint[tool.hue].tile}`}
        >
          <Icon size={22} />
        </span>
        {!compact && <PinButton tool={tool} />}
      </span>
      <span className="mt-4 block text-[15.5px] font-medium tracking-[-0.015em] text-ink">
        {tool.name}
      </span>
      <span className="mt-1 block text-[13.5px] leading-snug text-muted">
        {tool.job}
      </span>
    </Link>
  );
}

/* --------------------------------------------------------------------------
 * Fields.
 * ------------------------------------------------------------------------ */

export const fieldClass =
  "w-full min-w-0 rounded-xl bg-surface-raised px-3.5 py-2.5 text-[15px] text-ink tabular-nums outline-none transition-colors placeholder:text-faint focus:bg-surface-hover focus-visible:ring-2 focus-visible:ring-brand/40";

export function NumberField({
  label,
  value,
  onChange,
  prefix,
  suffix,
  hint,
  min = 0,
  step = 1,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  prefix?: string;
  suffix?: string;
  hint?: string;
  min?: number;
  step?: number;
}) {
  const id = useId();
  // Keep the typed text so a half-typed number ("1.", "") isn't fought.
  const [text, setText] = useState(String(value));
  useEffect(() => {
    if (Number(text) !== value) setText(String(value));
  }, [value]);
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-1.5 block text-[13px] text-muted">
        {label}
      </label>
      <div className="relative">
        {prefix && (
          <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 font-mono text-[14px] text-faint">
            {prefix}
          </span>
        )}
        <input
          id={id}
          type="number"
          inputMode="decimal"
          min={min}
          step={step}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            const n = Number(e.target.value);
            if (e.target.value !== "" && Number.isFinite(n))
              onChange(Math.max(min, n));
          }}
          onBlur={() => setText(String(value))}
          className={`${fieldClass} font-mono ${prefix ? "pl-8" : ""} ${suffix ? "pr-14" : ""}`}
        />
        {suffix && (
          <span className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 font-mono text-[12.5px] text-faint">
            {suffix}
          </span>
        )}
      </div>
      {hint && <p className="m-0 mt-1.5 text-[12px] text-faint">{hint}</p>}
    </div>
  );
}

export function TextField({
  label,
  value,
  onChange,
  placeholder,
  multiline = false,
  max,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  multiline?: boolean;
  max?: number;
}) {
  const id = useId();
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-1.5 block text-[13px] text-muted">
        {label}
      </label>
      {multiline ? (
        <textarea
          id={id}
          value={value}
          maxLength={max}
          rows={3}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
          className={`${fieldClass} resize-y leading-relaxed`}
        />
      ) : (
        <input
          id={id}
          value={value}
          maxLength={max}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
          className={fieldClass}
        />
      )}
    </div>
  );
}

/* --------------------------------------------------------------------------
 * Results.
 * ------------------------------------------------------------------------ */

/** The headline number of a result. */
export function BigStat({
  label,
  value,
  sub,
  tone = "text-ink",
}: {
  label: string;
  value: ReactNode;
  sub?: ReactNode;
  tone?: string;
}) {
  return (
    <div className="min-w-0">
      <p className="m-0 font-mono text-[12px] text-faint">{label}</p>
      <p
        className={`m-0 mt-1.5 truncate text-[44px] leading-none font-medium tracking-[-0.05em] tabular-nums max-[760px]:text-[36px] ${tone}`}
      >
        {value}
      </p>
      {sub && <p className="m-0 mt-2 text-[14px] text-muted">{sub}</p>}
    </div>
  );
}

export function MiniStat({
  label,
  value,
}: {
  label: string;
  value: ReactNode;
}) {
  return (
    <div className="min-w-0 rounded-xl bg-black/20 px-3.5 py-3">
      <p className="m-0 font-mono text-[11px] text-faint">{label}</p>
      <p className="m-0 mt-1 truncate font-mono text-[16px] text-ink tabular-nums">
        {value}
      </p>
    </div>
  );
}

/** A small bar chart of a series, highlighting where it crosses zero. */
export function Bars({
  values,
  hue = "bg-mint",
  label,
}: {
  values: number[];
  hue?: string;
  label: string;
}) {
  const max = Math.max(1, ...values.map(Math.abs));
  const shown = values.slice(0, 36);
  return (
    <div
      role="img"
      aria-label={label}
      className="flex h-24 items-end gap-[3px]"
    >
      {shown.map((v, i) => (
        <span
          key={i}
          className={`min-w-0 flex-1 origin-bottom rounded-t-[3px] ${v <= 0 ? "bg-rose/70" : hue}`}
          style={{
            height: `${Math.max(3, (Math.abs(v) / max) * 100)}%`,
            animation: `bar-up 0.5s var(--ease-out-expo) ${i * 18}ms both`,
          }}
        />
      ))}
    </div>
  );
}

/* --------------------------------------------------------------------------
 * The proof layer: copy a result, or post it to your build log.
 * ------------------------------------------------------------------------ */

export function ProofBar({
  text,
  postText = text,
  label = "Post as proof",
}: {
  /** What Copy puts on the clipboard. */
  text: string;
  /** What gets posted to the feed; defaults to `text`. */
  postText?: string;
  label?: string;
}) {
  const { createPost, demo, notify } = useWorkspace();
  const [copied, setCopied] = useState(false);
  const [posting, setPosting] = useState(false);
  const [posted, setPosted] = useState(false);
  useEffect(() => setPosted(false), [postText]);

  return (
    <div className="flex flex-wrap items-center gap-2 border-t border-white/6 bg-black/15 px-6 py-4 max-[760px]:px-5">
      <button
        type="button"
        disabled={posting || posted || !postText.trim()}
        onClick={async () => {
          setPosting(true);
          const ok = await createPost(postText.slice(0, 2000), "update");
          setPosting(false);
          if (ok) {
            setPosted(true);
            notify(
              demo
                ? "Posted to the preview feed. Sign in to post for real."
                : "Posted to your feed. Proof of work, logged.",
            );
          }
        }}
        className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-primary px-4 text-[14px] font-medium text-primary-ink transition-colors hover:bg-primary-hover disabled:opacity-60"
      >
        {posted ? <Check size={14} /> : <Rocket size={15} />}
        {posted ? "Posted" : posting ? "Posting…" : label}
      </button>
      <button
        type="button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(text);
            setCopied(true);
            window.setTimeout(() => setCopied(false), 1600);
          } catch {
            notify("Couldn't copy. Select the text and copy it instead.");
          }
        }}
        className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-surface-raised px-4 text-[14px] font-medium text-text transition-colors hover:bg-surface-hover"
      >
        {copied ? <Check size={14} /> : <Copy size={14} />}
        {copied ? "Copied" : "Copy"}
      </button>
    </div>
  );
}
