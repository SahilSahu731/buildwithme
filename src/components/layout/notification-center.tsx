"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import type { IconType } from "react-icons";
import {
  PiBellSimpleFill,
  PiChatCircleFill,
  PiHeartFill,
  PiCaretUpBold,
  PiUsersFill,
  PiLightningFill,
  PiHandsClappingFill,
  PiChatsCircleFill,
  PiSealCheckFill,
} from "react-icons/pi";
import { useWorkspace } from "@/components/providers/workspace-provider";
import { Popover } from "@/components/ui/popover";
import { Avatar } from "@/components/ui/avatar";
import { SlidingIndicator } from "@/components/ui/sliding-indicator";
import { EmptyArt } from "@/components/ui/art";
import { getNotifications, type Notification } from "@/lib/notifications";
import { relativeTime } from "@/lib/utils";
import { tint, type Tint } from "@/lib/tints";
import { BsCheckAll } from "react-icons/bs";

/** Each kind of activity takes the hue of what it's about. */
const kinds: Record<Notification["kind"], { Icon: IconType; tone: Tint }> = {
  message: { Icon: PiChatCircleFill, tone: "azure" },
  comment: { Icon: PiChatCircleFill, tone: "azure" },
  connection: { Icon: PiUsersFill, tone: "iris" },
  sprint: { Icon: PiLightningFill, tone: "iris" },
  like: { Icon: PiHeartFill, tone: "rose" },
  cheer: { Icon: PiHandsClappingFill, tone: "rose" },
  upvote: { Icon: PiCaretUpBold, tone: "clay" },
  review: { Icon: PiChatsCircleFill, tone: "gold" },
  helpful: { Icon: PiSealCheckFill, tone: "mint" },
};

/** Split activity into Today, This week and Earlier, keeping order. */
function groups(items: Notification[]) {
  const day = 86_400_000;
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const buckets: [string, Notification[]][] = [
    ["Today", []],
    ["This week", []],
    ["Earlier", []],
  ];
  for (const item of items) {
    const at = new Date(item.createdAt).getTime();
    const index =
      at >= start.getTime() ? 0 : at >= start.getTime() - 6 * day ? 1 : 2;
    buckets[index][1].push(item);
  }
  return buckets.filter(([, list]) => list.length);
}

