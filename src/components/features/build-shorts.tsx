"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import {
  PiArrowRight as ArrowRight,
  PiCaretLeftBold as Prev,
  PiCaretRightBold as Next,
  PiCaretUpBold as Up,
  PiCheckBold as Check,
  PiFlameDuotone as Flame,
  PiLinkBold as LinkIcon,
  PiPauseFill as Pause,
  PiPlayFill as Play,
  PiXBold as Close,
} from "react-icons/pi";
import { useWorkspace } from "@/components/providers/workspace-provider";
import { Avatar } from "@/components/ui/avatar";
import { ProjectCover } from "@/components/ui/art";
import { buildShorts, shortLabel, type Short } from "@/lib/shorts";
import { coverTint, tint } from "@/lib/tints";
import { relativeTime } from "@/lib/utils";

/** How long each short plays in the row, and in the full-screen player. */
const ROW_MS = 4500;
const VIEW_MS = 7000;

/** Soft hue wash behind each kind of short. */
const wash: Record<Short["hue"], string> = {
  clay: "from-brand/30",
  gold: "from-gold/25",
  mint: "from-mint/25",
  azure: "from-azure/25",
  iris: "from-iris/30",
  rose: "from-rose/25",
};

function prefersStill() {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ||
    document.documentElement.dataset.motion === "calm"
  );
}

/* --------------------------------------------------------------------------
 * Scenes. Each one is laid out in `em` so the same scene works in a small
 * card and in the full-screen player. Animations only run while `playing`;
 * otherwise the scene rests on its final frame.
 * ------------------------------------------------------------------------ */

const play = (on: boolean, animation: string, delay = 0): CSSProperties =>
  on ? { animation, animationDelay: `${delay}ms` } : {};

function ShipScene({
  short,
  on,
}: {
  short: Short & { kind: "ship" };
  on: boolean;
}) {
  const lines: [ReactNode, number][] = [
    [
      <>
        <span className="text-mint-text">$</span> git commit -m &ldquo;
        {short.goal}&rdquo;
      </>,
      150,
    ],
    [
      <>
        <span className="text-mint-text">$</span> git push origin main
      </>,
      1100,
    ],
  ];
  return (
    <div className="mx-[1.1em] rounded-[1em] bg-black/50 p-[1em] font-mono text-[0.95em] leading-[1.75] shadow-[inset_0_1px_0_#ffffff10]">
      <div className="mb-[0.7em] flex gap-[0.4em]" aria-hidden="true">
        <i className="size-[0.6em] rounded-full bg-rose/70" />
        <i className="size-[0.6em] rounded-full bg-gold/70" />
        <i className="size-[0.6em] rounded-full bg-mint/70" />
      </div>
      {lines.map(([text, delay], i) => (
        <p
          key={i}
          className="m-0 truncate text-text"
          style={play(on, "type-in 0.9s steps(26, end) both", delay)}
        >
          {text}
        </p>
      ))}
      <p
        className="m-0 flex items-center gap-[0.4em] text-mint-text"
        style={play(on, "fade-in 0.4s ease-out both", 2100)}
      >
        <Check className="shrink-0" /> shipped
        {short.proof ? " · proof linked" : ""}
        <span
          aria-hidden="true"
          className="ml-[0.1em] inline-block h-[1.1em] w-[0.5em] bg-mint-text/80 [animation:caret_1s_steps(1)_infinite]"
        />
      </p>
    </div>
  );
}

function CountTo({ value, on }: { value: number; on: boolean }) {
  const [shown, setShown] = useState(value);
  useEffect(() => {
    if (!on || prefersStill()) {
      setShown(value);
      return;
    }
    let frame = 0;
    const start = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - start - 300) / 1600);
      setShown(Math.round(value * Math.max(0, 1 - (1 - p) ** 3)));
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [on, value]);
  return <>{shown}</>;
}

