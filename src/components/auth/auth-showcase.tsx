"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { seeded } from "@/components/ui/art";
import type { Tint } from "@/lib/tints";

const hue: Record<Tint, string> = {
  clay: "var(--color-brand)",
  gold: "var(--color-gold)",
  mint: "var(--color-mint)",
  azure: "var(--color-azure)",
  iris: "var(--color-iris)",
  rose: "var(--color-rose)",
};
const CREAM = "var(--color-ink)";

/** The hues take turns lighting up across the field. */
const tones: Tint[] = ["mint", "gold", "iris", "rose", "azure"];
const DWELL = 3600;

type Cell = {
  x: number;
  y: number;
  cx: number;
  cy: number;
  fill: string;
  tone?: Tint;
  base: number;
  d: number;
  logo: boolean;
};

/** The block field: the logo at the centre of a field of builders. */
function useCells() {
  return useMemo(() => {
    const rand = seeded("buildwithme");
    const tones: Tint[] = ["mint", "gold", "azure", "iris", "rose"];
    const step = 44;
    const size = 32;
    const n = 6;
    const cells: Cell[] = [];
    const logo = new Set(["0,0", "1,0", "-1,0", "0,1", "0,-1"]);
    for (let r = -n; r <= n; r++)
      for (let c = -n; c <= n; c++) {
        const key = `${c},${r}`;
        const d = Math.hypot(c, r);
        const cx = 300 + c * step;
        const cy = 300 + r * step;
        const x = cx - size / 2;
        const y = cy - size / 2;
        if (logo.has(key)) {
          cells.push({
            x,
            y,
            cx,
            cy,
            fill: key === "0,0" ? hue.clay : CREAM,
            base: 1,
            d: 0,
            logo: true,
          });
          continue;
        }
        const roll = rand();
        const fade = Math.max(0, 1 - d / (n + 0.5));
        if (roll > 0.62 || fade <= 0) continue;
        const sector =
          Math.floor(((Math.atan2(r, c) + Math.PI) / (2 * Math.PI)) * 5) % 5;
        const colored = roll < 0.2;
        cells.push({
          x,
          y,
          cx,
          cy,
          fill: colored ? hue[tones[sector]] : CREAM,
          tone: colored ? tones[sector] : undefined,
          base: (colored ? 0.85 : 0.07) * fade,
          d,
          logo: false,
        });
      }
    return cells;
  }, []);
}

/**
 * The sign-in showcase. Blocks breathe in a slow ripple from the logo, lean
 * away from the cursor and light up under it, and one hue at a time glows.
 */
export function AuthShowcase() {
  const cells = useCells();
  const svg = useRef<SVGSVGElement>(null);
  const groups = useRef<(SVGGElement | null)[]>([]);
  const pointer = useRef<{ x: number; y: number } | null>(null);
  const frame = useRef(0);
  const [index, setIndex] = useState(0);
  const glowing = tones[index];

  const apply = useCallback(() => {
    const p = pointer.current;
    const R = 170;
    cells.forEach((cell, i) => {
      const g = groups.current[i];
      if (!g) return;
      const rect = g.firstElementChild as SVGRectElement | null;
      let f = 0;
      let tx = 0;
      let ty = 0;
      if (p) {
        const dx = cell.cx - p.x;
        const dy = cell.cy - p.y;
        const d = Math.hypot(dx, dy) || 1;
        if (d < R) {
          f = (1 - d / R) ** 2;
          const push = f * (cell.logo ? 8 : 22);
          tx = (dx / d) * push;
          ty = (dy / d) * push;
        }
      }
      const lit = cell.tone === glowing;
      g.style.transform = `translate(${tx.toFixed(2)}px, ${ty.toFixed(2)}px) scale(${(1 + f * 0.28 + (lit ? 0.08 : 0)).toFixed(3)})`;
      if (rect && !cell.logo)
        rect.style.opacity = String(
          Math.min(
            1,
            (lit
              ? Math.max(cell.base, 0.95)
              : cell.base * (cell.tone ? 0.55 : 1)) +
              f * (cell.tone ? 0.5 : 0.4),
          ),
        );
    });
  }, [cells, glowing]);

  useEffect(() => {
    apply();
  }, [apply]);

  useEffect(() => {
    const timer = setTimeout(
      () => setIndex((i) => (i + 1) % tones.length),
      DWELL,
    );
    return () => clearTimeout(timer);
  }, [index]);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  function move(e: React.PointerEvent) {
    const box = svg.current?.getBoundingClientRect();
    if (!box) return;
    pointer.current = {
      x: ((e.clientX - box.left) / box.width) * 600,
      y: ((e.clientY - box.top) / box.height) * 600,
    };
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(apply);
  }
  function leave() {
    pointer.current = null;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(apply);
  }

  return (
    <aside
      aria-hidden="true"
      onPointerMove={move}
      onPointerLeave={leave}
      className="relative m-3 ml-0 overflow-hidden rounded-[28px] bg-canvas shadow-card max-[1000px]:hidden"
    >
      <div className="absolute inset-0 grid place-items-center">
        <svg
          ref={svg}
          viewBox="0 0 600 600"
          className="block-field h-[118%] w-auto max-w-none"
        >
          {cells.map((b, i) => (
            <g
              key={i}
              ref={(el) => {
                groups.current[i] = el;
              }}
            >
              <rect
                x={b.x}
                y={b.y}
                width="32"
                height="32"
                rx="10"
                fill={b.fill}
                opacity={b.base}
                style={{
                  animation: `block-in 0.9s var(--ease-out-expo) ${(b.d * 70).toFixed(0)}ms both, block-breathe 6s ease-in-out ${(1000 + b.d * 140).toFixed(0)}ms infinite`,
                }}
              />
            </g>
          ))}
        </svg>
      </div>
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_38%,var(--color-canvas)_90%)]" />
    </aside>
  );
}