export function NotificationCenter() {
  const { data, me, demo, loading, error, markNotificationsRead } =
    useWorkspace();
  const items = useMemo(
    () => getNotifications(data, me.id, demo),
    [data, me.id, demo],
  );
  const key = `buildwithme:notifications:${demo ? "preview" : "account"}:${me.id}`;
  const [read, setRead] = useState<{ key: string; ids: string[] }>({
    key: "",
    ids: [],
  });
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const tabs = useRef<HTMLDivElement>(null);
  useEffect(() => {
    function load() {
      let ids: string[] = [];
      try {
        const saved: unknown = JSON.parse(localStorage.getItem(key) || "[]");
        if (Array.isArray(saved))
          ids = saved
            .filter((id): id is string => typeof id === "string")
            .slice(-500);
      } catch {
        /* Read state still works in memory when storage is unavailable. */
      }
      setRead({ key, ids });
    }
    load();
    const sync = (event: StorageEvent) => {
      if (event.key === key || event.key === null) load();
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, [key]);
  const readIds = new Set([
    ...(read.key === key ? read.ids : []),
    ...(data.readNotificationIds ?? []),
  ]);
  const unread = items.filter((item) => !item.read && !readIds.has(item.id));
  const visible = filter === "all" ? items : unread;
  function markRead(ids: string[]) {
    if (!demo) {
      void markNotificationsRead(ids);
      return;
    }
    const next = [...new Set([...readIds, ...ids])].slice(-500);
    setRead({ key, ids: next });
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      /* Keep the current session usable. */
    }
  }
  return (
    <Popover
      label="Notifications"
      wide
      triggerClassName="text-ink hover:bg-white/8 aria-expanded:bg-white/10"
      trigger={
        <span className="relative grid size-6 place-items-center">
          <PiBellSimpleFill size={19} />
          {unread.length > 0 && (
            <span
              aria-label={`${unread.length} unread notifications`}
              className="absolute -right-0.5 -top-0.5 size-2.5 rounded-full bg-brand ring-2 ring-canvas"
            />
          )}
        </span>
      }
    >
      {(close) => (
        <>
          <div className="flex items-center justify-between gap-3 px-5 pt-5 pb-4">
            <h2 className="m-0 flex items-center gap-2 text-[17px] font-medium tracking-[-0.02em]">
              Notifications
              {unread.length > 0 && (
                <span className="rounded-full bg-brand px-1.75 py-0.25 text-[11.5px] font-medium tabular-nums text-brand-ink">
                  {unread.length}
                </span>
              )}
            </h2>
            <button
              type="button"
              disabled={!unread.length}
              onClick={() => markRead(items.map((item) => item.id))}
              className="inline-flex min-h-8 items-center gap-1.5 rounded-full bg-transparent px-3 text-[12.5px] text-muted hover:bg-surface-hover hover:text-ink disabled:opacity-40"
            >
              <BsCheckAll size={16} /> Mark all read
            </button>
          </div>
          <div className="px-4 pb-2">
            <div
              ref={tabs}
              className="relative grid grid-cols-2 rounded-xl bg-canvas p-1"
              aria-label="Notification filter"
            >
              <SlidingIndicator
                container={tabs}
                selector='[aria-pressed="true"]'
                className="rounded-[9px] bg-surface-hover shadow-card"
              />
              {(["all", "unread"] as const).map((value) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={filter === value}
                  onClick={() => setFilter(value)}
                  className="relative z-1 inline-flex min-h-8 items-center justify-center gap-1.5 rounded-[9px] bg-transparent text-[12.5px] text-muted transition-colors hover:text-ink aria-pressed:text-ink"
                >
                  {value === "all" ? "All activity" : "Unread"}
                </button>
              ))}
            </div>
          </div>
          <div className="max-h-[min(460px,calc(100svh-240px))] min-h-48 overflow-y-auto overscroll-contain px-2 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {visible.length ? (
              groups(visible).map(([label, group]) => (
                <section key={label} aria-label={label}>
                  <h3 className="sticky top-0 z-1 m-0 bg-surface-raised/95 px-3 pt-3 pb-1.5 text-[11.5px] font-medium tracking-wide text-faint uppercase backdrop-blur-md">
                    {label}
                  </h3>
                  <ul className="stagger-rows m-0 list-none p-0">
                    {group.map((item) => {
                      const { Icon, tone } = kinds[item.kind] ?? kinds.message;
                      const fresh = !item.read && !readIds.has(item.id);
                      return (
                        <li key={item.id}>
                          <Link
                            href={item.href}
                            onClick={() => {
                              markRead([item.id]);
                              close();
                            }}
                            className={`group/note relative flex items-start gap-3 rounded-2xl px-3 py-3 transition-colors hover:bg-surface-hover ${fresh ? "bg-white/[0.025]" : ""}`}
                          >
                            <span className="relative shrink-0">
                              <Avatar
                                profile={data.profiles.find(
                                  (profile) => profile.id === item.actorId,
                                )}
                                size={38}
                              />
                              <span
                                className={`absolute -right-1.5 -bottom-1 grid size-5 place-items-center rounded-full ring-[2.5px] ring-surface-raised transition-transform duration-500 ease-(--ease-out-expo) group-hover/note:scale-115 group-hover/note:-rotate-12 ${tint[tone].solid} text-canvas`}
                              >
                                <Icon size={11} />
                              </span>
                            </span>
                            <span className="min-w-0 flex-1">
                              <span
                                className={`block text-[13.5px] leading-snug ${fresh ? "font-medium text-ink" : "text-text"}`}
                              >
                                {item.title}
                              </span>
                              <span className="mt-0.5 block truncate text-[12.5px] text-muted">
                                {item.description}
                              </span>
                              <time
                                dateTime={item.createdAt}
                                className="mt-1 block text-[11.5px] text-faint"
                              >
                                {relativeTime(item.createdAt) === "Just now"
                                  ? "Just now"
                                  : `${relativeTime(item.createdAt)} ago`}
                              </time>
                            </span>
                            {fresh && (
                              <span
                                aria-label="Unread"
                                className="mt-1.5 size-2 shrink-0 rounded-full bg-brand"
                              />
                            )}
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              ))
            ) : (
              <div
                className="flex min-h-56 flex-col items-center justify-center px-6 text-center"
                role="status"
              >
                <EmptyArt
                  tone={filter === "unread" ? "mint" : "azure"}
                  className="mb-3 h-20 w-auto"
                />
                <p className="mb-1 text-[14px] font-medium">
                  {loading
                    ? "Loading your activity…"
                    : error
                      ? "Activity is unavailable"
                      : filter === "unread"
                        ? "You're all caught up"
                        : "A little quiet here"}
                </p>
                <p className="mb-0 max-w-64 text-[12.5px] leading-relaxed text-muted">
                  {error
                    ? "Refresh your workspace to try again."
                    : "Messages, connections and activity on your work appear here."}
                </p>
              </div>
            )}
          </div>
        </>
      )}
    </Popover>
  );
}