function LaunchScene({
  short,
  on,
}: {
  short: Short & { kind: "launch" };
  on: boolean;
}) {
  const hue = short.project ? coverTint[short.project.cover] : "rose";
  return (
    <div className="flex flex-col items-center gap-[1em]">
      <div
        className="relative w-[78%] overflow-hidden rounded-[1em] bg-black/40 shadow-[inset_0_1px_0_#ffffff10]"
        style={play(on, "proof-in 0.7s var(--ease-out-expo) both", 100)}
      >
        <ProjectCover
          seed={short.project?.id ?? short.id}
          tone={hue}
          rows={4}
          cols={10}
          className="h-[5.5em] w-full"
        />
        <span className="absolute bottom-[0.6em] left-[0.7em] rounded-full bg-black/60 px-[0.6em] py-[0.15em] font-mono text-[0.8em] text-text">
          {short.project?.name ?? "launch"}
        </span>
      </div>
      <div
        className="flex items-center gap-[0.6em] rounded-[0.9em] bg-black/45 py-[0.5em] pr-[1em] pl-[0.6em]"
        style={play(
          on,
          "block-pop 0.5s cubic-bezier(0.34,1.56,0.64,1) both",
          600,
        )}
      >
        <span className="grid size-[2em] place-items-center rounded-[0.6em] bg-rose text-[1em] text-black">
          <Up />
        </span>
        <span className="font-mono text-[1.5em] leading-none font-medium tabular-nums text-ink">
          <CountTo value={short.upvotes} on={on} />
        </span>
      </div>
    </div>
  );
}

function StreakScene({
  short,
  on,
}: {
  short: Short & { kind: "streak" };
  on: boolean;
}) {
  const max = Math.max(1, ...short.graph);
  return (
    <div className="flex flex-col items-center gap-[1em] px-[1.2em]">
      <div
        className="flex items-center gap-[0.3em] text-gold-text"
        style={play(
          on,
          "block-pop 0.5s cubic-bezier(0.34,1.56,0.64,1) both",
          1300,
        )}
      >
        <Flame className="text-[2.2em]" />
        <span className="font-mono text-[2.4em] leading-none font-medium tabular-nums text-ink">
          {short.weeks}
        </span>
      </div>
      <div
        className="flex h-[4.5em] w-full items-end gap-[0.3em]"
        aria-hidden="true"
      >
        {short.graph.map((n, i) => (
          <span
            key={i}
            className={`flex-1 origin-bottom rounded-[0.25em] ${n ? "bg-gold" : "bg-white/10"}`}
            style={{
              height: n ? `${40 + (n / max) * 60}%` : "18%",
              ...play(on, "bar-up 0.5s var(--ease-out-expo) both", 80 * i),
            }}
          />
        ))}
      </div>
      <span className="font-mono text-[0.8em] text-muted">last 12 weeks</span>
    </div>
  );
}

function SprintScene({
  short,
  on,
}: {
  short: Short & { kind: "sprint" };
  on: boolean;
}) {
  return (
    <div className="flex flex-col items-center gap-[1.1em] px-[1.2em]">
      <div className="flex items-center">
        <span
          className="rounded-full ring-[0.2em] ring-black/40"
          style={play(on, "meet-left 0.8s var(--ease-out-expo) both", 100)}
        >
          <Avatar profile={short.who} size={44} />
        </span>
        <span
          className="z-1 -mx-[0.5em] grid size-[1.9em] place-items-center rounded-full bg-iris text-[0.9em] text-black"
          style={play(
            on,
            "block-pop 0.45s cubic-bezier(0.34,1.56,0.64,1) both",
            800,
          )}
        >
          <LinkIcon />
        </span>
        <span
          className="rounded-full ring-[0.2em] ring-black/40"
          style={play(on, "meet-right 0.8s var(--ease-out-expo) both", 100)}
        >
          <Avatar profile={short.partner} size={44} />
        </span>
      </div>
      <div className="grid w-full grid-cols-7 gap-[0.3em]" aria-hidden="true">
        {Array.from({ length: short.total }, (_, i) => (
          <span
            key={i}
            className={`aspect-square rounded-[0.3em] ${i < short.day ? "bg-iris" : "bg-white/10"}`}
            style={
              i < short.day
                ? play(on, "block-pop 0.35s ease-out both", 900 + 90 * i)
                : undefined
            }
          />
        ))}
      </div>
      <span className="font-mono text-[0.8em] text-muted">
        day {short.day}/{short.total}
      </span>
    </div>
  );
}

function ReviewScene({
  short,
  on,
}: {
  short: Short & { kind: "review" };
  on: boolean;
}) {
  // The shape of a review, never its words: reviews stay private.
  const rows = ["what I expected", "where I got stuck", "fix this next"];
  return (
    <div className="mx-[1.1em] rounded-[1em] bg-black/45 p-[1em] shadow-[inset_0_1px_0_#ffffff10]">
      {rows.map((row, i) => (
        <div
          key={row}
          className="flex items-center gap-[0.6em] py-[0.35em]"
          style={play(on, "row-in 0.4s ease-out both", 200 + 450 * i)}
        >
          <span
            className="grid size-[1.4em] shrink-0 place-items-center rounded-[0.4em] bg-azure text-[0.8em] text-black"
            style={play(
              on,
              "block-pop 0.4s cubic-bezier(0.34,1.56,0.64,1) both",
              400 + 450 * i,
            )}
          >
            <Check />
          </span>
          <span className="font-mono text-[0.85em] text-text">{row}</span>
        </div>
      ))}
      <div
        className="mt-[0.6em] flex items-center justify-between border-t border-white/10 pt-[0.6em] font-mono text-[0.8em]"
        style={play(on, "fade-in 0.4s ease-out both", 1700)}
      >
        <span className="text-muted">{short.given} given</span>
        <span className="text-azure-text">{short.helpful} helpful</span>
      </div>
    </div>
  );
}

