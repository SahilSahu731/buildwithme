"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  PiArrowCounterClockwise as RotateCcw,
  PiCaretRight as ChevronRight,
  PiChatsCircleDuotone,
  PiCheckBold,
  PiGearSixDuotone,
  PiKeyboardDuotone,
  PiPaletteDuotone,
  PiShieldCheckDuotone,
  PiSignOut as LogOut,
  PiUserCircleDuotone,
  PiWrenchDuotone,
} from "react-icons/pi";
import { Avatar } from "@/components/ui/avatar";
import { Modal } from "@/components/ui/modal";
import { ProjectCover } from "@/components/ui/art";
import { SlidingIndicator } from "@/components/ui/sliding-indicator";
import {
  bubbleStyle,
  bubbleTones,
  chatText,
  wallpapers,
} from "@/components/features/chat-style";
import { usePreferences, type Preferences } from "@/lib/preferences";
import { tint, type Tint } from "@/lib/tints";
import type { Profile } from "@/lib/types";

type SettingsDialogProps = {
  open: boolean;
  onClose: () => void;
  me: Profile;
  demo: boolean;
  collapsed: boolean;
  onToggleSidebar: () => void;
  onResetDemo: () => void;
  onSignOut: () => void;
};

const sections = [
  ["account", "Account", PiUserCircleDuotone, "clay"],
  ["appearance", "Appearance", PiPaletteDuotone, "rose"],
  ["chat", "Chat", PiChatsCircleDuotone, "azure"],
  ["privacy", "Privacy & safety", PiShieldCheckDuotone, "mint"],
  ["shortcuts", "Shortcuts", PiKeyboardDuotone, "gold"],
  ["workspace", "Workspace", PiWrenchDuotone, "iris"],
] as const;

const hueVar = (tone: Tint) =>
  tone === "clay" ? "#c96442" : `var(--color-${tone})`;
const accentVar: Record<Tint, string> = {
  clay: "#c96442",
  gold: "var(--color-gold)",
  mint: "var(--color-mint)",
  azure: "var(--color-azure)",
  iris: "var(--color-iris)",
  rose: "var(--color-rose)",
};
const toneNames: Record<Tint, string> = {
  clay: "Clay",
  gold: "Gold",
  mint: "Mint",
  azure: "Azure",
  iris: "Iris",
  rose: "Rose",
};

function Section({
  id,
  title,
  hint,
  children,
}: {
  id: string;
  title: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <section
      id={`settings-${id}`}
      data-section={id}
      aria-labelledby={`settings-${id}-title`}
      className="scroll-mt-2"
    >
      <h3
        id={`settings-${id}-title`}
        className="m-0 text-[16px] font-medium tracking-[-0.01em]"
      >
        {title}
      </h3>
      {hint && <p className="m-0 mt-0.5 text-[12.5px] text-muted">{hint}</p>}
      <div className="mt-3.5 grid gap-3">{children}</div>
    </section>
  );
}

/** A labelled row on a recessed tile. */
function Row({
  title,
  hint,
  icon,
  children,
  as: Tag = "div",
}: {
  title: ReactNode;
  hint?: ReactNode;
  icon?: ReactNode;
  children?: ReactNode;
  as?: "div" | "label";
}) {
  return (
    <Tag
      className={`flex min-h-15 items-center gap-3.5 rounded-2xl bg-canvas/70 px-4 py-3 ${Tag === "label" ? "cursor-pointer transition-colors hover:bg-surface-raised" : ""}`}
    >
      {icon}
      <span className="min-w-0 flex-1">
        <span className="block text-[14px] font-medium">{title}</span>
        {hint && (
          <span className="mt-0.5 block text-[12.5px] leading-relaxed text-muted">
            {hint}
          </span>
        )}
      </span>
      {children}
    </Tag>
  );
}

function Switch({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <>
      <input
        type="checkbox"
        role="switch"
        aria-label={label}
        checked={checked}
        onChange={onChange}
        className="peer sr-only"
      />
      <span
        aria-hidden="true"
        className="relative h-6 w-10 shrink-0 rounded-full bg-surface-active transition-colors after:absolute after:top-1 after:left-1 after:size-4 after:rounded-full after:bg-muted after:shadow-sm after:transition-transform after:duration-300 after:ease-(--ease-out-expo) peer-checked:bg-brand peer-checked:after:translate-x-4 peer-checked:after:bg-white peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand"
      />
    </>
  );
}

