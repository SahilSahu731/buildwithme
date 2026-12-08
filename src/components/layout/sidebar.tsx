"use client";
import { workspaceSection } from "@/lib/public-links";

import Link from "next/link";
import { useEffect, useRef, useState, type ComponentType } from "react";
import { SlidingIndicator } from "@/components/ui/sliding-indicator";
import { createPortal } from "react-dom";
import {
  PiPlusBold as Plus,
  PiFlameFill as Flame,
  PiGearSix as Settings2,
  PiX as X,
} from "react-icons/pi";
import {
  TbLayoutSidebarLeftCollapse as SidebarCollapse,
  TbLayoutSidebarLeftExpand as SidebarExpand,
} from "react-icons/tb";
import { Avatar } from "@/components/ui/avatar";
import { LogoMark, Wordmark } from "@/components/ui/brand";
import {
  BuildersIcon,
  FeedIcon,
  HomeIcon,
  MessagesIcon,
  ProjectsIcon,
  SavedIcon,
  ShipIcon,
  SwapIcon,
  TogetherIcon,
  ToolsIcon,
  type NavIconProps,
} from "@/components/ui/nav-icons";
import { ProjectMark } from "@/components/ui/project-mark";
import type { Profile, Project } from "@/lib/types";

type NavLink = readonly [string, string, ComponentType<NavIconProps>];

const groups: readonly (readonly [string, readonly NavLink[]])[] = [
  [
    "Build",
    [
      ["/", "Home", HomeIcon],
      ["/ship", "Ship week", ShipIcon],
      ["/swap", "Feedback swap", SwapIcon],
      ["/together", "Together", TogetherIcon],
      ["/tools", "Founder tools", ToolsIcon],
    ],
  ],
  [
    "Discover",
    [
      ["/feed", "Feed", FeedIcon],
      ["/explore", "Projects", ProjectsIcon],
      ["/cofounders", "Builders", BuildersIcon],
    ],
  ],
  [
    "You",
    [
      ["/messages", "Messages", MessagesIcon],
      ["/bookmarks", "Saved", SavedIcon],
    ],
  ],
];

export type SidebarProject = Pick<Project, "id" | "name" | "cover"> & {
  href: string;
};

type SidebarProps = {
  pathname: string;
  me: Profile;
  demo: boolean;
  collapsed: boolean;
  mobileOpen: boolean;
  pendingRequests: number;
  unreadMessages: number;
  sprintInvites?: number;
  swapReviews?: number;
  /** The toggle now lives in the topbar; kept for callers. */
  onToggle?: () => void;
  onClose: () => void;
  onCompose: () => void;
  settingsOpen: boolean;
  onSettings: () => void;
  onSearch?: () => void;
  projects?: SidebarProject[];
  /** This week at a glance, for the meter above your account. */
  week?: WeekStats;
};

type WeekStats = { shipped: number; total: number; streak: number };

const row =
  "relative flex min-h-9.5 w-full items-center gap-3 rounded-lg bg-transparent px-2.5 text-left text-[14px] text-muted transition-colors duration-150 hover:bg-surface-hover hover:text-ink motion-reduce:transition-none rail:justify-center rail:px-0";
const label = "truncate whitespace-nowrap rail:hidden";

function Kbd({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="ml-auto inline-flex h-5 min-w-5 items-center justify-center rounded-md px-1.5 font-sans text-[11px] font-medium leading-none opacity-70 rail:hidden max-[760px]:hidden bg-black/8">
      {children}
    </kbd>
  );
}

/** Tooltip for the collapsed rail, portalled so the sidebar's overflow can't clip it. */
function useRailTooltip(collapsed: boolean) {
  const [tip, setTip] = useState<{ text: string; top: number; left: number }>();
  useEffect(() => {
    if (!collapsed) setTip(undefined);
  }, [collapsed]);
  function show(event: React.SyntheticEvent) {
    if (!collapsed || window.matchMedia("(max-width: 760px)").matches) return;
    const target = (event.target as HTMLElement).closest<HTMLElement>(
      "[data-tip]",
    );
    if (!target) return setTip(undefined);
    const r = target.getBoundingClientRect();
    setTip({
      text: target.dataset.tip ?? "",
      top: r.top + r.height / 2,
      left: r.right + 10,
    });
  }
  const hide = () => setTip(undefined);
  const node =
    tip && typeof document !== "undefined"
      ? createPortal(
          <div
            role="presentation"
            style={{ top: tip.top, left: tip.left }}
            className="pointer-events-none fixed z-60 -translate-y-1/2 animate-[fade-in_120ms_ease-out] whitespace-nowrap rounded-md bg-primary px-2 py-1 text-[12px] font-medium text-primary-ink shadow-lg"
          >
            {tip.text}
          </div>,
          document.body,
        )
      : null;
  return {
    handlers: {
      onPointerOver: show,
      onFocus: show,
      onPointerLeave: hide,
      onBlur: hide,
    },
    node,
  };
}

