"use client";

import { useEffect, useMemo, useState } from "react";
import { useWorkspace } from "@/components/providers/workspace-provider";
import { previewShip } from "@/lib/ship";
import { tint, type Tint } from "@/lib/tints";
import { relativeTime } from "@/lib/utils";

type Entry = { key: string; at: string; hue: Tint; who: string; text: string };

/**
 * The ship log: a slow ticker of what builders just did, set like terminal
 * output. It pauses under the pointer and stands still for reduced motion.
 */
export function ShipTicker() {
  const { data, loading } = useWorkspace();
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);

  const entries = useMemo(() => {
    const blocked = new Set(data.safety?.blocked.map((b) => b.id) ?? []);
    const handle = (id: string) => {
      const p = data.profiles.find((x) => x.id === id);
      return p && !blocked.has(id) ? p.username : undefined;
    };
    const ship = previewShip(data);
    const list: Entry[] = [];
    for (const g of ship.goals)
      if (g.status === "shipped" && g.doneAt && handle(g.userId))
        list.push({
          key: `g-${g.id}`,
          at: g.doneAt,
          hue: "mint",
          who: handle(g.userId)!,
          text: `shipped “${g.text}”`,
        });
    for (const p of data.posts)
      if (p.kind === "launch" && handle(p.authorId)) {
        const project = data.projects.find((x) => x.id === p.projectId);
        list.push({
          key: `p-${p.id}`,
          at: p.createdAt,
          hue: "rose",
          who: handle(p.authorId)!,
          text: project ? `launched ${project.name}` : "launched something",
        });
      }
    for (const s of ship.sprints)
      if (s.status === "active" && s.startsOn) {
        const a = handle(s.ownerId);
        const b = handle(s.partnerId);
        if (a && b)
          list.push({
            key: `s-${s.id}`,
            at: `${s.startsOn}T09:00:00Z`,
            hue: "iris",
            who: a,
            text: `started a sprint with @${b}`,
          });
      }
    return list.sort((a, b) => b.at.localeCompare(a.at)).slice(0, 12);
  }, [data]);

  if (!ready || loading || entries.length < 3) return null;

  const row = (copy: number) =>
    entries.map((e) => (
      <li
        key={`${copy}-${e.key}`}
        aria-hidden={copy ? true : undefined}
        className="flex shrink-0 items-center gap-2 pr-8 whitespace-nowrap"
      >
        <i className={`size-1.5 rounded-full ${tint[e.hue].solid}`} />
        <span className="text-ink">@{e.who}</span>
        <span className="text-muted">{e.text}</span>
        <span className="text-faint">{relativeTime(e.at)}</span>
      </li>
    ));

  return (
    <section
      aria-label="Ship log"
      className="group/ticker relative mb-8 flex items-center overflow-hidden rounded-2xl bg-surface font-mono text-[12.5px] shadow-card"
    >
      <span className="z-1 flex shrink-0 items-center gap-2 self-stretch bg-surface py-2.5 pr-3 pl-4 text-mint-text">
        <span className="relative flex size-2">
          <span className="absolute inset-0 animate-ping rounded-full bg-mint/60 motion-reduce:hidden" />
          <span className="relative size-2 rounded-full bg-mint" />
        </span>
        ship.log
      </span>
      <div className="min-w-0 flex-1 overflow-hidden mask-x-from-92% mask-x-to-100%">
        <ul className="m-0 flex w-max list-none p-0 py-2.5 animate-[marquee_60s_linear_infinite] group-hover/ticker:[animation-play-state:paused] motion-reduce:animate-none">
          {row(0)}
          {row(1)}
        </ul>
      </div>
    </section>
  );
}
