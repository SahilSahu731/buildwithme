"use client";

import { useId } from "react";
import type { Tint } from "@/lib/tints";

/*
 * BuildWithMe's illustration language: everything is drawn from the same
 * rounded block as the five-block logo. Colours come from the theme hues, so
 * art always matches the meaning of the thing it illustrates.
 */

const hue: Record<Tint, string> = {
  clay: "var(--color-brand)",
  gold: "var(--color-gold)",
  mint: "var(--color-mint)",
  azure: "var(--color-azure)",
  iris: "var(--color-iris)",
  rose: "var(--color-rose)",
};
const soft: Record<Tint, string> = {
  clay: "var(--color-brand-soft)",
  gold: "var(--color-gold-soft)",
  mint: "var(--color-mint-soft)",
  azure: "var(--color-azure-soft)",
  iris: "var(--color-iris-soft)",
  rose: "var(--color-rose-soft)",
};
const CREAM = "var(--color-ink)";

type ArtProps = { className?: string };

/** A small deterministic PRNG, so generated art is stable per seed. */
export function seeded(seed: string) {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  let a = h >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Ship week: a rising stack of weeks, flag on the latest. */
export function ShipArt({ className = "" }: ArtProps) {
  const heights = [1, 1, 2, 3, 4];
  return (
    <svg viewBox="0 0 240 120" className={className} aria-hidden="true">
      <rect
        x="40"
        y="110"
        width="160"
        height="2"
        rx="1"
        fill={CREAM}
        opacity=".06"
      />
      {heights.map((h, i) =>
        Array.from({ length: h }, (_, j) => (
          <rect
            key={`${i}-${j}`}
            x={70 + 21 * i}
            y={92 - 21 * j}
            width="16"
            height="16"
            rx="5"
            fill={hue.mint}
            opacity={0.22 + i * 0.19}
          />
        )),
      )}
      <rect
        x="175"
        y="92"
        width="16"
        height="16"
        rx="5"
        fill="none"
        stroke={hue.mint}
        strokeOpacity=".45"
        strokeDasharray="3 3"
      />
      <rect
        x="161"
        y="6"
        width="2"
        height="22"
        rx="1"
        fill={CREAM}
        opacity=".8"
      />
      <path d="M163 6 L181 11 L163 16 Z" fill={CREAM} />
      <rect x="186" y="20" width="5" height="5" rx="1.5" fill={hue.mint} />
      <rect
        x="194"
        y="10"
        width="3"
        height="3"
        rx="1"
        fill={hue.mint}
        opacity=".6"
      />
      <rect
        x="44"
        y="74"
        width="5"
        height="5"
        rx="1.5"
        fill={CREAM}
        opacity=".15"
      />
    </svg>
  );
}

/** Feedback swap: two products trading honest reviews. */
export function SwapArt({ className = "" }: ArtProps) {
  return (
    <svg viewBox="0 0 240 120" className={className} aria-hidden="true">
      {[
        [26, hue.gold],
        [134, hue.azure],
      ].map(([x, color]) => (
        <g key={x as number} transform={`translate(${x} 28)`}>
          <rect width="80" height="64" rx="12" fill={CREAM} opacity=".06" />
          <rect
            x="10"
            y="10"
            width="16"
            height="16"
            rx="5"
            fill={color as string}
          />
          <rect
            x="32"
            y="12"
            width="34"
            height="4"
            rx="2"
            fill={CREAM}
            opacity=".28"
          />
          <rect
            x="32"
            y="20"
            width="22"
            height="4"
            rx="2"
            fill={CREAM}
            opacity=".14"
          />
          <rect
            x="10"
            y="38"
            width="58"
            height="4"
            rx="2"
            fill={CREAM}
            opacity=".14"
          />
          <rect
            x="10"
            y="47"
            width="42"
            height="4"
            rx="2"
            fill={CREAM}
            opacity=".1"
          />
        </g>
      ))}
      <path
        d="M96 22 C 108 6, 132 6, 144 22"
        fill="none"
        stroke={hue.gold}
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path
        d="M138 15 L145 23 L135 24"
        fill="none"
        stroke={hue.gold}
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M144 98 C 132 114, 108 114, 96 98"
        fill="none"
        stroke={hue.azure}
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path
        d="M102 105 L95 97 L105 96"
        fill="none"
        stroke={hue.azure}
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M140 41 l3 3 l6 -6"
        fill="none"
        stroke="var(--color-canvas)"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Build together: two builders' blocks joined by a shared goal. */
export function TogetherArt({ className = "" }: ArtProps) {
  const plus = (cx: number, cy: number, color: string, key: string) =>
    [
      [0, 0, 1],
      [-17, 0, 0.55],
      [17, 0, 0.55],
      [0, -17, 0.55],
      [0, 17, 0.55],
    ].map(([dx, dy, o], i) => (
      <rect
        key={`${key}${i}`}
        x={cx + dx - 7}
        y={cy + dy - 7}
        width="14"
        height="14"
        rx="4.5"
        fill={color}
        opacity={o}
      />
    ));
  return (
    <svg viewBox="0 0 240 120" className={className} aria-hidden="true">
      <path
        d="M78 60 H162"
        stroke={CREAM}
        strokeOpacity=".14"
        strokeWidth="2"
        strokeDasharray="2 5"
        strokeLinecap="round"
      />
      {plus(76, 60, hue.iris, "a")}
      {plus(164, 60, hue.clay, "b")}
      <rect x="111" y="51" width="18" height="18" rx="6" fill={CREAM} />
      <path
        d="M115.5 60.5 l3 3 l6 -6.5"
        fill="none"
        stroke="var(--color-canvas)"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect
        x="112"
        y="24"
        width="6"
        height="6"
        rx="2"
        fill={hue.iris}
        opacity=".5"
      />
      <rect
        x="124"
        y="92"
        width="6"
        height="6"
        rx="2"
        fill={hue.clay}
        opacity=".5"
      />
    </svg>
  );
}

/** Empty states: an unfinished plus, one block on its way in. */
export function EmptyArt({
  className = "",
  tone = "clay",
}: ArtProps & { tone?: Tint }) {
  const slots = [
    [62, 22],
    [84, 44],
    [62, 66],
    [40, 44],
  ];
  return (
    <svg viewBox="0 0 160 110" className={className} aria-hidden="true">
      {slots.map(([x, y], i) => (
        <rect
          key={i}
          x={x}
          y={y}
          width="18"
          height="18"
          rx="6"
          fill={i === 2 ? CREAM : "none"}
          opacity={i === 2 ? 0.14 : 1}
          stroke={i === 2 ? "none" : CREAM}
          strokeOpacity=".2"
          strokeDasharray="3 3"
        />
      ))}
      <rect x="62" y="44" width="18" height="18" rx="6" fill={hue[tone]} />
      <g transform="rotate(14 120 22)">
        <rect
          x="111"
          y="13"
          width="18"
          height="18"
          rx="6"
          fill={CREAM}
          opacity=".9"
        />
      </g>
      <path
        d="M104 36 l-8 8 M110 42 l-5 5"
        stroke={CREAM}
        strokeOpacity=".25"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * A project's cover: a generated field of blocks in the project's hue, with
 * the plus motif somewhere on the right. The same name always draws the same
 * cover.
 */
export function ProjectCover({
  seed,
  tone,
  className = "",
  rows = 5,
  cols = 16,
}: {
  seed: string;
  tone: Tint;
  className?: string;
  rows?: number;
  cols?: number;
}) {
  const id = useId().replace(/:/g, "");
  const rand = seeded(seed);
  const step = 30;
  const size = 22;
  const px = Math.floor(cols * 0.45) + Math.floor(rand() * (cols * 0.35));
  const py = 1 + Math.floor(rand() * Math.max(1, rows - 2));
  const plusCells = new Map<string, number>([
    [`${px},${py}`, 2],
    [`${px - 1},${py}`, 1],
    [`${px + 1},${py}`, 1],
    [`${px},${py - 1}`, 1],
    [`${px},${py + 1}`, 1],
  ]);
  const cells: { x: number; y: number; fill: string; o: number }[] = [];
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const roll = rand();
      const p = plusCells.get(`${c},${r}`);
      const x = c * step + 6;
      const y = r * step + 6;
      if (p === 2) cells.push({ x, y, fill: CREAM, o: 0.95 });
      else if (p === 1) cells.push({ x, y, fill: hue[tone], o: 1 });
      else if (roll < 0.14) cells.push({ x, y, fill: hue[tone], o: 0.55 });
      else if (roll < 0.42) cells.push({ x, y, fill: hue[tone], o: 0.16 });
      else if (roll < 0.52) cells.push({ x, y, fill: CREAM, o: 0.05 });
    }
  const w = cols * step + 6;
  const h = rows * step + 6;
  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      preserveAspectRatio="xMidYMid slice"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`f${id}`} x1="0" x2="1">
          <stop offset="0" stopColor={soft[tone]} stopOpacity=".95" />
          <stop offset=".45" stopColor={soft[tone]} stopOpacity=".35" />
          <stop offset="1" stopColor={soft[tone]} stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect width={w} height={h} fill={soft[tone]} />
      {cells.map((b, i) => (
        <rect
          key={i}
          x={b.x}
          y={b.y}
          width={size}
          height={size}
          rx="7"
          fill={b.fill}
          opacity={b.o}
        />
      ))}
      <rect width={w} height={h} fill={`url(#f${id})`} />
    </svg>
  );
}

/**
 * Promotion: a product lifting off a field of builders. The clay block
 * floats; in a `group/promo` it climbs higher on hover.
 */
export function PromoArt({ className = "" }: ArtProps) {
  const crowd = [
    [26, 0.1],
    [48, 0.16],
    [70, 0.24],
    [92, 0.4],
    [136, 0.4],
    [158, 0.24],
    [180, 0.16],
    [202, 0.1],
  ];
  return (
    <svg viewBox="0 0 240 120" className={className} aria-hidden="true">
      {crowd.map(([x, o], i) => (
        <rect
          key={x}
          x={x}
          y="92"
          width="14"
          height="14"
          rx="4.5"
          fill={i % 3 === 1 ? hue.gold : CREAM}
          opacity={o}
        />
      ))}
      <rect
        x="109"
        y="88"
        width="22"
        height="18"
        rx="6"
        fill={CREAM}
        opacity=".9"
      />
      <g className="transition-transform duration-700 ease-(--ease-out-expo) group-hover/promo:-translate-y-2">
        <g style={{ animation: "float 4s ease-in-out infinite" }}>
          <path
            d="M114 74 v-8 M120 78 v-14 M126 74 v-8"
            stroke={hue.clay}
            strokeOpacity=".45"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeDasharray="2 4"
          />
          <rect x="106" y="22" width="28" height="28" rx="9" fill={hue.clay} />
          <rect
            x="114"
            y="30"
            width="12"
            height="12"
            rx="4"
            fill={CREAM}
            opacity=".95"
          />
        </g>
      </g>
      <rect
        x="66"
        y="30"
        width="7"
        height="7"
        rx="2.5"
        fill={hue.gold}
        opacity=".7"
      />
      <rect
        x="168"
        y="20"
        width="5"
        height="5"
        rx="2"
        fill={CREAM}
        opacity=".35"
      />
      <rect
        x="160"
        y="52"
        width="8"
        height="8"
        rx="3"
        fill={hue.rose}
        opacity=".6"
      />
      <rect
        x="78"
        y="58"
        width="5"
        height="5"
        rx="2"
        fill={CREAM}
        opacity=".25"
      />
    </svg>
  );
}
