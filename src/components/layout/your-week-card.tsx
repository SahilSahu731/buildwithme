"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { PiArrowRight as ArrowRight } from "react-icons/pi";
import { useWorkspace } from "@/components/providers/workspace-provider";
import { StreakBadge } from "@/components/features/ship-ui";
import { addDays, previewShip, shipStats, weekOf } from "@/lib/ship";

/** Your week at a glance, for the top of the sidebar on Home. */
export function YourWeekCard() {
  const { data, me } = useWorkspace();
  // Clock-based state renders after mount, so server and client agree.
  const [now, setNow] = useState<Date>();
  useEffect(() => setNow(new Date()), []);
  if (!now) return null;

  const ship = previewShip(data);
  const stats = shipStats(ship, me.id, now);
  const week = weekOf(now);
  const ratio = stats.thisWeekTotal
    ? stats.thisWeekShipped / stats.thisWeekTotal
    : 0;
  const next = ship.goals.find(
    (g) => g.userId === me.id && g.week === week && g.status === "planned",
  );
  const today = now.toISOString().slice(0, 10);

  return (
    <section
      aria-labelledby="your-week-heading"
      className="overflow-hidden rounded-2xl bg-surface shadow-card"
    >
      <div className="p-4">
        <div className="mb-4 flex items-center justify-between">
          <h2
            id="your-week-heading"
            className="m-0 text-[14px] font-medium tracking-normal"
          >
            Your week
          </h2>
          <StreakBadge count={stats.streak} size="sm" />
        </div>
        <div className="mb-4 flex items-center gap-4">
          <span
            aria-hidden="true"
            className="grid size-15 shrink-0 place-items-center rounded-full"
            style={{
              background: `conic-gradient(from -90deg, var(--color-mint) ${ratio * 360}deg, var(--color-surface-active) 0deg)`,
            }}
          >
            <span className="grid size-12 place-items-center rounded-full bg-surface font-mono text-[13px] tabular-nums">
              {Math.round(ratio * 100)}%
            </span>
          </span>
          <span className="min-w-0">
            <span className="block font-mono text-[22px] leading-none tabular-nums">
              {stats.thisWeekShipped}
              <span className="text-faint">/{stats.thisWeekTotal}</span>
            </span>
            <span className="mt-1 block text-[12.5px] text-muted">
              goals shipped
            </span>
          </span>
        </div>
        <div className="grid grid-cols-7 gap-1" aria-hidden="true">
          {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => {
            const date = addDays(week, i);
            const done = ship.goals.some(
              (g) =>
                g.userId === me.id &&
                g.status === "shipped" &&
                g.doneAt?.slice(0, 10) === date,
            );
            const isToday = date === today;
            return (
              <span
                key={date}
                className={`grid justify-items-center gap-1 font-mono text-[10px] ${isToday ? "text-ink" : "text-faint"}`}
              >
                <span
                  className={`block h-5 w-full rounded-[5px] ${done ? "bg-mint" : isToday ? "bg-surface-active ring-1 ring-mint-line ring-inset" : "bg-surface-active/60"}`}
                />
                {d}
              </span>
            );
          })}
        </div>
        {next && (
          <p className="m-0 mt-4 rounded-xl bg-canvas px-3 py-2.5 text-[12.5px] leading-snug text-muted">
            <span className="font-mono text-[11px] text-faint">next › </span>
            <span className="text-text">{next.text}</span>
          </p>
        )}
      </div>
      <Link
        href="/ship"
        className="group/foot flex min-h-10.5 items-center justify-between border-t border-border px-4 text-[12.5px] text-muted transition-colors hover:bg-surface-hover hover:text-ink"
      >
        {stats.thisWeekTotal ? "Open Ship week" : "Plan your week"}
        <ArrowRight
          size={14}
          className="transition-transform group-hover/foot:translate-x-0.5"
        />
      </Link>
    </section>
  );
}
