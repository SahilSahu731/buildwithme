"use client";

import Link from "next/link";
import { useState } from "react";
import {
  PiList,
  PiMagnifyingGlass,
  PiChatCircleTextFill,
  PiQuestionFill,
  PiPlus,
  PiCrownFill,
  PiPlayCircleFill,
  PiArrowRight,
} from "react-icons/pi";
import { useWorkspace } from "@/components/providers/workspace-provider";
import { Modal } from "@/components/ui/modal";
import { BrandMark } from "@/components/ui/brand";
import { ShipArt, SwapArt, TogetherArt } from "@/components/ui/art";
import { NotificationCenter } from "./notification-center";
import { FeedbackDialog } from "./feedback-dialog";
import { SidebarToggle } from "./sidebar";
import { tint } from "@/lib/tints";

const helpSteps = [
  {
    href: "/ship",
    title: "Ship every week",
    body: "Commit to small goals on Monday, mark them shipped with proof.",
    cta: "Plan this week",
    Art: ShipArt,
    tone: "mint",
  },
  {
    href: "/swap",
    title: "Swap honest feedback",
    body: "Review a builder's product to earn reviews of your own.",
    cta: "Give a review",
    Art: SwapArt,
    tone: "gold",
  },
  {
    href: "/together",
    title: "Build together",
    body: "Try a two-week sprint with someone before calling it cofounding.",
    cta: "Find a sprint",
    Art: TogetherArt,
    tone: "iris",
  },
] as const;

