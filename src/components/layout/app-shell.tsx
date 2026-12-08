"use client";

import { LogoSpinner } from "@/components/ui/brand";

import { usePreferences } from "@/lib/preferences";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  PiHouseSimple as Home,
  PiHouseSimpleFill as HomeFill,
  PiUsers as Users,
  PiUsersFill as UsersFill,
  PiChatCircle as MessageCircle,
  PiChatCircleFill as MessageCircleFill,
  PiPlusBold as Plus,
  PiChatsCircle as Chats,
  PiChatsCircleFill as ChatsFill,
} from "react-icons/pi";
import { useWorkspace } from "@/components/providers/workspace-provider";
import { Avatar } from "@/components/ui/avatar";
import { Modal } from "@/components/ui/modal";
import { Composer } from "@/components/feed/composer";
import { ProfilePreview } from "@/components/ui/profile-preview";
import type { Profile } from "@/lib/types";
import { recordLink, workspaceSection } from "@/lib/public-links";
import { previewShip, shipStats } from "@/lib/ship";
import { previewSwap, unratedReviews } from "@/lib/swap";
import { CommandPalette } from "./command-palette";
import { Sidebar } from "./sidebar";
import { SettingsDialog } from "./settings-dialog";
import { Topbar } from "./topbar";
import { DiscoverySidebar } from "./discovery-sidebar";
import { useSidebarPreference } from "./use-sidebar-preference";
import { PiPencilSimpleLineDuotone } from "react-icons/pi";

const mobileLinks = [
  ["/", "Home", Home, HomeFill],
  ["/swap", "Swap", Chats, ChatsFill],
  ["/cofounders", "Builders", Users, UsersFill],
  ["/messages", "Messages", MessageCircle, MessageCircleFill],
] as const;