function LookingScene({
  short,
  on,
}: {
  short: Short & { kind: "looking" };
  on: boolean;
}) {
  return (
    <div className="flex flex-col items-center gap-[0.9em] px-[1em]">
      <span
        style={play(
          on,
          "block-pop 0.5s cubic-bezier(0.34,1.56,0.64,1) both",
          100,
        )}
      >
        <Avatar profile={short.who} size={56} />
      </span>
      <span className="font-mono text-[0.8em] text-muted">looking for</span>
      <div className="flex flex-wrap justify-center gap-[0.35em]">
        {short.skills.map((s, i) => (
          <span
            key={s}
            className="rounded-full bg-brand-soft px-[0.7em] py-[0.2em] text-[0.85em] text-brand-text"
            style={play(
              on,
              "rise 0.5s var(--ease-out-expo) both",
              500 + 200 * i,
            )}
          >
            {s}
          </span>
        ))}
      </div>
    </div>
  );
}

function Scene({ short, on }: { short: Short; on: boolean }) {
  switch (short.kind) {
    case "ship":
      return <ShipScene short={short} on={on} />;
    case "launch":
      return <LaunchScene short={short} on={on} />;
    case "streak":
      return <StreakScene short={short} on={on} />;
    case "sprint":
      return <SprintScene short={short} on={on} />;
    case "review":
      return <ReviewScene short={short} on={on} />;
    case "looking":
      return <LookingScene short={short} on={on} />;
  }
}

/** The face of a short: shared by the row and the player. */
function ShortFace({
  short,
  playing,
  top,
  big = false,
}: {
  short: Short;
  playing: boolean;
  /** The progress segments, drawn above the author line. */
  top: ReactNode;
  big?: boolean;
}) {
  const first = short.who.name.split(" ")[0];
  return (
    <div
      className={`relative flex h-full flex-col overflow-hidden bg-surface bg-linear-to-b ${wash[short.hue]} to-surface to-70% ${big ? "text-[18px]" : "text-[10px]"}`}
    >
      <div className="blueprint pointer-events-none absolute inset-0 opacity-60" />
      <div className="relative z-1 px-[1.1em] pt-[1.1em]">
        {top}
        <div className="mt-[0.9em] flex items-center gap-[0.6em]">
          <Avatar profile={short.who} size={big ? 33 : 23} />
          <span className="min-w-0 truncate text-[1.25em] font-medium text-ink">
            {big ? short.who.name : first}
          </span>
          {short.at && (
            <span
              className="ml-auto shrink-0 font-mono text-[1em] text-faint"
              suppressHydrationWarning
            >
              {relativeTime(short.at)}
            </span>
          )}
        </div>
      </div>
      <div className="relative z-1 flex min-h-0 flex-1 items-center overflow-hidden py-[0.6em]">
        <div className="w-full min-w-0">
          <Scene short={short} on={playing} />
        </div>
      </div>
      <div className="relative z-1 bg-linear-to-t from-black/70 to-transparent px-[1.1em] pt-[2em] pb-[1.1em]">
        <span
          className={`mb-[0.4em] inline-flex items-center gap-[0.4em] font-mono text-[0.95em] ${tint[short.hue].text}`}
        >
          <i
            className={`size-[0.55em] rounded-full ${tint[short.hue].solid}`}
          />
          {shortLabel[short.kind]}
        </span>
        <p
          className={`m-0 line-clamp-2 leading-snug font-medium text-ink ${big ? "text-[1.5em]" : "text-[1.4em]"}`}
        >
          {short.title}
        </p>
      </div>
    </div>
  );
}

/* --------------------------------------------------------------------------
 * The full-screen player.
 * ------------------------------------------------------------------------ */