export function Topbar({
  label,
  pathname,
  menuOpen,
  onMenu,
  onSearch,
  onCompose,
  sidebarCollapsed,
  onToggleSidebar,
}: {
  label: string;
  pathname: string;
  menuOpen: boolean;
  onMenu: () => void;
  onSearch: () => void;
  onCompose: () => void;
  sidebarCollapsed?: boolean;
  onToggleSidebar?: () => void;
}) {
  const { demo, loading } = useWorkspace();
  const [feedback, setFeedback] = useState(false);
  const [help, setHelp] = useState(false);
  return (
    <>
      <header
        aria-label={`${label} tools`}
        className="sticky top-0 z-30 flex h-16 items-center gap-3 rounded-t-[22px] bg-header px-4 backdrop-blur-xl backdrop-saturate-150 min-[761px]:top-(--frame) max-[760px]:h-15 max-[760px]:gap-2 max-[760px]:px-3"
      >
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <button
            type="button"
            className="hidden size-10 shrink-0 items-center justify-center rounded-lg bg-transparent text-muted hover:bg-surface-hover hover:text-ink max-[760px]:flex"
            aria-label="Open navigation"
            aria-controls="workspace-sidebar"
            aria-expanded={menuOpen}
            onClick={onMenu}
          >
            <PiList size={23} />
          </button>
          {onToggleSidebar && (
            <SidebarToggle
              collapsed={!!sidebarCollapsed}
              onToggle={onToggleSidebar}
              className="max-[760px]:hidden"
            />
          )}
          <span className="hidden max-[760px]:inline-flex">
            <BrandMark size={28} />
          </span>
          <span
            aria-hidden="true"
            className="mx-1 h-5 w-px bg-border-strong max-[760px]:hidden"
          />
          <span className="truncate text-[15px] font-medium text-ink">
            {label}
          </span>
        </div>
        <button
          type="button"
          aria-label="Search builders and projects"
          title="Search (Ctrl / ⌘ K)"
          onClick={onSearch}
          className="group/search flex h-10 w-full max-w-110 items-center gap-2.5 rounded-xl bg-surface pl-3.5 pr-2 text-left text-muted shadow-card transition-colors hover:bg-surface-raised hover:text-ink max-[1100px]:max-w-80 max-[760px]:size-10 max-[760px]:justify-center max-[760px]:bg-transparent max-[760px]:p-0 max-[760px]:shadow-none"
        >
          <PiMagnifyingGlass size={17} className="shrink-0" />
          <span className="flex-1 truncate text-[14px] max-[760px]:hidden">
            Search builders, projects, pages…
          </span>
          <kbd className="rounded-md bg-surface-active px-1.5 py-0.5 font-sans text-[11px] text-muted max-[1000px]:hidden">
            ⌘K
          </kbd>
        </button>
        <div className="flex flex-1 shrink-0 items-center justify-end gap-1 max-[760px]:flex-none max-[760px]:gap-0.5">
          <Link
            href="/pricing"
            className="group/pro inline-flex min-h-9 items-center gap-1.5 rounded-full bg-transparent pr-3.5 pl-2.5 text-[13.5px] text-muted transition-colors hover:bg-brand-soft hover:text-brand-text max-[1300px]:hidden"
          >
            <PiCrownFill
              size={17}
              className="shrink-0 text-brand transition-transform group-hover/pro:-rotate-12"
            />
            Pro
          </Link>
          <button
            type="button"
            onClick={() => setFeedback(true)}
            className="group/fb inline-flex min-h-9 items-center gap-2 rounded-full bg-transparent pl-2.5 pr-3.5 text-[13.5px] text-muted transition-colors hover:bg-azure-soft hover:text-azure-text max-[1100px]:px-0 max-[1100px]:size-9 max-[1100px]:justify-center max-[760px]:hidden"
          >
            <PiChatCircleTextFill size={19} className="shrink-0 text-azure" />
            <span className="max-[1100px]:sr-only">Feedback</span>
          </button>
          <button
            type="button"
            aria-label="Help and shortcuts"
            title="Help and shortcuts"
            onClick={() => setHelp(true)}
            className="grid size-9 place-items-center rounded-full bg-transparent text-gold transition-colors hover:bg-gold-soft max-[760px]:hidden"
          >
            <PiQuestionFill size={19} />
          </button>
          <NotificationCenter />
          {!loading && demo && (
            <Link
              href={
                pathname === "/"
                  ? "/login"
                  : `/login?next=${encodeURIComponent(pathname)}`
              }
              className="ml-2 inline-flex min-h-9 shrink-0 items-center justify-center rounded-full bg-primary px-4 text-[13.5px] font-medium whitespace-nowrap text-primary-ink transition-colors hover:bg-primary-hover max-[760px]:ml-1"
            >
              Sign in
            </Link>
          )}
        </div>
      </header>
      <FeedbackDialog
        open={feedback}
        onClose={() => setFeedback(false)}
        path={pathname}
      />
      <Modal
        open={help}
        onClose={() => setHelp(false)}
        title="How BuildWithMe works"
        icon={<PiQuestionFill size={20} />}
        tone="gold"
        size="lg"
        description="Three habits that turn solo building into building with people."
      >
        <ol className="stagger m-0 grid list-none grid-cols-3 gap-3 p-0 max-[700px]:grid-cols-1">
          {helpSteps.map(({ href, title, body, cta, Art, tone }, i) => (
            <li key={href} className="min-w-0">
              <Link
                href={href}
                onClick={() => setHelp(false)}
                className="group/step flex h-full flex-col overflow-hidden rounded-[20px] bg-canvas/70 transition-[background-color,translate] duration-500 ease-(--ease-out-expo) hover:-translate-y-1 hover:bg-surface-raised"
              >
                <span
                  className={`relative grid h-28 place-items-center overflow-hidden ${tint[tone].tile} max-[700px]:h-22`}
                >
                  <Art className="h-[86%] w-auto transition-transform duration-700 ease-(--ease-out-expo) group-hover/step:scale-[1.08]" />
                  <span className="absolute top-3 left-3.5 text-[11.5px] font-medium tabular-nums text-ink/60">
                    0{i + 1}
                  </span>
                </span>
                <span className="flex flex-1 flex-col p-4">
                  <span className="block text-[15px] font-medium text-ink">
                    {title}
                  </span>
                  <span className="mt-1 mb-3 block text-[13px] leading-relaxed text-muted">
                    {body}
                  </span>
                  <span
                    className={`mt-auto inline-flex items-center gap-1 text-[12.5px] font-medium ${tint[tone].text}`}
                  >
                    {cta}
                    <PiArrowRight
                      size={13}
                      className="transition-transform duration-300 group-hover/step:translate-x-1"
                    />
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ol>
        <div className="mt-3 grid grid-cols-2 gap-3 max-[700px]:grid-cols-1">
          <div className="grid content-start gap-1 rounded-[20px] bg-canvas/70 p-2">
            <p className="m-0 px-2.5 pt-2 pb-1 text-[12px] text-muted">
              Get going
            </p>
            {(
              [
                [
                  "Share what you're building",
                  "Post an update, a launch, or an idea.",
                  PiPlus,
                  "clay",
                  () => onCompose(),
                ],
                [
                  "Send us feedback",
                  "Ideas and rough edges, straight to us.",
                  PiChatCircleTextFill,
                  "azure",
                  () => setFeedback(true),
                ],
              ] as const
            ).map(([label, hint, Icon, tone, run]) => (
              <button
                key={label}
                type="button"
                onClick={() => {
                  setHelp(false);
                  run();
                }}
                className="group/act flex w-full items-center gap-3 rounded-2xl bg-transparent p-2.5 text-left transition-colors hover:bg-surface-raised"
              >
                <span
                  className={`grid size-9 shrink-0 place-items-center rounded-xl transition-transform duration-500 ease-(--ease-out-expo) group-hover/act:-rotate-8 group-hover/act:scale-110 ${tint[tone].tile}`}
                >
                  <Icon size={17} />
                </span>
                <span className="min-w-0">
                  <span className="block text-[14px] font-medium text-ink">
                    {label}
                  </span>
                  <span className="block truncate text-[12px] text-muted">
                    {hint}
                  </span>
                </span>
              </button>
            ))}
            <Link
              href="/how-it-works"
              onClick={() => setHelp(false)}
              className="group/act flex w-full items-center gap-3 rounded-2xl bg-transparent p-2.5 text-left transition-colors hover:bg-surface-raised"
            >
              <span
                className={`grid size-9 shrink-0 place-items-center rounded-xl transition-transform duration-500 ease-(--ease-out-expo) group-hover/act:-rotate-8 group-hover/act:scale-110 ${tint.mint.tile}`}
              >
                <PiPlayCircleFill size={17} />
              </span>
              <span className="min-w-0">
                <span className="block text-[14px] font-medium text-ink">
                  See how it works
                </span>
                <span className="block truncate text-[12px] text-muted">
                  A week on BuildWithMe, played out.
                </span>
              </span>
            </Link>
          </div>
          <div className="rounded-[20px] bg-canvas/70 p-2">
            <p className="m-0 px-2.5 pt-2 pb-1 text-[12px] text-muted">
              Keyboard shortcuts
            </p>
            {(
              [
                ["Search builders & projects", ["⌘", "K"]],
                ["Create a post", ["C"]],
                ["Close a dialog or dropdown", ["Esc"]],
              ] as const
            ).map(([label, keys]) => (
              <div
                key={label}
                className="flex min-h-11 items-center justify-between gap-3 rounded-xl px-2.5 text-[13px] text-text"
              >
                <span>{label}</span>
                <span className="flex gap-1">
                  {keys.map((key) => (
                    <kbd
                      key={key}
                      className="grid min-w-6.5 place-items-center rounded-md bg-surface-raised px-1.5 py-0.5 font-sans text-[11.5px] text-ink shadow-card"
                    >
                      {key}
                    </kbd>
                  ))}
                </span>
              </div>
            ))}
          </div>
        </div>
      </Modal>
    </>
  );
}