/** A choice drawn as a small illustrated card. */
function ArtChoice({
  name,
  value,
  checked,
  onChange,
  label,
  children,
}: {
  name: string;
  value: string;
  checked: boolean;
  onChange: () => void;
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="group/choice cursor-pointer">
      <input
        type="radio"
        name={name}
        value={value}
        checked={checked}
        onChange={onChange}
        className="peer sr-only"
      />
      <span className="relative block overflow-hidden rounded-2xl bg-canvas/70 p-1.5 transition-[background-color,translate] duration-300 ease-(--ease-out-expo) group-hover/choice:-translate-y-0.5 group-hover/choice:bg-surface-raised peer-checked:bg-surface-hover peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand">
        <span className="block h-18 overflow-hidden rounded-xl bg-surface">
          {children}
        </span>
        <span className="flex items-center justify-between px-1.5 pt-2 pb-1 text-[12.5px]">
          <span className={checked ? "font-medium text-ink" : "text-muted"}>
            {label}
          </span>
          <span
            className={`grid size-4 place-items-center rounded-full bg-brand text-brand-ink transition-[scale,opacity] duration-300 ease-(--ease-out-expo) ${checked ? "scale-100 opacity-100" : "scale-50 opacity-0"}`}
          >
            <PiCheckBold size={9} />
          </span>
        </span>
      </span>
    </label>
  );
}

/** A tiny app: sidebar lines, a card and a button in the accent. */
function AccentArt({ tone }: { tone: Tint }) {
  const c = accentVar[tone];
  return (
    <svg viewBox="0 0 120 72" className="size-full" aria-hidden="true">
      <rect width="30" height="72" fill="var(--color-backdrop)" />
      {[12, 22, 32, 42].map((y, i) => (
        <rect
          key={y}
          x="7"
          y={y}
          width={i === 0 ? 16 : 13}
          height="4"
          rx="2"
          fill={i === 0 ? c : "var(--color-ink)"}
          opacity={i === 0 ? 1 : 0.18}
        />
      ))}
      <rect
        x="38"
        y="10"
        width="74"
        height="34"
        rx="7"
        fill="var(--color-surface-raised)"
      />
      <rect x="45" y="17" width="12" height="12" rx="4" fill={c} opacity=".9" />
      <rect
        x="62"
        y="18"
        width="34"
        height="4"
        rx="2"
        fill="var(--color-ink)"
        opacity=".35"
      />
      <rect
        x="62"
        y="25"
        width="22"
        height="4"
        rx="2"
        fill="var(--color-ink)"
        opacity=".15"
      />
      <rect
        className="origin-center transition-transform duration-500 ease-(--ease-out-expo) [transform-box:fill-box] group-hover/choice:scale-110"
        x="38"
        y="52"
        width="40"
        height="12"
        rx="6"
        fill={c}
      />
      <rect
        x="83"
        y="52"
        width="29"
        height="12"
        rx="6"
        fill="var(--color-ink)"
        opacity=".1"
      />
    </svg>
  );
}

function MotionArt({ calm }: { calm: boolean }) {
  return (
    <svg viewBox="0 0 120 72" className="size-full" aria-hidden="true">
      {[0, 1, 2, 3, 4].map((i) => (
        <rect
          key={i}
          x={18 + i * 18}
          y={calm ? 30 : 44 - i * 7}
          width="12"
          height="12"
          rx="4"
          fill={i === 4 ? "var(--color-brand)" : "var(--color-ink)"}
          opacity={i === 4 ? 1 : 0.15 + i * 0.12}
          style={
            calm
              ? undefined
              : { animation: `float 2.4s ease-in-out ${i * 0.15}s infinite` }
          }
        />
      ))}
      {!calm && (
        <path
          d="M14 58 C 40 56, 70 40, 104 20"
          fill="none"
          stroke="var(--color-brand)"
          strokeOpacity=".35"
          strokeWidth="2"
          strokeDasharray="2 5"
          strokeLinecap="round"
        />
      )}
    </svg>
  );
}

/** A two-bubble preview in the current chat style. */
function ChatPreview({ prefs }: { prefs: Preferences }) {
  return (
    <div
      style={bubbleStyle(prefs.bubble)}
      className={`rounded-2xl bg-canvas p-4 ${wallpapers[prefs.wallpaper].className}`}
      aria-hidden="true"
    >
      <div
        className={`flex flex-col ${prefs.density === "compact" ? "gap-1" : "gap-2"} ${chatText[prefs.chatText]}`}
      >
        <span className="max-w-[75%] self-start rounded-[18px] rounded-bl-md bg-surface-raised px-3.5 py-2 text-text">
          Shipped the onboarding flow 🎉
        </span>
        <span className="max-w-[75%] self-start rounded-[18px] rounded-tl-md rounded-bl-md bg-surface-raised px-3.5 py-2 text-text">
          Want to swap feedback?
        </span>
        <span className="max-w-[75%] self-end rounded-[18px] rounded-br-md bg-(--bubble) px-3.5 py-2 text-(--bubble-ink)">
          Yes! Sending mine tonight.
        </span>
      </div>
    </div>
  );
}

