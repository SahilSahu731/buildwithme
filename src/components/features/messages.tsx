"use client";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  PiArrowLeft as ArrowLeft,
  PiArrowRight as ArrowRight,
  PiChatsCircleDuotone,
  PiChecksBold,
  PiCheckBold,
  PiCopySimple,
  PiInfo,
  PiMagnifyingGlass as Search,
  PiMapPin,
  PiNotePencil,
  PiPaperPlaneRightFill,
  PiPushPinFill,
  PiPushPinSimple,
  PiRocketLaunch,
  PiSmiley,
  PiBellSimpleSlash,
  PiBellSimple,
  PiX,
} from "react-icons/pi";
import { useWorkspace } from "@/components/providers/workspace-provider";
import { Avatar } from "@/components/ui/avatar";
import { EmptyArt, ProjectCover } from "@/components/ui/art";
import { ProjectMark } from "@/components/ui/project-mark";
import { SlidingIndicator } from "@/components/ui/sliding-indicator";
import { SafetyMenu } from "@/components/features/safety-menu";
import { builderHref } from "@/lib/community";
import { recordLink } from "@/lib/public-links";
import { toggleIn, usePreferences, type Preferences } from "@/lib/preferences";
import { relativeTime } from "@/lib/utils";
import type { Conversation, Message, Profile } from "@/lib/types";
import { bubbleStyle, bubbleTones, chatText, wallpapers } from "./chat-style";

const emoji = [
  "👋",
  "🙌",
  "🎉",
  "🚀",
  "🔥",
  "✨",
  "💡",
  "🤝",
  "👀",
  "✅",
  "🙏",
  "😄",
  "😅",
  "🤔",
  "❤️",
  "💯",
  "🛠️",
  "📈",
  "🧪",
  "☕",
  "🌙",
  "⚡",
  "🎯",
  "👏",
];
const starters = [
  "Hey! Loved what you're building 👋",
  "Want to swap feedback this week?",
  "Up for a two-week trial sprint?",
];
/** Messages from one person within this gap sit in one group. */
const GROUP_GAP = 5 * 60_000;