function ShortPlayer({
  shorts,
  index,
  onIndex,
  onClose,
}: {
  shorts: Short[];
  index: number;
  onIndex: (i: number) => void;
  onClose: () => void;
}) {
  const [paused, setPaused] = useState(false);
  const [held, setHeld] = useState(false);
  const [progress, setProgress] = useState(0);
  const closeRef = useRef<HTMLButtonElement>(null);
  const short = shorts[index];
  const stopped = paused || held;

  const go = useCallback(
    (to: number) => {
      if (to < 0) return;
      if (to >= shorts.length) onClose();
      else onIndex(to);
    },
    [shorts.length, onClose, onIndex],
  );

  // Progress for the current short; resumes where it left off after a pause.
  const elapsed = useRef(0);
  useEffect(() => {
    elapsed.current = 0;
    setProgress(0);
  }, [index]);
  useEffect(() => {
    if (stopped || prefersStill()) return;
    let frame = 0;
    let last = performance.now();
    const tick = (t: number) => {
      elapsed.current = Math.min(1, elapsed.current + (t - last) / VIEW_MS);
      last = t;
      setProgress(elapsed.current);
      if (elapsed.current >= 1) go(index + 1);
      else frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [stopped, index, go]);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = overflow;
      previous?.focus?.();
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight") go(index + 1);
      else if (e.key === "ArrowLeft") go(index - 1);
      else if (e.key === " " && e.target === document.body) {
        e.preventDefault();
        setPaused((p) => !p);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, go, onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Build short ${index + 1} of ${shorts.length}: ${short.who.name}, ${short.title}`}
      className="fixed inset-0 z-90 grid animate-[fade-in_0.25s_ease-out_both] place-items-center bg-[#0b0b0ae6] backdrop-blur-xl"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <button
        ref={closeRef}
        type="button"
        aria-label="Close"
        onClick={onClose}
        className="absolute top-5 right-5 grid size-11 place-items-center rounded-full bg-white/10 text-ink transition-colors hover:bg-white/20"
      >
        <Close size={18} />
      </button>
      <div className="flex items-center gap-5">
        <button
          type="button"
          aria-label="Previous short"
          onClick={() => go(index - 1)}
          disabled={index === 0}
          className="grid size-11 place-items-center rounded-full bg-white/10 text-ink transition-colors hover:bg-white/20 disabled:opacity-0 max-[600px]:hidden"
        >
          <Prev size={18} />
        </button>
        <div
          key={short.id}
          className="relative aspect-[9/16] h-[min(82svh,660px)] animate-[proof-in_0.45s_var(--ease-out-expo)_both] overflow-hidden rounded-[26px] shadow-float max-[600px]:h-[min(86svh,620px)]"
          onPointerDown={() => setHeld(true)}
          onPointerUp={() => setHeld(false)}
          onPointerLeave={() => setHeld(false)}
        >
          <ShortFace
            short={short}
            playing
            big
            top={
              <div className="flex gap-[0.3em]" aria-hidden="true">
                {shorts.map((s, i) => (
                  <span
                    key={s.id}
                    className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/20"
                  >
                    <span
                      className="block h-full origin-left bg-white"
                      style={{
                        transform: `scaleX(${i < index ? 1 : i === index ? progress : 0})`,
                      }}
                    />
                  </span>
                ))}
              </div>
            }
          />
          {/* Tap the left or right third to step through, like a story. */}
          <button
            type="button"
            tabIndex={-1}
            aria-hidden="true"
            className="absolute inset-y-16 left-0 w-1/3 bg-transparent"
            onClick={() => go(index - 1)}
          />
          <button
            type="button"
            tabIndex={-1}
            aria-hidden="true"
            className="absolute inset-y-16 right-0 w-1/3 bg-transparent"
            onClick={() => go(index + 1)}
          />
          <div className="absolute inset-x-4 bottom-4 z-2 flex gap-2 opacity-0 transition-opacity [div:hover>&]:opacity-100 focus-within:opacity-100 max-[600px]:opacity-100">
            <Link
              href={short.href}
              onClick={onClose}
              className="group/cta inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-[14px] font-medium text-primary-ink transition-colors hover:bg-primary-hover"
            >
              {short.cta}
              <ArrowRight
                size={14}
                className="transition-transform group-hover/cta:translate-x-0.5"
              />
            </Link>
            <button
              type="button"
              aria-label={paused ? "Play" : "Pause"}
              onClick={() => setPaused((p) => !p)}
              className="grid size-10 place-items-center rounded-xl bg-black/60 text-ink transition-colors hover:bg-black/80"
            >
              {paused ? <Play size={14} /> : <Pause size={14} />}
            </button>
          </div>
        </div>
        <button
          type="button"
          aria-label="Next short"
          onClick={() => go(index + 1)}
          className="grid size-11 place-items-center rounded-full bg-white/10 text-ink transition-colors hover:bg-white/20 max-[600px]:hidden"
        >
          <Next size={18} />
        </button>
      </div>
    </div>
  );
}

/* --------------------------------------------------------------------------
 * The row on Home.
 * ------------------------------------------------------------------------ */

export function BuildShorts() {
  const { data, me, loading } = useWorkspace();
  // Time-based content renders after mount so server and client agree.
  const [now, setNow] = useState<Date>();
  useEffect(() => setNow(new Date()), []);
  const shorts = useMemo(
    () => (now && !loading ? buildShorts(data, me.id, now) : []),
    [data, me.id, now, loading],
  );
  const [active, setActive] = useState(0);
  const [hovered, setHovered] = useState<number | null>(null);
  const [open, setOpen] = useState<number | null>(null);
  const [visible, setVisible] = useState(true);
  const [still, setStill] = useState(false);
  const rowRef = useRef<HTMLDivElement>(null);
  const playing = hovered ?? active;

  useEffect(() => setStill(prefersStill()), []);
  useEffect(() => {
    const el = rowRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, [shorts.length]);
  // One short plays at a time; the row moves on by itself while nobody is
  // pointing at it, it is on screen, and the player is closed.
  useEffect(() => {
    if (still || !visible || hovered !== null || open !== null) return;
    if (shorts.length < 2) return;
    const t = window.setTimeout(
      () => setActive((a) => (a + 1) % shorts.length),
      ROW_MS,
    );
    return () => window.clearTimeout(t);
  }, [active, hovered, open, visible, still, shorts.length]);

  if (!now || loading)
    return (
      <div
        className="mb-8 grid grid-cols-5 gap-3 max-[760px]:flex max-[760px]:overflow-hidden"
        aria-hidden="true"
      >
        {Array.from({ length: 5 }, (_, i) => (
          <div
            key={i}
            className="aspect-[9/16] animate-pulse rounded-[20px] bg-surface max-[760px]:w-36 max-[760px]:shrink-0"
          />
        ))}
      </div>
    );
  if (!shorts.length) return null;

  return (
    <section aria-labelledby="shorts-title" className="mb-8">
      <div className="mb-3.5 flex items-end justify-between gap-3">
        <div>
          <h2
            id="shorts-title"
            className="m-0 text-[19px] font-medium tracking-[-0.03em]"
          >
            Build shorts
          </h2>
          <p className="m-0 mt-0.5 font-mono text-[12px] text-faint">
            this week, in {shorts.length} stories
          </p>
        </div>
        <button
          type="button"
          onClick={() => setOpen(0)}
          className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[13px] text-muted transition-colors hover:bg-surface hover:text-ink"
        >
          <Play size={11} />
          Watch all
        </button>
      </div>
      <div
        ref={rowRef}
        className="grid grid-cols-5 gap-3 max-[760px]:-mx-5 max-[760px]:flex max-[760px]:snap-x max-[760px]:snap-mandatory max-[760px]:overflow-x-auto max-[760px]:px-5 max-[760px]:[scrollbar-width:none]"
        onMouseLeave={() => setHovered(null)}
      >
        {shorts.map((short, i) => {
          const on = i === playing;
          return (
            <button
              key={short.id}
              type="button"
              aria-label={`Watch ${short.who.name}: ${short.title}`}
              onClick={() => setOpen(i)}
              onMouseEnter={() => setHovered(i)}
              onFocus={() => setHovered(i)}
              onBlur={() => setHovered(null)}
              className={`group/short relative aspect-[9/16] min-w-0 overflow-hidden rounded-[20px] text-left shadow-card transition-[translate,opacity] duration-500 ease-(--ease-out-expo) max-[760px]:w-38 max-[760px]:shrink-0 max-[760px]:snap-start ${on ? "-translate-y-1 opacity-100" : "opacity-75 hover:opacity-100"}`}
              style={{
                animation: `rise 0.6s var(--ease-out-expo) ${i * 70}ms both`,
              }}
            >
              <ShortFace
                short={short}
                playing={on && !still}
                top={
                  <span
                    className="block h-[3px] overflow-hidden rounded-full bg-white/20"
                    aria-hidden="true"
                  >
                    <span
                      key={on ? `on-${active}-${hovered}` : "off"}
                      className="block h-full origin-left bg-white"
                      style={
                        on && !still && hovered === null
                          ? { animation: `grow ${ROW_MS}ms linear both` }
                          : { transform: `scaleX(${on ? 1 : 0})` }
                      }
                    />
                  </span>
                }
              />
            </button>
          );
        })}
      </div>
      {open !== null && (
        <ShortPlayer
          shorts={shorts}
          index={open}
          onIndex={setOpen}
          onClose={() => setOpen(null)}
        />
      )}
    </section>
  );
}
