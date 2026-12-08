"use client";

import { useRouter } from "next/navigation";
import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  PiArrowElbowDownLeft as Enter,
  PiGearSix as Settings,
  PiMagnifyingGlass as Search,
  PiPencilSimpleLine as Pencil,
  PiShieldCheck as Shield,
  PiUserCircle as UserCircle,
  PiArrowRight as ArrowRight,
} from "react-icons/pi";
import { Avatar } from "@/components/ui/avatar";
import {
  BuildersIcon,
  FeedIcon,
  HomeIcon,
  ShipIcon,
  SwapIcon,
  TogetherIcon,
  MessagesIcon,
  ProjectsIcon,
  SavedIcon,
} from "@/components/ui/nav-icons";
import { ProjectMark } from "@/components/ui/project-mark";
import { recordLink } from "@/lib/public-links";
import type { Profile, Project } from "@/lib/types";

type Item = {
  id: string;
  group: string;
  label: string;
  hint?: string;
  icon: ReactNode;
  keywords?: string;
  shortcut?: string;
  run: () => void;
};

const icon = "size-[18px]";

/** ⌘K: one place to jump anywhere, find people and projects, or start a post. */
export function CommandPalette({
  open,
  onClose,
  demo,
  me,
  profiles,
  projects,
  onCompose,
  onSettings,
  onOpenProfile,
}: {
  open: boolean;
  onClose: () => void;
  demo: boolean;
  me: Profile;
  profiles: Profile[];
  projects: Project[];
  onCompose: () => void;
  onSettings: () => void;
  onOpenProfile: (profile: Profile) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const listId = useId();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);

  useEffect(() => {
    const dialog = ref.current;
    if (open && !dialog?.open) dialog?.showModal();
    if (!open && dialog?.open) dialog?.close();
    if (!open) {
      setQuery("");
      setActive(0);
    }
  }, [open]);

  const items = useMemo<Item[]>(() => {
    const go = (href: string) => () => router.push(href);
    const all: Item[] = [
      {
        id: "compose",
        group: "Actions",
        label: "New post",
        hint: "Share what you're building",
        icon: <Pencil className={icon} />,
        shortcut: "C",
        keywords: "write create share update",
        run: onCompose,
      },
      {
        id: "settings",
        group: "Actions",
        label: "Settings",
        icon: <Settings className={icon} />,
        keywords: "preferences account sidebar",
        run: onSettings,
      },
      ...(
        [
          [
            "/",
            "Home",
            <HomeIcon key="i" className={icon} />,
            "home dashboard today next",
          ],
          [
            "/feed",
            "Feed",
            <FeedIcon key="i" className={icon} />,
            "posts updates community timeline",
          ],
          [
            "/ship",
            "Ship week",
            <ShipIcon key="i" className={icon} />,
            "goals streak commit shipped this week",
          ],
          [
            "/swap",
            "Feedback swap",
            <SwapIcon key="i" className={icon} />,
            "feedback review test critique users honest swap credits",
          ],
          [
            "/together",
            "Build together",
            <TogetherIcon key="i" className={icon} />,
            "sprint cofounder collaborate partner trial",
          ],
          [
            "/explore",
            "Projects",
            <ProjectsIcon key="i" className={icon} />,
            "explore launches",
          ],
          [
            "/cofounders",
            "Builders",
            <BuildersIcon key="i" className={icon} />,
            "people cofounders",
          ],
          [
            "/messages",
            "Messages",
            <MessagesIcon key="i" className={icon} />,
            "inbox chat",
          ],
          [
            "/bookmarks",
            "Saved",
            <SavedIcon key="i" className={icon} />,
            "bookmarks",
          ],
          [
            "/profile",
            "Your profile",
            <UserCircle key="i" className={icon} />,
            me.name,
          ],
          [
            "/safety",
            "Safety",
            <Shield key="i" className={icon} />,
            "blocked muted reports moderation",
          ],
        ] as const
      ).map(([href, label, glyph, keywords]) => ({
        id: href,
        group: "Go to",
        label,
        icon: glyph,
        keywords,
        run: go(href),
      })),
      ...profiles
        .filter((p) => p.id !== me.id)
        .map((p) => ({
          id: `profile-${p.id}`,
          group: "Builders",
          label: p.name,
          hint: p.role,
          icon: <Avatar profile={p} size={23} />,
          keywords: `${p.username} ${p.skills.join(" ")}`,
          run: () => onOpenProfile(p),
        })),
      ...projects.map((p) => ({
        id: `project-${p.id}`,
        group: "Projects",
        label: p.name,
        hint: p.tagline,
        icon: <ProjectMark project={p} size={24} />,
        keywords: `${p.category} ${p.tags.join(" ")}`,
        run: go(recordLink("projects", p.id, demo)),
      })),
    ];
    const q = query.trim().toLowerCase();
    if (!q) {
      // Without a query, keep the list short: actions, pages and a taste of each.
      const seen: Record<string, number> = {};
      return all.filter((item) => {
        seen[item.group] = (seen[item.group] ?? 0) + 1;
        return item.group === "Builders" || item.group === "Projects"
          ? seen[item.group] <= 3
          : true;
      });
    }
    return all.filter((item) =>
      `${item.label} ${item.hint ?? ""} ${item.keywords ?? ""}`
        .toLowerCase()
        .includes(q),
    );
  }, [
    query,
    profiles,
    projects,
    me,
    demo,
    router,
    onCompose,
    onSettings,
    onOpenProfile,
  ]);

  const current = Math.min(active, Math.max(items.length - 1, 0));

  useEffect(() => {
    list.current
      ?.querySelector(`[data-index="${current}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [current]);

  function run(item?: Item) {
    if (!item) return;
    onClose();
    item.run();
  }

  let lastGroup = "";
  return (
    <dialog
      ref={ref}
      aria-label="Command menu"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="mx-auto mt-[12vh] w-[calc(100%-32px)] max-w-150 overflow-hidden rounded-[28px] bg-surface p-0 text-ink shadow-float backdrop:bg-black/75 backdrop:backdrop-blur-md open:flex open:flex-col open:animate-[rise_240ms_cubic-bezier(0.22,1,0.36,1)_both] open:backdrop:animate-[fade-in_200ms_ease-out] motion-reduce:open:animate-none max-[760px]:mt-4"
    >
      {open && (
        <>
          <div className="m-3 mb-1 flex items-center gap-3 rounded-2xl bg-canvas/80 px-4 transition-shadow focus-within:ring-2 focus-within:ring-brand/40">
            <Search size={20} className="shrink-0 text-faint" />
            <input
              autoFocus
              role="combobox"
              aria-expanded="true"
              aria-controls={listId}
              aria-activedescendant={
                items[current] ? `${listId}-${current}` : undefined
              }
              aria-label="Search BuildWithMe"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setActive(0);
              }}
              onKeyDown={(e) => {
                if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                  e.preventDefault();
                  const step = e.key === "ArrowDown" ? 1 : -1;
                  setActive((current + step + items.length) % items.length);
                } else if (e.key === "Enter") {
                  e.preventDefault();
                  run(items[current]);
                }
              }}
              placeholder="Search people, projects, or jump to…"
              className="h-13 w-full min-w-0 border-0 bg-transparent text-[16px] text-ink outline-none placeholder:text-faint"
            />
            <kbd className="shrink-0 rounded-md bg-surface-active px-1.5 py-0.5 font-sans text-[11px] text-muted">
              Esc
            </kbd>
          </div>
          <div
            ref={list}
            id={listId}
            role="listbox"
            aria-label="Results"
            className="max-h-[min(56vh,440px)] overflow-y-auto p-2 [scrollbar-width:thin]"
          >
            {items.map((item, index) => {
              const heading = item.group !== lastGroup;
              lastGroup = item.group;
              return (
                <div key={item.id}>
                  {heading && (
                    <div
                      role="presentation"
                      className="px-3 pb-1.5 pt-3 text-[11.5px] font-medium text-faint first:pt-1.5"
                    >
                      {item.group}
                    </div>
                  )}
                  <div
                    id={`${listId}-${index}`}
                    role="option"
                    aria-selected={index === current}
                    data-index={index}
                    onPointerMove={() => setActive(index)}
                    onClick={() => run(item)}
                    className="group/item flex min-h-12 cursor-pointer items-center gap-3 rounded-xl px-2.5 text-[14px] text-text transition-colors aria-selected:bg-surface-raised aria-selected:text-ink"
                  >
                    <span className="grid size-8.5 shrink-0 place-items-center rounded-[10px] bg-canvas/70 text-muted transition-colors group-aria-selected/item:bg-surface-active group-aria-selected/item:text-ink">
                      {item.icon}
                    </span>
                    <span className="min-w-0 flex-1 truncate">
                      {item.label}
                      {item.hint && (
                        <span className="ml-2 text-[13px] text-faint">
                          {item.hint}
                        </span>
                      )}
                    </span>
                    {item.shortcut && (
                      <kbd className="rounded-md bg-surface-active px-1.5 py-0.5 font-sans text-[11px] text-muted group-aria-selected/item:hidden">
                        {item.shortcut}
                      </kbd>
                    )}
                    <ArrowRight
                      size={15}
                      aria-hidden="true"
                      className="hidden shrink-0 text-muted group-aria-selected/item:block"
                    />
                  </div>
                </div>
              );
            })}
            {!items.length && (
              <p className="px-3 py-10 text-center text-[14px] text-muted">
                Nothing matches “{query}”.
              </p>
            )}
          </div>
          <div className="flex items-center gap-4 bg-canvas/40 px-5 py-3 text-[12px] text-faint">
            <span className="flex items-center gap-1.5">
              <kbd className="rounded bg-surface-active px-1 font-sans text-muted">
                ↑
              </kbd>
              <kbd className="rounded bg-surface-active px-1 font-sans text-muted">
                ↓
              </kbd>
              to move
            </span>
            <span className="flex items-center gap-1.5">
              <kbd className="grid h-4.5 place-items-center rounded bg-surface-active px-1 text-muted">
                <Enter size={11} />
              </kbd>
              to open
            </span>
            <span className="ml-auto">⌘K to toggle</span>
          </div>
        </>
      )}
    </dialog>
  );
}