export function Sidebar({
  pathname,
  me,
  demo,
  collapsed,
  mobileOpen,
  pendingRequests,
  unreadMessages,
  sprintInvites = 0,
  swapReviews = 0,
  onClose,
  onCompose,
  settingsOpen,
  onSettings,
  projects = [],
  week,
}: SidebarProps) {
  const drawer = useRef<HTMLElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const tooltip = useRailTooltip(collapsed);

  useEffect(() => {
    if (!mobileOpen) return;
    const media = window.matchMedia("(max-width: 760px)");
    if (!media.matches) {
      onClose();
      return;
    }
    const previouslyFocused = document.activeElement;
    const bodyWasLocked = document.body.classList.contains("overflow-hidden");
    document.body.classList.add("overflow-hidden");
    closeButton.current?.focus();
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
      if (event.key !== "Tab") return;
      const items = drawer.current?.querySelectorAll<HTMLElement>(
        "a[href], button:not([disabled]):not([data-desktop-control])",
      );
      const first = items?.[0];
      const last = items?.[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    }
    const onResize = () => {
      if (!media.matches) onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    media.addEventListener("change", onResize);
    return () => {
      if (!bodyWasLocked) document.body.classList.remove("overflow-hidden");
      document.removeEventListener("keydown", onKeyDown);
      media.removeEventListener("change", onResize);
      if (
        previouslyFocused instanceof HTMLElement &&
        previouslyFocused.isConnected
      )
        previouslyFocused.focus();
    };
  }, [mobileOpen, onClose]);

  return (
    <>
      {mobileOpen && (
        <button
          type="button"
          tabIndex={-1}
          aria-label="Close navigation backdrop"
          onClick={onClose}
          className="fixed inset-0 z-40 animate-[fade-in_200ms_ease-out] bg-black/60 backdrop-blur-sm min-[761px]:hidden"
        />
      )}
      <aside
        ref={drawer}
        id="workspace-sidebar"
        aria-label="Sidebar"
        role={mobileOpen ? "dialog" : undefined}
        aria-modal={mobileOpen || undefined}
        data-collapsed={collapsed}
        data-mobile-open={mobileOpen}
        {...tooltip.handlers}
        className="fixed inset-y-0 left-0 z-50 flex w-(--sidebar-width) flex-col overflow-hidden bg-sidebar transition-[width,translate,visibility] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none max-[760px]:invisible max-[760px]:w-72 max-[760px]:max-w-[calc(100vw-24px)] max-[760px]:-translate-x-full max-[760px]:shadow-2xl max-[760px]:data-[mobile-open=true]:visible max-[760px]:data-[mobile-open=true]:translate-x-0"
      >
        {/* Brand */}
        <div className="flex h-15 shrink-0 items-center justify-between gap-2 px-3 pl-4 rail:justify-center rail:px-0">
          <Link
            href="/"
            aria-label="BuildWithMe home"
            onClick={onClose}
            className="group/brand inline-flex min-h-10 min-w-0 items-center gap-2.5 whitespace-nowrap rounded-lg"
          >
            <LogoMark size={26} />
            <Wordmark className="rail:hidden" />
          </Link>
          <button
            ref={closeButton}
            type="button"
            aria-label="Close navigation"
            onClick={onClose}
            className="ml-auto hidden size-10 shrink-0 place-items-center rounded-lg bg-transparent text-muted hover:bg-surface-hover hover:text-ink max-[760px]:grid"
          >
            <X size={21} />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto px-3 pb-4 [scrollbar-width:thin] rail:px-3.5">
          {/* Primary actions */}
          <div className="grid gap-1 pt-1">
            <button
              type="button"
              onClick={onCompose}
              aria-label="Create a post"
              data-tip="New post  C"
              className="group/create flex min-h-10 w-full items-center gap-2.5 rounded-xl bg-primary px-3 text-[14px] font-medium text-primary-ink shadow-[inset_0_-1px_0_#00000026,0_1px_0_#ffffff14,0_4px_14px_-4px_#00000099] transition-[background-color,transform] duration-150 hover:bg-primary-hover active:scale-[0.98] motion-reduce:transition-none rail:size-10 rail:justify-center rail:px-0"
            >
              <span className="grid size-5 shrink-0 place-items-center rounded-full bg-brand text-brand-ink transition-transform duration-200 group-hover/create:rotate-90 motion-reduce:transition-none">
                <Plus size={11} />
              </span>
              <span className="rail:hidden">New post</span>
              <Kbd>C</Kbd>
            </button>
          </div>

          {/* Sections */}
          <nav ref={navRef} aria-label="Main navigation" className="relative">
            <SlidingIndicator
              container={navRef}
              selector='a[aria-current="page"]'
              className="rounded-lg bg-surface-raised shadow-card"
            />
            {groups.map(([group, links]) => (
              <div key={group} className="mt-5 rail:mt-3">
                <h2 className="mb-1 px-2.5 text-[11.5px] font-medium text-faint rail:hidden">
                  {group}
                </h2>
                <div
                  aria-hidden="true"
                  className="mx-auto mb-3 hidden h-px w-6 bg-border rail:block"
                />
                <ul className="focus-list grid gap-0.5">
                  {links.map(([href, name, Icon]) => {
                    const active =
                      workspaceSection(pathname) === href ||
                      (href !== "/" && pathname.startsWith(`${href}/`));
                    const count =
                      href === "/messages"
                        ? unreadMessages
                        : href === "/cofounders"
                          ? pendingRequests
                          : href === "/together"
                            ? sprintInvites
                            : href === "/swap"
                              ? swapReviews
                              : 0;
                    return (
                      <li key={href}>
                        <Link
                          href={href}
                          onClick={onClose}
                          aria-label={name}
                          data-tip={name}
                          aria-current={active ? "page" : undefined}
                          className={`group/link ${row} hover:bg-surface-hover/60 aria-[current=page]:bg-transparent aria-[current=page]:font-medium aria-[current=page]:text-ink rail:h-10`}
                        >
                          <Icon className="size-5 shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover/link:-rotate-6 group-hover/link:scale-110 motion-reduce:transition-none" />
                          <span
                            className={`${label} transition-transform duration-300 ease-(--ease-out-expo) group-hover/link:translate-x-0.5`}
                          >
                            {name}
                          </span>
                          {count > 0 && (
                            <span
                              aria-label={`${count} ${href === "/messages" ? "unread messages" : href === "/together" ? "sprint invitations" : "pending requests"}`}
                              className="ml-auto grid h-5 min-w-5 shrink-0 place-items-center rounded-full bg-brand px-1.5 text-[11px] font-semibold leading-none text-brand-ink tabular-nums rail:absolute rail:right-0.5 rail:top-0.5 rail:h-4 rail:min-w-4 rail:px-1 rail:text-[9.5px] rail:ring-2 rail:ring-sidebar"
                            >
                              {count > 99 ? "99+" : count}
                            </span>
                          )}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </nav>

          {projects.length > 0 && (
            <section
              aria-labelledby="sidebar-projects"
              className="mt-5 rail:hidden"
            >
              <h2
                id="sidebar-projects"
                className="mb-1 px-2.5 text-[11.5px] font-medium text-faint"
              >
                Your projects
              </h2>
              <ul className="grid gap-0.5">
                {projects.slice(0, 4).map((project) => (
                  <li key={project.id}>
                    <Link
                      href={project.href}
                      onClick={onClose}
                      aria-current={
                        pathname === project.href ? "page" : undefined
                      }
                      className={`${row} gap-2.5 aria-[current=page]:bg-surface-active aria-[current=page]:text-ink`}
                    >
                      <ProjectMark project={project} size={24} />
                      <span className={label}>{project.name}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        {/* Your week and your account */}
        <div className="shrink-0 px-3 pb-3 pt-2 rail:px-3.5">
          {week && <WeekMeter stats={week} onNavigate={onClose} />}
          <div className="flex items-center gap-1 rounded-2xl p-1.5 shadow-card rail:flex-col rail:p-0 rail:shadow-none">
            <Link
              href="/profile"
              onClick={onClose}
              aria-label={`Your profile, ${me.name}`}
              data-tip={me.name}
              aria-current={pathname === "/profile" ? "page" : undefined}
              className="flex min-h-11 min-w-0 flex-1 items-center gap-2.5 rounded-xl px-1.5 text-ink transition-colors hover:bg-surface-hover rail:size-10 rail:flex-none rail:justify-center rail:px-0"
            >
              <span className="relative shrink-0">
                <Avatar profile={me} size={33} />
                <span className="absolute -bottom-0.5 -right-0.5 size-2.5 rounded-full bg-mint ring-2 ring-surface rail:ring-sidebar" />
              </span>
              <span className="min-w-0 flex-1 rail:hidden">
                <strong className="block truncate text-[13.5px] font-medium leading-tight">
                  {me.name}
                </strong>
                <span className="mt-0.5 block truncate text-[12px] text-faint">
                  {demo ? "Local preview" : `@${me.username}`}
                </span>
              </span>
            </Link>
            <button
              type="button"
              onClick={onSettings}
              aria-label="Settings"
              aria-haspopup="dialog"
              aria-expanded={settingsOpen}
              data-tip="Settings"
              className="group/settings grid size-9 shrink-0 place-items-center rounded-xl bg-transparent text-faint transition-colors hover:bg-surface-hover hover:text-ink aria-expanded:bg-surface-hover aria-expanded:text-ink rail:order-first rail:size-10"
            >
              <Settings2 size={20} className="" />
            </button>
          </div>
        </div>
      </aside>
      {tooltip.node}
    </>
  );
}

/** Collapses the sidebar to an icon rail and back. Lives in the topbar. */
export function SidebarToggle({
  collapsed,
  onToggle,
  className = "",
}: {
  collapsed: boolean;
  onToggle: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      aria-controls="workspace-sidebar"
      aria-expanded={!collapsed}
      aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
      title={`${collapsed ? "Expand" : "Collapse"} sidebar (⌘B)`}
      onClick={onToggle}
      className={`grid size-9 shrink-0 cursor-e-resize place-items-center rounded-lg bg-transparent text-muted transition-colors hover:bg-surface-hover hover:text-ink ${className}`}
    >
      {collapsed ? (
        <SidebarExpand size={20} aria-hidden="true" />
      ) : (
        <SidebarCollapse size={20} aria-hidden="true" />
      )}
    </button>
  );
}

/** A small reminder of the week: streak, goals shipped, days left. */
function WeekMeter({
  stats,
  onNavigate,
}: {
  stats: WeekStats;
  onNavigate: () => void;
}) {
  const ratio = stats.total ? stats.shipped / stats.total : 0;
  return (
    <Link
      href="/ship"
      onClick={onNavigate}
      aria-label={`This week: ${stats.shipped} of ${stats.total} goals shipped, ${stats.streak} week streak`}
      data-tip={`${stats.shipped}/${stats.total} shipped`}
      className="group/meter mb-2 block rounded-2xl px-3 py-2.5 transition-colors hover:bg-surface-hover/60 rail:hidden"
    >
      <span className="flex items-center justify-between text-[12px]">
        <span className="font-medium text-muted group-hover/meter:text-ink">
          This week
        </span>
        <span className="inline-flex items-center gap-1 tabular-nums text-gold-text">
          <Flame size={12} /> {stats.streak}
        </span>
      </span>
      <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-surface-active">
        <span
          className="block h-full rounded-full bg-mint transition-[width] duration-700"
          style={{ width: `${Math.max(ratio ? 6 : 0, ratio * 100)}%` }}
        />
      </span>
      <span className="mt-1.5 block text-[11.5px] tabular-nums text-faint">
        {stats.total
          ? `${stats.shipped} of ${stats.total} goals shipped`
          : "Commit to a goal this week"}
      </span>
    </Link>
  );
}
