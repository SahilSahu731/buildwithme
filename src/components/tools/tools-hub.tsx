"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  PiArrowRight as ArrowRight,
  PiChatCircleTextDuotone as Ask,
  PiMagnifyingGlassBold as Search,
  PiRocketLaunchDuotone as Rocket,
  PiShieldCheckDuotone as Shield,
  PiToolboxDuotone as Toolbox,
} from "react-icons/pi";
import { FeedbackDialog } from "@/components/layout/feedback-dialog";
import { tint } from "@/lib/tints";
import { ToolCard, useShelf } from "./kit";
import {
  toolBySlug,
  toolCategories,
  tools,
  type ToolCategory,
  type ToolInfo,
} from "./registry";

/** The jobs people come for most, one click away. */
const quickStart = ["runway", "launch-post", "equity-split", "weekly-update"];

function matches(tool: ToolInfo, query: string) {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return `${tool.name} ${tool.job} ${tool.blurb} ${tool.keywords}`
    .toLowerCase()
    .includes(q);
}

function Shelf({
  title,
  slugs,
  empty,
}: {
  title: string;
  slugs: string[];
  empty: string;
}) {
  const list = slugs.map(toolBySlug).filter((t): t is ToolInfo => !!t);
  return (
    <div className="min-w-0 rounded-[20px] bg-surface p-4 shadow-card">
      <p className="m-0 mb-2 font-mono text-[12px] text-faint">› {title}</p>
      {list.length ? (
        <ul className="m-0 grid list-none gap-0.5 p-0">
          {list.map((t) => (
            <li key={t.slug}>
              <Link
                href={`/tools/${t.slug}`}
                className="group/row flex items-center gap-2.5 rounded-xl px-2 py-1.5 text-[14px] text-text transition-colors hover:bg-surface-raised hover:text-ink"
              >
                <span
                  className={`grid size-7 shrink-0 place-items-center rounded-lg ${tint[t.hue].tile}`}
                >
                  <t.Icon size={15} />
                </span>
                <span className="min-w-0 flex-1 truncate">{t.name}</span>
                <ArrowRight
                  size={13}
                  className="text-faint opacity-0 transition-opacity group-hover/row:opacity-100"
                />
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="m-0 px-2 py-1.5 text-[13px] text-muted">{empty}</p>
      )}
    </div>
  );
}

/**
 * Founder tools: free, instant and private, like a toolbox you keep open in
 * a tab. Every result can be posted to your feed as proof of work.
 */
export function ToolsHub() {
  const [query, setQuery] = useState("");
  const [ask, setAsk] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const { pinned, recent } = useShelf();
  const found = tools.filter((t) => matches(t, query));

  // "/" focuses search, like most tool sites.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing =
        e.target instanceof HTMLElement &&
        (e.target.isContentEditable ||
          ["INPUT", "TEXTAREA", "SELECT"].includes(e.target.tagName));
      if (e.key === "/" && !typing) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="mx-auto max-w-280">
      {/* Hero */}
      <section
        aria-labelledby="tools-title"
        className="relative mb-6 overflow-hidden rounded-[28px] bg-surface p-8 shadow-card max-[760px]:p-6"
      >
        <div className="blueprint pointer-events-none absolute inset-0 mask-b-from-20%" />
        <div className="pointer-events-none absolute -top-28 -right-20 size-96 rounded-full bg-gold/10 blur-3xl" />
        <div className="relative max-w-170 animate-[content-reveal_0.8s_var(--ease-out-expo)_both] motion-reduce:animate-none">
          <p className="m-0 mb-4 flex flex-wrap items-center gap-2 font-mono text-[12.5px] text-muted">
            <Toolbox size={15} className="text-gold-text" />
            <span className="text-text">~/tools</span>
            <span className="text-faint">·</span>
            {tools.length} tools · free · no sign-up
          </p>
          <h1
            id="tools-title"
            className="m-0 mb-3 text-[46px] leading-[1] font-medium tracking-[-0.055em] max-[760px]:text-[34px]"
          >
            Founder tools.{" "}
            <span className="text-faint">Answers in seconds.</span>
          </h1>
          <p className="m-0 mb-6 max-w-135 text-[16px] leading-relaxed text-muted">
            Runway, MRR goals, equity splits, launch posts. The questions you
            ask every week, answered instantly. Then post the result as{" "}
            <span className="text-text">proof of work</span>.
          </p>
          <label htmlFor="tool-search" className="sr-only">
            Search tools
          </label>
          <div className="relative max-w-140">
            <Search
              size={17}
              className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-faint"
            />
            <input
              id="tool-search"
              ref={searchRef}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="What do you need to figure out? Try “runway” or “launch”"
              className="min-h-13 w-full rounded-2xl bg-canvas/80 pr-12 pl-11 text-[15px] text-ink shadow-[inset_0_1px_0_#ffffff08] outline-none transition-colors placeholder:text-faint focus:bg-canvas focus-visible:ring-2 focus-visible:ring-brand/40"
            />
            <kbd className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 rounded-md bg-surface-raised px-2 py-0.5 font-mono text-[12px] text-faint">
              /
            </kbd>
          </div>
          <p className="m-0 mt-4 flex items-center gap-2 font-mono text-[11.5px] text-faint">
            <Shield size={14} className="text-mint-text" />
            runs in your browser · your numbers stay on this device
          </p>
        </div>
      </section>

      {query ? (
        <section aria-label="Search results" className="mb-10">
          <p className="m-0 mb-3 font-mono text-[12px] text-faint">
            › {found.length} {found.length === 1 ? "tool" : "tools"} for “
            {query}”
          </p>
          {found.length ? (
            <div className="stagger grid grid-cols-3 gap-3 max-[1000px]:grid-cols-2 max-[600px]:grid-cols-1">
              {found.map((t) => (
                <ToolCard key={t.slug} tool={t} />
              ))}
            </div>
          ) : (
            <div className="rounded-[20px] bg-surface p-8 text-center shadow-card">
              <p className="m-0 text-[15px] text-text">No tool for that yet.</p>
              <button
                type="button"
                onClick={() => setAsk(true)}
                className="mt-3 text-[14px] text-brand-text hover:underline"
              >
                Tell us what you need and we&rsquo;ll build it
              </button>
            </div>
          )}
        </section>
      ) : (
        <>
          {/* Quick start + your shelf */}
          <section
            aria-label="Start here"
            className="mb-10 grid grid-cols-[minmax(0,1fr)_280px] gap-3 max-[1000px]:grid-cols-1"
          >
            <div className="stagger grid grid-cols-2 gap-3 max-[600px]:grid-cols-1">
              {quickStart.map((slug) => {
                const t = toolBySlug(slug)!;
                return (
                  <Link
                    key={slug}
                    href={`/tools/${slug}`}
                    className="group/quick spotlight relative flex items-center gap-4 overflow-hidden rounded-[22px] bg-surface p-5 shadow-card transition-colors hover:bg-surface-raised"
                  >
                    <span
                      className={`grid size-13 shrink-0 place-items-center rounded-2xl transition-transform duration-500 ease-(--ease-out-expo) group-hover/quick:-rotate-6 group-hover/quick:scale-105 ${tint[t.hue].tile}`}
                    >
                      <t.Icon size={26} />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[16px] leading-snug font-medium tracking-[-0.02em] text-ink">
                        {t.job}
                      </span>
                      <span className="mt-0.5 block font-mono text-[12px] text-faint">
                        {t.name.toLowerCase()}
                      </span>
                    </span>
                    <ArrowRight
                      size={16}
                      className="ml-auto shrink-0 text-faint transition-transform group-hover/quick:translate-x-0.5 group-hover/quick:text-ink"
                    />
                  </Link>
                );
              })}
            </div>
            <div className="grid content-start gap-3">
              <Shelf
                title="pinned"
                slugs={pinned}
                empty="Pin a tool to keep it here."
              />
              <Shelf
                title="recent"
                slugs={recent.slice(0, 4)}
                empty="Tools you open show up here."
              />
            </div>
          </section>

          {/* Categories */}
          {(Object.keys(toolCategories) as ToolCategory[]).map((cat) => (
            <section key={cat} aria-labelledby={`cat-${cat}`} className="mb-10">
              <div className="mb-3.5">
                <h2
                  id={`cat-${cat}`}
                  className="m-0 text-[20px] font-medium tracking-[-0.03em]"
                >
                  {toolCategories[cat].name}
                </h2>
                <p className="m-0 mt-0.5 text-[14px] text-muted">
                  {toolCategories[cat].hint}
                </p>
              </div>
              <div className="stagger grid grid-cols-3 gap-3 max-[1000px]:grid-cols-2 max-[600px]:grid-cols-1">
                {tools
                  .filter((t) => t.category === cat)
                  .map((t) => (
                    <ToolCard key={t.slug} tool={t} />
                  ))}
              </div>
            </section>
          ))}
        </>
      )}

      {/* The social layer */}
      <section
        aria-labelledby="proof-title"
        className="relative overflow-hidden rounded-[28px] bg-surface p-8 shadow-card max-[760px]:p-6"
      >
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-8 max-[900px]:grid-cols-1">
          <div>
            <h2
              id="proof-title"
              className="m-0 text-[30px] leading-tight font-medium tracking-[-0.045em]"
            >
              Every answer can be{" "}
              <span className="text-faint">proof of work.</span>
            </h2>
            <ol className="m-0 mt-5 grid list-none grid-cols-3 gap-3 p-0 max-[760px]:grid-cols-1">
              {[
                ["01", "Run a tool", "Your numbers never leave the browser."],
                [
                  "02",
                  "Post the result",
                  "One click: your goal, split or launch copy.",
                ],
                [
                  "03",
                  "Builders notice",
                  "It lands in the feed and on your profile.",
                ],
              ].map(([n, title, body]) => (
                <li key={n} className="rounded-2xl bg-black/20 p-4">
                  <span className="font-mono text-[12px] text-brand-text">
                    {n}
                  </span>
                  <span className="mt-2 block text-[15px] font-medium text-ink">
                    {title}
                  </span>
                  <span className="mt-1 block text-[13px] leading-snug text-muted">
                    {body}
                  </span>
                </li>
              ))}
            </ol>
          </div>
          <div className="flex flex-col gap-2.5">
            <Link
              href="/pricing"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-[14.5px] font-medium whitespace-nowrap text-primary-ink transition-colors hover:bg-primary-hover"
            >
              <Rocket size={16} /> See Pro tools
            </Link>
            <button
              type="button"
              onClick={() => setAsk(true)}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-surface-raised px-5 text-[14.5px] font-medium whitespace-nowrap text-text transition-colors hover:bg-surface-hover"
            >
              <Ask size={16} /> Request a tool
            </button>
          </div>
        </div>
      </section>
      <FeedbackDialog open={ask} onClose={() => setAsk(false)} path="/tools" />
    </div>
  );
}