function dayLabel(iso: string) {
  const day = new Date(iso);
  const today = new Date();
  const yesterday = new Date(today.getTime() - 86_400_000);
  if (day.toDateString() === today.toDateString()) return "Today";
  if (day.toDateString() === yesterday.toDateString()) return "Yesterday";
  return day.toLocaleDateString("en", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}
const clock = (iso: string) =>
  new Date(iso).toLocaleTimeString("en", {
    hour: "numeric",
    minute: "2-digit",
  });

/** A small round tool button for the chat chrome. */
function Tool({
  label,
  onClick,
  active,
  children,
  className = "",
}: {
  label: string;
  onClick: () => void;
  active?: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={active}
      onClick={onClick}
      className={`grid size-9 shrink-0 place-items-center rounded-full bg-transparent text-muted transition-colors hover:bg-surface-hover hover:text-ink aria-pressed:bg-surface-active aria-pressed:text-ink ${className}`}
    >
      {children}
    </button>
  );
}

export function Messages() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const requestedConversation = searchParams.get("conversation");
  const requestedPeer = searchParams.get("peer");
  const { data, me, demo, loading, sendMessage, markConversationRead, notify } =
    useWorkspace();
  const [prefs, set] = usePreferences();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | "unread" | "pinned">("all");
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [info, setInfo] = useState(true);
  const [find, setFind] = useState<string | null>(null);
  const [tray, setTray] = useState<"emoji" | "project" | null>(null);
  const bottom = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const tabs = useRef<HTMLDivElement>(null);
  const [fetched, setFetched] = useState<{
    key: string;
    conversation?: Conversation;
    profiles?: Profile[];
    error?: string;
  }>();
  const [retry, setRetry] = useState(0);
  const requestKey = requestedConversation
    ? "id=" + encodeURIComponent(requestedConversation)
    : requestedPeer
      ? "peer=" + encodeURIComponent(requestedPeer)
      : "";
  const local = data.conversations.filter((c) => c.memberIds.includes(me.id));
  const known = requestedConversation
    ? local.find((c) => c.id === requestedConversation)
    : requestedPeer
      ? local.find((c) => c.memberIds.includes(requestedPeer))
      : undefined;
  useEffect(() => {
    if (!requestKey || known || loading || demo) return;
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch(`/api/conversation?${requestKey}`, {
          cache: "no-store",
          signal: controller.signal,
        });
        const result = await response.json();
        if (!controller.signal.aborted)
          setFetched(
            response.ok
              ? {
                  key: requestKey,
                  conversation: result.conversation,
                  profiles: result.profiles,
                }
              : {
                  key: requestKey,
                  error: result.error || "This conversation is unavailable.",
                },
          );
      } catch {
        if (!controller.signal.aborted)
          setFetched({
            key: requestKey,
            error: "Couldn’t load this conversation.",
          });
      }
    }
    void load();
    return () => controller.abort();
  }, [requestKey, known, loading, demo, retry, data.conversations]);
  const blockedThread = fetched?.conversation?.memberIds.some((id) =>
    data.safety?.blocked.some((builder) => builder.id === id),
  );
  const external =
    fetched?.key === requestKey && !known && !demo
      ? blockedThread
        ? { key: requestKey, error: "This conversation is unavailable." }
        : fetched
      : undefined;
  const conversations = (
    external?.conversation ? [...local, external.conversation] : local
  ).sort(
    (a, b) =>
      Number(prefs.pinned.includes(b.id)) -
        Number(prefs.pinned.includes(a.id)) ||
      (b.messages.at(-1)?.createdAt || "").localeCompare(
        a.messages.at(-1)?.createdAt || "",
      ),
  );
  const selected = requestKey
    ? (known ?? external?.conversation)
    : conversations[0];
  const profiles = external?.profiles
    ? [...external.profiles, ...data.profiles]
    : data.profiles;
  const peerOf = (c: Conversation) =>
    profiles.find((p) => p.id === c.memberIds.find((id) => id !== me.id));
  const unreadIn = (c: Conversation) =>
    c.messages.filter((m) => m.senderId !== me.id && !m.readAt).length;
  const peer = selected ? peerOf(selected) : undefined;
  const pinned = !!selected && prefs.pinned.includes(selected.id);
  const muted = !!selected && prefs.muted.includes(selected.id);
  const peerProjects = peer
    ? data.projects.filter((p) => p.ownerId === peer.id).slice(0, 3)
    : [];
  const myProjects = data.projects.filter((p) => p.ownerId === me.id);

  useEffect(() => {
    if (requestKey) setMobile(true);
    setDraft("");
    setFind(null);
    setTray(null);
  }, [requestKey]);
  useEffect(() => {
    bottom.current?.scrollIntoView?.({ block: "nearest" });
  }, [selected?.id, selected?.messages.length]);
  // The details pane starts closed on narrower desktops.
  useEffect(() => {
    if (window.matchMedia("(max-width: 1279px)").matches) setInfo(false);
  }, []);
  // The composer grows with what you type, up to a limit.
  useEffect(() => {
    const el = input.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 168)}px`;
  }, [draft]);

  const newestUnread = selected?.messages
    .filter((m) => m.senderId !== me.id && !m.readAt)
    .at(-1);
  const ack = useRef("");
  useEffect(() => {
    if (!selected || !newestUnread || loading) return;
    const thread = selected.id,
      through = newestUnread.createdAt;
    const media = window.matchMedia("(max-width: 760px)");
    function readVisible() {
      if (document.visibilityState !== "visible" || (media.matches && !mobile))
        return;
      const key = thread + ":" + through;
      if (ack.current === key) return;
      ack.current = key;
      void markConversationRead(thread, through).then((ok) => {
        if (!ok && ack.current === key) ack.current = "";
      });
    }
    readVisible();
    document.addEventListener("visibilitychange", readVisible);
    media.addEventListener("change", readVisible);
    return () => {
      document.removeEventListener("visibilitychange", readVisible);
      media.removeEventListener("change", readVisible);
    };
  }, [
    selected?.id,
    newestUnread?.createdAt,
    mobile,
    loading,
    markConversationRead,
  ]);

  async function submit(e?: React.FormEvent) {
    e?.preventDefault();
    if (!selected || !draft.trim() || sending) return;
    setSending(true);
    const ok = await sendMessage(selected.id, draft);
    if (ok) {
      setDraft("");
      setTray(null);
    }
    setSending(false);
    input.current?.focus();
  }
  function insert(text: string) {
    const el = input.current;
    const start = el?.selectionStart ?? draft.length;
    const end = el?.selectionEnd ?? draft.length;
    const next = draft.slice(0, start) + text + draft.slice(end);
    setDraft(next.slice(0, 4000));
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(start + text.length, start + text.length);
    });
  }
  function open(c: Conversation) {
    router.replace(`/messages?conversation=${encodeURIComponent(c.id)}`, {
      scroll: false,
    });
    setDraft("");
    setMobile(true);
  }

  const visible = conversations.filter((c) => {
    const p = peerOf(c);
    if (filter === "unread" && !unreadIn(c)) return false;
    if (filter === "pinned" && !prefs.pinned.includes(c.id)) return false;
    return `${p?.name} ${c.messages.map((m) => m.content).join(" ")}`
      .toLowerCase()
      .includes(query.toLowerCase());
  });

  // Consecutive messages from one person become one group.
  const groups = useMemo(() => {
    const out: { day?: string; mine: boolean; items: Message[] }[] = [];
    for (const [i, m] of (selected?.messages ?? []).entries()) {
      const prev = selected!.messages[i - 1];
      const newDay =
        !prev ||
        new Date(prev.createdAt).toDateString() !==
          new Date(m.createdAt).toDateString();
      const last = out.at(-1);
      if (
        !newDay &&
        last &&
        prev.senderId === m.senderId &&
        Date.parse(m.createdAt) - Date.parse(prev.createdAt) < GROUP_GAP
      )
        last.items.push(m);
      else
        out.push({
          day: newDay ? dayLabel(m.createdAt) : undefined,
          mine: m.senderId === me.id,
          items: [m],
        });
    }
    return out;
  }, [selected, me.id]);
  const lastMine = selected?.messages
    .filter((m) => m.senderId === me.id)
    .at(-1);
  const matches = find?.trim()
    ? (selected?.messages ?? []).filter((m) =>
        m.content.toLowerCase().includes(find.trim().toLowerCase()),
      ).length
    : 0;
  const gap = prefs.density === "compact" ? "gap-0.5" : "gap-1";

  return (
    <div
      style={bubbleStyle(prefs.bubble)}
      data-ui={`messages-shell ${mobile ? "show-conversation" : ""}`}
      className="group/shell relative grid h-full min-h-0 grid-cols-[320px_minmax(0,1fr)_auto] overflow-hidden max-[1100px]:grid-cols-[280px_minmax(0,1fr)_auto] max-[760px]:block"
    >
      {/* Inbox */}
      <aside
        data-ui="conversation-sidebar"
        className="flex min-h-0 flex-col bg-black/20 max-[760px]:h-full max-[760px]:group-data-[ui~=show-conversation]/shell:hidden"
      >
        <div className="flex items-center justify-between px-5 pt-5 pb-3">
          <h1 className="m-0 flex items-center gap-2 text-[20px] font-medium tracking-[-0.03em]">
            Messages
            <span className="rounded-full bg-surface-active px-2 py-0.5 text-[11.5px] font-medium tabular-nums text-muted">
              {conversations.length}
            </span>
          </h1>
          <Link
            href="/cofounders"
            aria-label="Start a new conversation"
            title="Start a new conversation"
            className="grid size-9 place-items-center rounded-full bg-surface text-text shadow-card transition-[background-color,rotate] duration-300 hover:-rotate-8 hover:bg-surface-raised hover:text-ink"
          >
            <PiNotePencil size={17} />
          </Link>
        </div>
        <label className="mx-4 flex min-h-10 items-center gap-2.5 rounded-xl bg-surface px-3 text-muted transition-colors focus-within:bg-surface-raised">
          <Search size={15} className="shrink-0" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search conversations"
            aria-label="Search conversations"
            className="w-full min-w-0 bg-transparent py-2 text-[13.5px] text-ink outline-none! placeholder:text-faint"
          />
        </label>
        <div
          ref={tabs}
          className="relative mx-4 mt-3 mb-2 grid grid-cols-3 rounded-xl bg-surface p-1"
          aria-label="Filter conversations"
        >
          <SlidingIndicator
            container={tabs}
            selector='[aria-pressed="true"]'
            className="rounded-[9px] bg-surface-active"
          />
          {(
            [
              ["all", "All"],
              ["unread", "Unread"],
              ["pinned", "Pinned"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={filter === value}
              onClick={() => setFilter(value)}
              className="relative z-1 min-h-7.5 rounded-[9px] bg-transparent text-[12.5px] text-muted transition-colors hover:text-ink aria-pressed:text-ink"
            >
              {label}
            </button>
          ))}
        </div>
        <ul className="stagger-rows m-0 min-h-0 flex-1 list-none overflow-y-auto px-2 pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {visible.map((c) => {
            const p = peerOf(c);
            const last = c.messages.at(-1);
            const unread = unreadIn(c);
            const isPinned = prefs.pinned.includes(c.id);
            const isMuted = prefs.muted.includes(c.id);
            const active = selected?.id === c.id;
            return (
              <li key={c.id}>
                <button
                  type="button"
                  data-ui={`conversation-item ${active ? "selected" : ""}`}
                  aria-current={active ? "true" : undefined}
                  onClick={() => open(c)}
                  className="group/item flex w-full items-center gap-3 rounded-2xl bg-transparent px-3 py-3 text-left transition-colors hover:bg-surface-hover aria-[current=true]:bg-surface-raised"
                >
                  <span className="relative shrink-0 transition-transform duration-500 ease-(--ease-out-expo) group-hover/item:scale-105">
                    <Avatar profile={p} size={44} />
                    {p?.availability === "open" && (
                      <span className="absolute right-0 bottom-0 size-3 rounded-full bg-mint ring-[2.5px] ring-canvas" />
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5">
                      <span
                        className={`truncate text-[14px] ${unread ? "font-semibold text-ink" : "font-medium text-text"}`}
                      >
                        {p?.name || "Builder"}
                      </span>
                      {isPinned && (
                        <PiPushPinFill
                          size={11}
                          aria-label="Pinned"
                          className="shrink-0 text-faint"
                        />
                      )}
                      {isMuted && (
                        <PiBellSimpleSlash
                          size={11}
                          aria-label="Muted"
                          className="shrink-0 text-faint"
                        />
                      )}
                      <span
                        className="ml-auto shrink-0 text-[11.5px] text-faint"
                        suppressHydrationWarning
                      >
                        {last ? relativeTime(last.createdAt) : ""}
                      </span>
                    </span>
                    <span className="mt-0.5 flex items-center gap-2">
                      <span
                        className={`min-w-0 flex-1 truncate text-[13px] ${unread ? "text-text" : "text-muted"}`}
                      >
                        {last
                          ? `${last.senderId === me.id ? "You: " : ""}${last.content}`
                          : "Say hello and start building."}
                      </span>
                      {unread > 0 && (
                        <span
                          aria-label={`${unread} unread`}
                          className={`grid h-5 min-w-5 shrink-0 place-items-center rounded-full px-1.5 text-[11px] font-semibold tabular-nums ${isMuted ? "bg-surface-active text-muted" : "bg-(--bubble) text-(--bubble-ink)"}`}
                        >
                          {unread}
                        </span>
                      )}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
          {!visible.length && (
            <li className="flex flex-col items-center px-6 py-10 text-center">
              <EmptyArt tone="azure" className="mb-3 h-20 w-auto" />
              <p className="m-0 text-[13.5px] font-medium">
                {conversations.length ? "Nothing here" : "No conversations yet"}
              </p>
              <p className="m-0 mt-1 text-[12.5px] leading-relaxed text-muted">
                {conversations.length
                  ? filter === "pinned"
                    ? "Pin a conversation to keep it on top."
                    : "Try another search or filter."
                  : "Connect with a builder to start talking."}
              </p>
            </li>
          )}
        </ul>
      </aside>

      {/* Conversation */}
      {selected ? (
        <section
          data-ui="conversation-main"
          className="relative flex min-h-0 min-w-0 flex-col bg-canvas max-[760px]:hidden max-[760px]:h-full max-[760px]:group-data-[ui~=show-conversation]/shell:flex"
          aria-label={`Conversation with ${peer?.name}`}
        >
          <header className="z-2 flex min-h-17 items-center gap-3 bg-header px-5 backdrop-blur-xl max-[760px]:px-3">
            <button
              type="button"
              className="hidden size-9 place-items-center rounded-full bg-transparent text-muted hover:bg-surface-hover hover:text-ink max-[760px]:grid"
              onClick={() => setMobile(false)}
              aria-label="Back to conversations"
            >
              <ArrowLeft size={19} />
            </button>
            <button
              type="button"
              onClick={() => setInfo((v) => !v)}
              className="flex min-w-0 flex-1 items-center gap-3 rounded-xl bg-transparent p-0 text-left"
              aria-label={`About ${peer?.name || "this builder"}`}
            >
              <span className="relative shrink-0">
                <Avatar profile={peer} size={40} />
                {peer?.availability === "open" && (
                  <span className="absolute right-0 bottom-0 size-2.5 rounded-full bg-mint ring-2 ring-canvas" />
                )}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-[15px] font-medium">
                  {peer?.name || "Builder"}
                </span>
                <span className="block truncate text-[12px] text-muted">
                  {peer?.availability === "open" ? (
                    <span className="text-mint-text">Open to collaborate</span>
                  ) : (
                    "Heads down building"
                  )}
                  {peer?.role ? ` · ${peer.role}` : ""}
                </span>
              </span>
            </button>
            <div className="flex items-center gap-0.5">
              <Tool
                label="Search in conversation"
                active={find !== null}
                onClick={() => setFind((v) => (v === null ? "" : null))}
              >
                <Search size={18} />
              </Tool>
              <Tool
                label={pinned ? "Unpin conversation" : "Pin conversation"}
                active={pinned}
                onClick={() =>
                  set({ pinned: toggleIn(prefs.pinned, selected.id) })
                }
                className="max-[760px]:hidden"
              >
                {pinned ? (
                  <PiPushPinFill size={18} />
                ) : (
                  <PiPushPinSimple size={18} />
                )}
              </Tool>
              <Tool
                label="Conversation details"
                active={info}
                onClick={() => setInfo((v) => !v)}
              >
                <PiInfo size={19} />
              </Tool>
              {peer && (
                <SafetyMenu
                  kind="profile"
                  targetId={peer.id}
                  ownerId={peer.id}
                />
              )}
            </div>
          </header>
          {find !== null && (
            <div className="z-2 flex items-center gap-2.5 bg-header px-5 pb-3 backdrop-blur-xl animate-[select-in_0.25s_var(--ease-out-expo)_both]">
              <label className="flex min-h-9 flex-1 items-center gap-2 rounded-xl bg-surface px-3 text-muted">
                <Search size={14} />
                <input
                  autoFocus
                  value={find}
                  onChange={(e) => setFind(e.target.value)}
                  onKeyDown={(e) => e.key === "Escape" && setFind(null)}
                  placeholder={`Search messages with ${peer?.name.split(" ")[0] || "them"}`}
                  aria-label="Search messages"
                  className="w-full min-w-0 bg-transparent py-1.5 text-[13.5px] text-ink outline-none! placeholder:text-faint"
                />
              </label>
              <span className="shrink-0 text-[12px] tabular-nums text-muted">
                {find.trim()
                  ? `${matches} ${matches === 1 ? "match" : "matches"}`
                  : ""}
              </span>
              <Tool label="Close search" onClick={() => setFind(null)}>
                <PiX size={16} />
              </Tool>
            </div>
          )}

          <div
            className={`min-h-0 flex-1 overflow-y-auto px-6 py-6 [scrollbar-width:thin] max-[760px]:px-3.5 ${wallpapers[prefs.wallpaper].className}`}
            role="log"
            aria-live="polite"
            aria-label="Messages"
          >
            <div className="mx-auto flex max-w-180 flex-col">
              {peer && (
                <div className="mb-8 flex flex-col items-center pt-4 text-center">
                  <Avatar profile={peer} size={72} />
                  <p className="m-0 mt-3 text-[17px] font-medium">
                    {peer.name}
                  </p>
                  <p className="m-0 mt-0.5 text-[13px] text-muted">
                    {peer.role || "Builder"}
                    {peer.location ? ` · ${peer.location}` : ""}
                  </p>
                  <Link
                    href={builderHref(peer.username, demo)}
                    className="mt-3 rounded-full bg-surface px-3.5 py-1.5 text-[12.5px] text-text shadow-card transition-colors hover:bg-surface-raised hover:text-ink"
                  >
                    View profile
                  </Link>
                </div>
              )}
              {!selected.messages.length && (
                <div className="flex flex-col items-center gap-2 pb-6">
                  <p className="m-0 mb-1 text-[13px] text-muted">
                    Say hello to{" "}
                    {peer?.name.split(" ")[0] || "your new connection"}.
                  </p>
                  {starters.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => {
                        setDraft(s);
                        input.current?.focus();
                      }}
                      className="rounded-full bg-surface px-4 py-2 text-[13px] text-text shadow-card transition-[background-color,translate] hover:-translate-y-0.5 hover:bg-surface-raised"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              )}
              {groups.map((group, gi) => (
                <div key={group.items[0].id}>
                  {group.day && (
                    <div className="sticky top-0 z-1 my-4 flex justify-center">
                      <span className="rounded-full bg-surface/85 px-3 py-1 text-[11.5px] font-medium text-muted shadow-card backdrop-blur-md">
                        {group.day}
                      </span>
                    </div>
                  )}
                  <div
                    data-ui={`message-row ${group.mine ? "mine" : ""}`}
                    className={`flex items-end gap-2 ${prefs.density === "compact" ? "mb-2.5" : "mb-4"} ${group.mine ? "justify-end" : ""} ${gi === groups.length - 1 ? "animate-[story-in_0.4s_var(--ease-out-expo)_both]" : ""}`}
                  >
                    {!group.mine && (
                      <span className="shrink-0">
                        <Avatar profile={peer} size={27} />
                      </span>
                    )}
                    <div
                      className={`flex max-w-[72%] min-w-0 flex-col ${gap} max-[760px]:max-w-[85%] ${group.mine ? "items-end" : "items-start"}`}
                    >
                      {group.items.map((m, i) => {
                        const first = i === 0;
                        const hit =
                          find?.trim() &&
                          m.content
                            .toLowerCase()
                            .includes(find.trim().toLowerCase());
                        const shape = group.mine
                          ? `rounded-[20px] rounded-br-md ${first ? "" : "rounded-tr-md"}`
                          : `rounded-[20px] ${first ? "" : "rounded-tl-md"} rounded-bl-md`;
                        return (
                          <div
                            key={m.id}
                            className={`group/msg relative flex items-center gap-1 ${group.mine ? "flex-row-reverse" : ""} ${find?.trim() && !hit ? "opacity-30" : ""} transition-opacity`}
                          >
                            <div
                              data-ui="message-bubble"
                              title={clock(m.createdAt)}
                              className={`px-3.5 py-2 whitespace-pre-wrap wrap-anywhere ${chatText[prefs.chatText]} ${shape} ${group.mine ? "bg-(--bubble) text-(--bubble-ink)" : "bg-surface-raised text-text"} ${hit ? "ring-2 ring-gold" : ""}`}
                            >
                              {m.content}
                            </div>
                            <span className="flex opacity-0 transition-opacity group-hover/msg:opacity-100 focus-within:opacity-100">
                              <Tool
                                label="Copy message"
                                className="size-7.5"
                                onClick={async () => {
                                  try {
                                    await navigator.clipboard.writeText(
                                      m.content,
                                    );
                                    notify("Message copied.");
                                  } catch {
                                    notify("Couldn't copy that message.");
                                  }
                                }}
                              >
                                <PiCopySimple size={14} />
                              </Tool>
                              {!group.mine && (
                                <SafetyMenu
                                  kind="message"
                                  targetId={m.id}
                                  ownerId={m.senderId}
                                />
                              )}
                            </span>
                          </div>
                        );
                      })}
                      <span
                        className="flex items-center gap-1 px-1 pt-0.5 text-[11px] text-faint"
                        suppressHydrationWarning
                      >
                        <time dateTime={group.items.at(-1)!.createdAt}>
                          {clock(group.items.at(-1)!.createdAt)}
                        </time>
                        {group.mine &&
                          group.items.includes(lastMine!) &&
                          (lastMine?.readAt ? (
                            <span className="inline-flex items-center gap-0.5 text-azure-text">
                              <PiChecksBold size={12} /> Seen
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-0.5">
                              <PiCheckBold size={11} /> Sent
                            </span>
                          ))}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
              <div ref={bottom} />
            </div>
          </div>

          <form
            className="z-2 px-5 pt-2 pb-4 max-[760px]:px-3"
            onSubmit={submit}
          >
            <div className="mx-auto max-w-180">
              {tray && (
                <div className="mb-2 rounded-2xl bg-surface-raised p-2 shadow-float animate-[select-in_0.22s_var(--ease-out-expo)_both]">
                  {tray === "emoji" ? (
                    <div className="grid grid-cols-12 gap-0.5 max-[560px]:grid-cols-8">
                      {emoji.map((e) => (
                        <button
                          key={e}
                          type="button"
                          aria-label={`Insert ${e}`}
                          onClick={() => insert(e)}
                          className="grid aspect-square place-items-center rounded-lg bg-transparent text-[19px] transition-[background-color,scale] hover:scale-115 hover:bg-surface-hover"
                        >
                          {e}
                        </button>
                      ))}
                    </div>
                  ) : myProjects.length ? (
                    <ul className="m-0 grid list-none gap-0.5 p-0">
                      {myProjects.map((p) => (
                        <li key={p.id}>
                          <button
                            type="button"
                            onClick={() => {
                              insert(
                                `${p.name}: ${window.location.origin}${recordLink("projects", p.id, demo)}`,
                              );
                              setTray(null);
                            }}
                            className="flex w-full items-center gap-3 rounded-xl bg-transparent px-2.5 py-2 text-left hover:bg-surface-hover"
                          >
                            <ProjectMark project={p} size={36} />
                            <span className="min-w-0">
                              <span className="block truncate text-[13.5px] font-medium">
                                {p.name}
                              </span>
                              <span className="block truncate text-[12px] text-muted">
                                {p.tagline}
                              </span>
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="m-0 p-3 text-[13px] text-muted">
                      You haven&rsquo;t shared a project yet.{" "}
                      <Link href="/explore" className="text-brand-text">
                        Add one
                      </Link>
                    </p>
                  )}
                </div>
              )}
              <div className="flex items-end gap-1.5 rounded-[24px] bg-surface p-1.5 shadow-float transition-shadow focus-within:ring-2 focus-within:ring-[color-mix(in_oklab,var(--bubble)_45%,transparent)]">
                <Tool
                  label="Emoji"
                  active={tray === "emoji"}
                  onClick={() =>
                    setTray((t) => (t === "emoji" ? null : "emoji"))
                  }
                >
                  <PiSmiley size={20} />
                </Tool>
                <Tool
                  label="Share a project"
                  active={tray === "project"}
                  onClick={() =>
                    setTray((t) => (t === "project" ? null : "project"))
                  }
                >
                  <PiRocketLaunch size={19} />
                </Tool>
                <textarea
                  ref={input}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  maxLength={4000}
                  rows={1}
                  aria-label="Message"
                  placeholder={`Message ${peer?.name.split(" ")[0] || "your connection"}…`}
                  onKeyDown={(e) => {
                    const send = prefs.enterToSend
                      ? e.key === "Enter" &&
                        !e.shiftKey &&
                        !e.metaKey &&
                        !e.ctrlKey
                      : e.key === "Enter" && (e.metaKey || e.ctrlKey);
                    if (send && !e.nativeEvent.isComposing) {
                      e.preventDefault();
                      void submit();
                    }
                  }}
                  className="max-h-42 min-h-9 min-w-0 flex-1 resize-none bg-transparent px-1.5 py-1.75 text-[15px] leading-[1.45] text-ink outline-none! placeholder:text-faint"
                />
                {draft.length > 3600 && (
                  <span className="self-center px-1 text-[11.5px] tabular-nums text-faint">
                    {4000 - draft.length}
                  </span>
                )}
                <button
                  type="submit"
                  disabled={sending || !draft.trim()}
                  aria-label="Send message"
                  className="grid size-9 shrink-0 place-items-center rounded-full bg-(--bubble) text-(--bubble-ink) transition-[scale,opacity] enabled:hover:scale-105 disabled:bg-surface-active disabled:text-faint disabled:opacity-100"
                >
                  <PiPaperPlaneRightFill size={16} />
                </button>
              </div>
              <p className="m-0 mt-1.5 px-3 text-[11px] text-faint max-[760px]:hidden">
                {prefs.enterToSend
                  ? "Enter to send · Shift + Enter for a new line"
                  : "⌘ Enter to send · Enter for a new line"}
              </p>
            </div>
          </form>
        </section>
      ) : (
        <section className="flex flex-col items-center justify-center bg-canvas p-9 text-center max-[760px]:hidden">
          <span className="grid size-16 place-items-center rounded-2xl gem-azure text-azure-text">
            <PiChatsCircleDuotone size={30} />
          </span>
          <h2 className="mt-5 mb-2 text-[22px] font-medium tracking-[-0.03em]">
            {requestKey
              ? external?.error ||
                (demo && !loading
                  ? "Conversation unavailable"
                  : "Loading conversation…")
              : "Start a conversation"}
          </h2>
          {requestKey && external?.error && (
            <button
              className="mb-3 rounded-full bg-surface px-4 py-2 text-[13.5px]"
              onClick={() => setRetry((r) => r + 1)}
            >
              Try again
            </button>
          )}
          <p className="mb-6 max-w-75 text-[14px] leading-relaxed text-muted">
            {requestKey
              ? "Choose a conversation from your inbox."
              : "Connect with another builder to send a message."}
          </p>
          <Link
            href="/cofounders"
            className="inline-flex min-h-10 items-center gap-2 rounded-full bg-primary px-5 text-[14px] font-medium text-primary-ink hover:bg-primary-hover"
          >
            Discover builders
            <ArrowRight size={15} />
          </Link>
        </section>
      )}

      {/* Details */}
      {selected && peer && info && (
        <aside
          aria-label="Conversation details"
          className="flex w-80 min-h-0 flex-col overflow-y-auto bg-black/20 [scrollbar-width:none] animate-[content-reveal_0.4s_var(--ease-out-expo)_both] max-[1100px]:absolute max-[1100px]:inset-y-0 max-[1100px]:right-0 max-[1100px]:z-10 max-[1100px]:bg-surface max-[1100px]:shadow-float max-[760px]:w-full [&::-webkit-scrollbar]:hidden"
        >
          <div className="relative h-24 shrink-0 overflow-hidden">
            <ProjectCover
              seed={peer.username || peer.name}
              tone={prefs.bubble}
              rows={4}
              cols={14}
              className="absolute inset-0 size-full"
            />
            <Tool
              label="Close details"
              onClick={() => setInfo(false)}
              className="absolute top-3 right-3 bg-black/40 text-ink backdrop-blur-md"
            >
              <PiX size={16} />
            </Tool>
          </div>
          <div className="relative -mt-9 px-5">
            <span className="inline-block rounded-full shadow-[0_0_0_4px_var(--color-canvas)]">
              <Avatar profile={peer} size={72} />
            </span>
            <p className="m-0 mt-2 text-[17px] font-medium">{peer.name}</p>
            <p className="m-0 text-[12.5px] text-muted">
              @{peer.username}
              {peer.role ? ` · ${peer.role}` : ""}
            </p>
            {peer.bio && (
              <p className="m-0 mt-3 line-clamp-4 text-[13px] leading-relaxed text-text">
                {peer.bio}
              </p>
            )}
            {peer.location && (
              <p className="m-0 mt-2.5 flex items-center gap-1.5 text-[12.5px] text-muted">
                <PiMapPin size={13} /> {peer.location}
              </p>
            )}
            {peer.skills.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {peer.skills.slice(0, 6).map((s) => (
                  <span
                    key={s}
                    className="rounded-full bg-surface-raised px-2.5 py-0.5 text-[12px] text-text"
                  >
                    {s}
                  </span>
                ))}
              </div>
            )}
            <Link
              href={builderHref(peer.username, demo)}
              className="mt-4 flex min-h-9.5 items-center justify-center gap-2 rounded-xl bg-surface-raised text-[13px] font-medium text-ink transition-colors hover:bg-surface-hover"
            >
              View full profile
            </Link>
          </div>

          {peerProjects.length > 0 && (
            <div className="mt-6 px-3">
              <p className="m-0 mb-1.5 px-2 text-[12px] font-medium text-faint">
                Building
              </p>
              {peerProjects.map((p) => (
                <Link
                  key={p.id}
                  href={recordLink("projects", p.id, demo)}
                  className="group/proj flex items-center gap-3 rounded-xl px-2 py-2 transition-colors hover:bg-surface-hover"
                >
                  <span className="transition-transform duration-500 ease-(--ease-out-expo) group-hover/proj:-rotate-6">
                    <ProjectMark project={p} size={36} />
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-[13.5px] font-medium">
                      {p.name}
                    </span>
                    <span className="block truncate text-[12px] text-muted">
                      {p.tagline}
                    </span>
                  </span>
                </Link>
              ))}
            </div>
          )}

          <div className="mt-6 px-3">
            <p className="m-0 mb-1.5 px-2 text-[12px] font-medium text-faint">
              This conversation
            </p>
            {(
              [
                [
                  pinned ? "Pinned to top" : "Pin to top",
                  pinned,
                  pinned ? (
                    <PiPushPinFill size={17} />
                  ) : (
                    <PiPushPinSimple size={17} />
                  ),
                  () => set({ pinned: toggleIn(prefs.pinned, selected.id) }),
                ],
                [
                  muted ? "Muted" : "Mute unread badges",
                  muted,
                  muted ? (
                    <PiBellSimpleSlash size={17} />
                  ) : (
                    <PiBellSimple size={17} />
                  ),
                  () => set({ muted: toggleIn(prefs.muted, selected.id) }),
                ],
              ] as const
            ).map(([label, on, icon, run]) => (
              <button
                key={String(on) + label}
                type="button"
                role="switch"
                aria-checked={on}
                onClick={run}
                className="flex min-h-10 w-full items-center gap-3 rounded-xl bg-transparent px-2 text-left text-[13.5px] text-text transition-colors hover:bg-surface-hover"
              >
                <span className="text-muted">{icon}</span>
                <span className="flex-1">{label}</span>
                <span
                  aria-hidden="true"
                  className={`relative h-5 w-8.5 rounded-full transition-colors after:absolute after:top-0.75 after:left-0.75 after:size-3.5 after:rounded-full after:transition-transform after:duration-300 ${on ? "bg-brand after:translate-x-3.5 after:bg-white" : "bg-surface-active after:bg-muted"}`}
                />
              </button>
            ))}
          </div>

          <div className="mt-6 mb-6 px-5">
            <p className="m-0 mb-2.5 text-[12px] font-medium text-faint">
              Customize chat
            </p>
            <p className="m-0 mb-2 text-[12.5px] text-muted">Bubble colour</p>
            <div
              role="radiogroup"
              aria-label="Bubble colour"
              className="flex gap-2"
            >
              {bubbleTones.map((tone) => (
                <button
                  key={tone}
                  type="button"
                  role="radio"
                  aria-checked={prefs.bubble === tone}
                  aria-label={tone[0].toUpperCase() + tone.slice(1)}
                  onClick={() => set({ bubble: tone })}
                  style={bubbleStyle(tone)}
                  className="size-7 rounded-full bg-(--bubble) ring-offset-2 ring-offset-canvas transition-[scale] hover:scale-110 aria-checked:ring-2 aria-checked:ring-ink"
                />
              ))}
            </div>
            <p className="m-0 mt-4 mb-2 text-[12.5px] text-muted">Wallpaper</p>
            <div className="grid grid-cols-4 gap-1.5">
              {(Object.keys(wallpapers) as Preferences["wallpaper"][]).map(
                (key) => (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={prefs.wallpaper === key}
                    aria-label={`${wallpapers[key].label} wallpaper`}
                    title={wallpapers[key].label}
                    onClick={() => set({ wallpaper: key })}
                    className={`relative h-12 overflow-hidden rounded-xl bg-canvas ring-offset-2 ring-offset-canvas transition-[scale] hover:scale-105 aria-pressed:ring-2 aria-pressed:ring-ink ${wallpapers[key].className}`}
                  >
                    <span className="absolute right-1.5 bottom-1.5 h-2 w-6 rounded-full bg-(--bubble)" />
                  </button>
                ),
              )}
            </div>
            <p className="m-0 mt-4 mb-2 text-[12.5px] text-muted">Text size</p>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  ["sm", "Aa", "text-[12px]"],
                  ["md", "Aa", "text-[14.5px]"],
                  ["lg", "Aa", "text-[17px]"],
                ] as const
              ).map(([value, text, size]) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={prefs.chatText === value}
                  aria-label={`${value === "sm" ? "Small" : value === "md" ? "Medium" : "Large"} text`}
                  onClick={() => set({ chatText: value })}
                  className={`min-h-10 rounded-xl bg-surface-raised font-medium text-muted transition-colors hover:text-ink aria-pressed:bg-surface-active aria-pressed:text-ink ${size}`}
                >
                  {text}
                </button>
              ))}
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={prefs.density === "compact"}
              onClick={() =>
                set({
                  density: prefs.density === "compact" ? "cozy" : "compact",
                })
              }
              className="mt-3 flex min-h-10 w-full items-center gap-3 rounded-xl bg-transparent px-0 text-left text-[13.5px] text-text"
            >
              <span className="flex-1">Compact spacing</span>
              <span
                aria-hidden="true"
                className={`relative h-5 w-8.5 rounded-full transition-colors after:absolute after:top-0.75 after:left-0.75 after:size-3.5 after:rounded-full after:transition-transform after:duration-300 ${prefs.density === "compact" ? "bg-brand after:translate-x-3.5 after:bg-white" : "bg-surface-active after:bg-muted"}`}
              />
            </button>
            <button
              type="button"
              role="switch"
              aria-checked={prefs.enterToSend}
              onClick={() => set({ enterToSend: !prefs.enterToSend })}
              className="flex min-h-10 w-full items-center gap-3 rounded-xl bg-transparent px-0 text-left text-[13.5px] text-text"
            >
              <span className="flex-1">Enter to send</span>
              <span
                aria-hidden="true"
                className={`relative h-5 w-8.5 rounded-full transition-colors after:absolute after:top-0.75 after:left-0.75 after:size-3.5 after:rounded-full after:transition-transform after:duration-300 ${prefs.enterToSend ? "bg-brand after:translate-x-3.5 after:bg-white" : "bg-surface-active after:bg-muted"}`}
              />
            </button>
          </div>
        </aside>
      )}
    </div>
  );
}