const pageLabels: Record<string, string> = {
  "/": "Home",
  "/feed": "Feed",
  "/explore": "Projects",
  "/cofounders": "Builders",
  "/messages": "Messages",
  "/bookmarks": "Saved",
  "/ship": "Ship week",
  "/together": "Build together",
  "/swap": "Feedback swap",
  "/how-it-works": "How it works",
  "/tools": "Founder tools",
  "/pricing": "Pricing",
};

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { data, me, demo, loading, error, refresh, resetDemo, notify } =
    useWorkspace();
  const [menu, setMenu] = useState(false);
  const [collapsed, toggleSidebar] = useSidebarPreference();
  const closeMenu = useCallback(() => setMenu(false), []);
  const [prefs] = usePreferences();
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.accent = prefs.accent;
    root.dataset.motion = prefs.motion;
  }, [prefs.accent, prefs.motion]);
  const [compose, setCompose] = useState(false);
  const [settings, setSettings] = useState(false);
  const [search, setSearch] = useState(false);
  const [profile, setProfile] = useState<Profile>();
  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setMenu(false);
        setSearch((value) => !value);
        return;
      }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "b") {
        event.preventDefault();
        toggleSidebar();
        return;
      }
      // "C" opens the composer unless the person is typing or a dialog is open.
      const target = event.target as HTMLElement | null;
      if (
        event.key.toLowerCase() === "c" &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.altKey &&
        !target?.closest("input, textarea, select, [contenteditable]") &&
        !document.querySelector("dialog[open]")
      ) {
        event.preventDefault();
        setCompose(true);
      }
    };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [toggleSidebar]);
  const requests = data.connections.filter(
    (c) => c.recipientId === me.id && c.status === "pending",
  );
  const label =
    pageLabels[pathname] ||
    (pathname.startsWith("/projects/")
      ? "Project"
      : pathname.startsWith("/posts/")
        ? "Post"
        : pathname.startsWith("/builders/")
          ? "Builder"
          : pathname.startsWith("/tools/")
            ? "Founder tools"
            : pathname === "/safety"
              ? "Moderation"
              : "Profile");
  const showDiscovery =
    pathname === "/" || pathname === "/feed" || pathname === "/bookmarks";
  // Chat fills the whole panel, edge to edge.
  const chat = pathname === "/messages";
  const myProjects = data.projects
    .filter((p) => p.ownerId === me.id)
    .map((p) => ({ ...p, href: recordLink("projects", p.id, demo) }));
  async function signOut() {
    try {
      const response = await fetch("/api/auth/signout", { method: "POST" });
      if (!response.ok) throw new Error();
      window.location.assign("/");
    } catch {
      notify("Couldn't sign out. Please try again.");
    }
  }
  return (
    <div
      data-sidebar-collapsed={collapsed}
      className="min-h-svh [--frame:12px] [--sidebar-width:256px] min-[761px]:data-[sidebar-collapsed=true]:[--sidebar-width:72px]"
    >
      {/* The frame: everything outside the inset panel is painted backdrop, so
          the page reads as one floating sheet while the window still scrolls. */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed bottom-(--frame) left-(--sidebar-width) right-(--frame) top-(--frame) z-35 rounded-[22px] shadow-[0_0_0_1px_var(--color-border),inset_0_1px_0_#ffffff0a,0_0_0_100vmax_var(--color-backdrop)] transition-[left] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none max-[760px]:hidden"
      />
      {prefs.grain && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-55 opacity-[0.035] mix-blend-soft-light bg-[url('/grain.svg')]"
        />
      )}
      <a
        className="sr-only focus:not-sr-only focus:fixed focus:left-5 focus:top-3 focus:z-2000 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-3 focus:text-primary-ink"
        href="#main-content"
      >
        Skip to content
      </a>
      <Sidebar
        pathname={pathname}
        me={me}
        demo={demo}
        collapsed={collapsed}
        mobileOpen={menu}
        pendingRequests={requests.length}
        swapReviews={unratedReviews(previewSwap(data), me.id).length}
        week={(() => {
          const stats = shipStats(previewShip(data), me.id);
          return {
            shipped: stats.thisWeekShipped,
            total: stats.thisWeekTotal,
            streak: stats.streak,
          };
        })()}
        sprintInvites={
          previewShip(data).sprints.filter(
            (s) => s.status === "invited" && s.partnerId === me.id,
          ).length
        }
        unreadMessages={data.conversations
          .filter(
            (conversation) =>
              conversation.memberIds.includes(me.id) &&
              !prefs.muted.includes(conversation.id),
          )
          .reduce(
            (count, conversation) =>
              count +
              conversation.messages.filter(
                (message) => message.senderId !== me.id && !message.readAt,
              ).length,
            0,
          )}
        onToggle={toggleSidebar}
        onClose={closeMenu}
        onCompose={() => {
          setCompose(true);
          closeMenu();
        }}
        settingsOpen={settings}
        onSettings={() => {
          setSettings(true);
          closeMenu();
        }}
        onSearch={() => setSearch(true)}
        projects={myProjects}
      />
      <div className="@container ml-(--sidebar-width) min-h-screen py-(--frame) pr-(--frame) transition-[margin-left] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none max-[760px]:ml-0 max-[760px]:py-0 max-[760px]:pr-0 max-[760px]:pb-17.5">
        <Topbar
          label={label}
          pathname={pathname}
          menuOpen={menu}
          onMenu={() => setMenu(true)}
          onSearch={() => setSearch(true)}
          onCompose={() => setCompose(true)}
          sidebarCollapsed={collapsed}
          onToggleSidebar={toggleSidebar}
        />
        <main
          id="main-content"
          className={
            chat
              ? "h-[calc(100svh-88px)] overflow-hidden max-[760px]:h-[calc(100svh-128px)]"
              : showDiscovery
                ? "mx-auto grid max-w-312 grid-cols-1 gap-14 px-16 pb-20 pt-8 @min-[980px]:grid-cols-[minmax(0,1fr)_300px] max-[1300px]:gap-10 max-[1300px]:px-11 max-[950px]:px-7 max-[760px]:px-5 max-[760px]:pb-8.75 max-[760px]:pt-5 max-[390px]:px-4"
                : "max-w-284 my-0 mx-auto pt-12 px-20 pb-20 min-[1600px]:pt-14 max-[1300px]:px-14 max-[1200px]:pt-10 max-[1200px]:px-11 max-[1200px]:pb-16 max-[950px]:px-7 max-[760px]:pt-5 max-[760px]:px-5 max-[760px]:pb-8.75 max-[760px]:max-w-190 max-[390px]:px-4"
          }
        >
          <div className={chat ? "h-full min-w-0" : "min-w-0"}>
            {error && (
              <div
                role="alert"
                className="flex items-center justify-between gap-3.75 border bg-brand-soft text-brand-text rounded-2xl py-3 px-4 text-[14px] mb-6 border-brand-border [&_button]:py-1 [&_button]:px-0 [&_button]:bg-transparent [&_button]:text-inherit [&_button]:underline [&_button]:whitespace-nowrap max-[760px]:text-[13px]"
              >
                <span>{error}</span>
                <button onClick={() => void refresh()}>Try again</button>
              </div>
            )}
            {loading && (
              <div
                className="fixed right-5 bottom-4 z-20 flex items-center gap-2 rounded-full border border-border-strong bg-surface-raised px-3.5 py-2 text-[12px] text-muted shadow-float max-[760px]:bottom-21 max-[760px]:text-[11px]"
                role="status"
              >
                <LogoSpinner size={16} />
                Loading workspace…
              </div>
            )}
            {children}
          </div>
          {showDiscovery && <DiscoverySidebar pathname={pathname} />}
        </main>
        <nav
          className="fixed inset-x-0 bottom-0 z-40 hidden h-17 items-center justify-around border-t border-border bg-header px-2 pb-[max(6px,env(safe-area-inset-bottom))] pt-1.5 backdrop-blur-2xl max-[760px]:flex"
          aria-label="Mobile navigation"
        >
          {mobileLinks.slice(0, 2).map(([href, name, icon, activeIcon]) => {
            const active = workspaceSection(pathname) === href;
            const Icon = active ? activeIcon : icon;
            return (
              <Link
                key={href}
                href={href}
                aria-label={name}
                aria-current={active ? "page" : undefined}
                className="grid size-12 place-items-center rounded-lg text-muted transition-colors aria-[current=page]:text-ink"
              >
                <Icon size={26} />
              </Link>
            );
          })}
          <button
            type="button"
            aria-label="Create a post"
            onClick={() => setCompose(true)}
            className="grid size-10 place-items-center rounded-xl bg-brand text-brand-ink shadow-[inset_0_1px_0_#ffffff26,0_6px_18px_-6px_#c96442aa] transition-colors hover:bg-brand-hover"
          >
            <Plus size={20} />
          </button>
          {mobileLinks.slice(2).map(([href, name, icon, activeIcon]) => {
            const active = workspaceSection(pathname) === href;
            const Icon = active ? activeIcon : icon;
            return (
              <Link
                key={href}
                href={href}
                aria-label={name}
                aria-current={active ? "page" : undefined}
                className="grid size-12 place-items-center rounded-lg text-muted transition-colors aria-[current=page]:text-ink"
              >
                <Icon size={26} />
              </Link>
            );
          })}
          <Link
            href="/profile"
            aria-label="Profile"
            aria-current={pathname === "/profile" ? "page" : undefined}
            className="group/me grid size-12 place-items-center rounded-lg"
          >
            <span className="rounded-full p-[2px] group-aria-[current=page]/me:bg-ink">
              <span className="block rounded-full bg-canvas p-px">
                <Avatar profile={me} size={27} />
              </span>
            </span>
          </Link>
        </nav>
      </div>
      <SettingsDialog
        open={settings}
        onClose={() => setSettings(false)}
        me={me}
        demo={demo}
        collapsed={collapsed}
        onToggleSidebar={toggleSidebar}
        onResetDemo={resetDemo}
        onSignOut={() => void signOut()}
      />
      <Modal
        open={compose}
        onClose={() => setCompose(false)}
        title="Create a post"
        description="Share an update, a launch, or a call for a cofounder."
        icon={<PiPencilSimpleLineDuotone size={20} />}
        tone="clay"
      >
        <Composer expanded onDone={() => setCompose(false)} />
      </Modal>
      <CommandPalette
        open={search}
        onClose={() => setSearch(false)}
        demo={demo}
        me={me}
        profiles={data.profiles}
        projects={data.projects}
        onCompose={() => setCompose(true)}
        onSettings={() => setSettings(true)}
        onOpenProfile={setProfile}
      />
      <ProfilePreview profile={profile} onClose={() => setProfile(undefined)} />
    </div>
  );
}