function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: readonly (readonly [T, string])[];
  onChange: (value: T) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  return (
    <div
      ref={ref}
      role="radiogroup"
      aria-label={label}
      className="relative flex shrink-0 rounded-full bg-surface p-0.5"
    >
      <SlidingIndicator
        container={ref}
        selector='[aria-checked="true"]'
        className="rounded-full bg-surface-active"
      />
      {options.map(([v, text]) => (
        <button
          key={v}
          type="button"
          role="radio"
          aria-checked={value === v}
          onClick={() => onChange(v)}
          className="relative z-1 min-h-7.5 rounded-full bg-transparent px-3 text-[12.5px] text-muted transition-colors hover:text-ink aria-checked:text-ink"
        >
          {text}
        </button>
      ))}
    </div>
  );
}

export function SettingsDialog({
  open,
  onClose,
  me,
  demo,
  collapsed,
  onToggleSidebar,
  onResetDemo,
  onSignOut,
}: SettingsDialogProps) {
  const [prefs, set] = usePreferences();
  const [current, setCurrent] = useState<string>("account");
  const navRef = useRef<HTMLElement>(null);
  const body = useRef<HTMLDivElement>(null);

  // Scroll-spy: the nav follows the section you're reading.
  useEffect(() => {
    if (!open) return;
    const root = body.current?.closest(".overflow-y-auto");
    if (!root || typeof IntersectionObserver === "undefined") return;
    const seen = new Map<string, number>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries)
          seen.set(
            (entry.target as HTMLElement).dataset.section!,
            entry.intersectionRatio,
          );
        const top = sections.find(([id]) => (seen.get(id) ?? 0) > 0.35);
        if (top) setCurrent(top[0]);
      },
      { root, threshold: [0, 0.35, 0.7, 1] },
    );
    root
      .querySelectorAll("[data-section]")
      .forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [open]);

  const nav = (
    <nav
      ref={navRef}
      aria-label="Settings sections"
      className="relative grid gap-0.5 pt-16"
    >
      <SlidingIndicator
        container={navRef}
        selector='[aria-current="true"]'
        className="rounded-xl bg-surface-active"
      />
      {sections.map(([id, label, Icon, tone]) =>
        id === "workspace" && !demo ? null : (
          <button
            key={id}
            type="button"
            aria-current={current === id ? "true" : undefined}
            onClick={() => {
              setCurrent(id);
              // Scroll only the settings pane, never the dialog itself.
              const target = document.getElementById(`settings-${id}`);
              const root = body.current?.closest(".overflow-y-auto");
              if (target && root)
                root.scrollTo({
                  top:
                    target.getBoundingClientRect().top -
                    root.getBoundingClientRect().top +
                    root.scrollTop -
                    8,
                  behavior: "smooth",
                });
            }}
            className="group/nav relative z-1 flex min-h-10 items-center gap-2.5 rounded-xl bg-transparent px-2.5 text-left text-[13.5px] text-muted transition-colors hover:text-ink aria-[current=true]:text-ink"
          >
            <span
              className={`grid size-7 shrink-0 place-items-center rounded-lg transition-transform duration-500 ease-(--ease-out-expo) group-hover/nav:-rotate-8 ${tint[tone].tile}`}
            >
              <Icon size={15} />
            </span>
            {label}
          </button>
        ),
      )}
    </nav>
  );

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Settings"
      icon={<PiGearSixDuotone size={20} />}
      tone="azure"
      description="Your account, how BuildWithMe looks, and how chat feels."
      size="lg"
      aside={nav}
    >
      <div ref={body} className="grid gap-9 pb-2">
        <Section id="account" title="Account">
          <div className="group/acct overflow-hidden rounded-[20px] bg-canvas/70">
            <div className="relative h-20 overflow-hidden">
              <ProjectCover
                seed={me.username || me.name}
                tone={prefs.accent}
                rows={3}
                cols={24}
                className="absolute inset-0 size-full transition-transform duration-1000 ease-(--ease-out-expo) group-hover/acct:scale-105"
              />
            </div>
            <Link
              href="/profile"
              onClick={onClose}
              className="relative -mt-7 flex items-end gap-3.5 px-4 pb-4"
            >
              <span className="rounded-full shadow-[0_0_0_4px_var(--color-canvas)]">
                <Avatar profile={me} size={56} />
              </span>
              <span className="min-w-0 flex-1 pb-0.5">
                <strong className="block truncate text-[15px] font-medium">
                  {me.name}
                </strong>
                <span className="block text-[12.5px] text-muted">
                  View and edit your profile
                </span>
              </span>
              <ChevronRight
                size={16}
                className="mb-1.5 text-faint transition-transform group-hover/acct:translate-x-0.5"
              />
            </Link>
          </div>
          <Row
            title={demo ? "Local preview" : `Signed in as @${me.username}`}
            hint={
              demo
                ? "You're exploring a local preview. Sign in to keep your work."
                : "Signing out keeps your preferences on this device."
            }
          >
            {demo ? (
              <Link
                href="/login"
                onClick={onClose}
                className="inline-flex min-h-9 shrink-0 items-center justify-center rounded-xl bg-primary px-4 text-[13.5px] font-medium text-primary-ink hover:bg-primary-hover"
              >
                Sign in
              </Link>
            ) : (
              <button
                type="button"
                onClick={onSignOut}
                className="inline-flex min-h-9 shrink-0 items-center gap-2 rounded-xl bg-surface-raised px-3.5 text-[13.5px] text-ink hover:bg-danger-bg hover:text-danger-text"
              >
                <LogOut size={16} />
                Sign out
              </button>
            )}
          </Row>
        </Section>

        <Section
          id="appearance"
          title="Appearance"
          hint="Saved on this device."
        >
          <div>
            <p className="m-0 mb-2 text-[12.5px] text-muted">Accent colour</p>
            <div className="grid grid-cols-3 gap-2.5 max-[560px]:grid-cols-2">
              {bubbleTones.map((tone) => (
                <ArtChoice
                  key={tone}
                  name="accent"
                  value={tone}
                  label={toneNames[tone]}
                  checked={prefs.accent === tone}
                  onChange={() => set({ accent: tone })}
                >
                  <AccentArt tone={tone} />
                </ArtChoice>
              ))}
            </div>
          </div>
          <div>
            <p className="m-0 mb-2 text-[12.5px] text-muted">Motion</p>
            <div className="grid grid-cols-2 gap-2.5">
              <ArtChoice
                name="motion"
                value="full"
                label="Lively"
                checked={prefs.motion === "full"}
                onChange={() => set({ motion: "full" })}
              >
                <MotionArt calm={false} />
              </ArtChoice>
              <ArtChoice
                name="motion"
                value="calm"
                label="Calm"
                checked={prefs.motion === "calm"}
                onChange={() => set({ motion: "calm" })}
              >
                <MotionArt calm />
              </ArtChoice>
            </div>
          </div>
          <Row
            as="label"
            title="Compact sidebar"
            hint="Icons only, more room for your work. Toggle anytime with ⌘B."
          >
            <Switch
              label="Compact sidebar"
              checked={collapsed}
              onChange={onToggleSidebar}
            />
          </Row>
          <Row
            as="label"
            title="Film grain"
            hint="A faint paper texture over the app."
          >
            <Switch
              label="Film grain"
              checked={prefs.grain}
              onChange={() => set({ grain: !prefs.grain })}
            />
          </Row>
        </Section>

        <Section id="chat" title="Chat" hint="How your conversations look.">
          <ChatPreview prefs={prefs} />
          <Row title="Your bubble colour">
            <div
              role="radiogroup"
              aria-label="Bubble colour"
              className="flex gap-1.5"
            >
              {bubbleTones.map((tone) => (
                <button
                  key={tone}
                  type="button"
                  role="radio"
                  aria-checked={prefs.bubble === tone}
                  aria-label={toneNames[tone]}
                  onClick={() => set({ bubble: tone })}
                  style={{ background: hueVar(tone) }}
                  className="size-6.5 rounded-full ring-offset-2 ring-offset-canvas transition-[scale] hover:scale-110 aria-checked:ring-2 aria-checked:ring-ink"
                />
              ))}
            </div>
          </Row>
          <div>
            <p className="m-0 mb-2 text-[12.5px] text-muted">Wallpaper</p>
            <div
              className="grid grid-cols-4 gap-2.5 max-[560px]:grid-cols-2"
              style={bubbleStyle(prefs.bubble)}
            >
              {(Object.keys(wallpapers) as Preferences["wallpaper"][]).map(
                (key) => (
                  <ArtChoice
                    key={key}
                    name="wallpaper"
                    value={key}
                    label={wallpapers[key].label}
                    checked={prefs.wallpaper === key}
                    onChange={() => set({ wallpaper: key })}
                  >
                    <span
                      className={`relative block size-full bg-canvas ${wallpapers[key].className}`}
                    >
                      <span className="absolute top-3 left-3 h-3 w-10 rounded-full bg-surface-active" />
                      <span className="absolute right-3 bottom-3 h-3 w-12 rounded-full bg-(--bubble)" />
                    </span>
                  </ArtChoice>
                ),
              )}
            </div>
          </div>
          <Row title="Text size">
            <Segmented
              label="Text size"
              value={prefs.chatText}
              onChange={(chatText) => set({ chatText })}
              options={[
                ["sm", "Small"],
                ["md", "Medium"],
                ["lg", "Large"],
              ]}
            />
          </Row>
          <Row title="Spacing">
            <Segmented
              label="Spacing"
              value={prefs.density}
              onChange={(density) => set({ density })}
              options={[
                ["cozy", "Cozy"],
                ["compact", "Compact"],
              ]}
            />
          </Row>
          <Row
            as="label"
            title="Enter to send"
            hint="Off: Enter adds a new line, ⌘ Enter sends."
          >
            <Switch
              label="Enter to send"
              checked={prefs.enterToSend}
              onChange={() => set({ enterToSend: !prefs.enterToSend })}
            />
          </Row>
        </Section>

        <Section id="privacy" title="Privacy & safety">
          <Link
            href="/safety"
            onClick={onClose}
            className="group/safe flex items-center gap-4 rounded-[20px] bg-canvas/70 p-4 transition-colors hover:bg-surface-raised"
          >
            <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-mint-soft">
              <svg viewBox="0 0 40 40" className="size-9" aria-hidden="true">
                <rect
                  x="15"
                  y="4"
                  width="10"
                  height="10"
                  rx="3"
                  fill="var(--color-mint)"
                  opacity=".45"
                />
                <rect
                  x="4"
                  y="15"
                  width="10"
                  height="10"
                  rx="3"
                  fill="var(--color-mint)"
                  opacity=".45"
                />
                <rect
                  x="26"
                  y="15"
                  width="10"
                  height="10"
                  rx="3"
                  fill="var(--color-mint)"
                  opacity=".45"
                />
                <rect
                  x="15"
                  y="26"
                  width="10"
                  height="10"
                  rx="3"
                  fill="var(--color-mint)"
                  opacity=".45"
                />
                <rect
                  className="origin-center transition-transform duration-500 ease-(--ease-out-expo) [transform-box:fill-box] group-hover/safe:rotate-45"
                  x="15"
                  y="15"
                  width="10"
                  height="10"
                  rx="3"
                  fill="var(--color-mint)"
                />
              </svg>
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[14px] font-medium">
                Safety settings
              </span>
              <span className="mt-0.5 block text-[12.5px] text-muted">
                Blocked and muted builders, and your reports.
              </span>
            </span>
            <ChevronRight
              size={16}
              className="text-faint transition-transform group-hover/safe:translate-x-0.5"
            />
          </Link>
          <Row
            title="Conversations stay between you two"
            hint="Reporting a message shares that message with moderators for review."
          />
        </Section>

        <Section id="shortcuts" title="Keyboard shortcuts">
          <div className="grid gap-1 rounded-2xl bg-canvas/70 p-2">
            {(
              [
                ["Search builders & projects", ["⌘", "K"]],
                ["Create a post", ["C"]],
                ["Toggle the sidebar", ["⌘", "B"]],
                [
                  "Send a message",
                  prefs.enterToSend ? ["Enter"] : ["⌘", "Enter"],
                ],
                ["Close a dialog or menu", ["Esc"]],
              ] as const
            ).map(([label, keys]) => (
              <div
                key={label}
                className="flex min-h-10 items-center justify-between gap-3 rounded-xl px-2.5 text-[13px] text-text"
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
        </Section>

        {demo && (
          <Section id="workspace" title="Workspace">
            <Row
              title="Demo workspace"
              hint="Start the preview over with fresh sample data."
            >
              <button
                type="button"
                onClick={() => {
                  onResetDemo();
                  onClose();
                }}
                className="inline-flex min-h-9 shrink-0 items-center gap-2 rounded-xl bg-surface-raised px-3.5 text-[13.5px] text-ink hover:bg-surface-hover"
              >
                <RotateCcw size={16} />
                Reset demo workspace
              </button>
            </Row>
          </Section>
        )}
      </div>
    </Modal>
  );
}
