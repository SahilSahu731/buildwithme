"use client";

import { useEffect, useId, useRef, type CSSProperties } from "react";
import { PiX as X } from "react-icons/pi";
import { tint, type Tint } from "@/lib/tints";

const widths = {
  sm: "max-w-110",
  md: "max-w-135",
  lg: "max-w-190",
} as const;

const toneVar: Record<Tint, string> = {
  clay: "var(--color-brand)",
  gold: "var(--color-gold)",
  mint: "var(--color-mint)",
  azure: "var(--color-azure)",
  iris: "var(--color-iris)",
  rose: "var(--color-rose)",
};

/**
 * Shared dialog: native <dialog> for focus and Escape. A plain lit surface
 * with a quiet header (an icon tile in the dialog's hue, title, one line),
 * an optional full-bleed banner, and recessed fields so inputs read clearly.
 */
export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  wide,
  size = wide ? "lg" : "md",
  aside,
  icon,
  tone = "clay",
  banner,
  hideTitle,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  wide?: boolean;
  size?: keyof typeof widths;
  /** Optional left pane (e.g. section navigation). Hidden on small screens. */
  aside?: React.ReactNode;
  /** Icon shown in a gem tile beside the title. */
  icon?: React.ReactNode;
  /** The dialog's hue: picks the icon tile and the field focus ring. */
  tone?: Tint;
  /** Full-bleed art above the header, such as a project cover. */
  banner?: React.ReactNode;
  /** Keep the title for screen readers only, when the body shows its own. */
  hideTitle?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();
  useEffect(() => {
    const dialog = ref.current;
    if (open && !dialog?.open) dialog?.showModal();
    if (!open && dialog?.open) dialog?.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      style={{ "--tone": toneVar[tone] } as CSSProperties}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target !== e.currentTarget) return;
        const r = e.currentTarget.getBoundingClientRect();
        if (
          e.clientX < r.left ||
          e.clientX > r.right ||
          e.clientY < r.top ||
          e.clientY > r.bottom
        )
          onClose();
      }}
      className={`m-auto w-[calc(100%-32px)] ${widths[size]} max-h-[min(calc(100svh-64px),780px)] overflow-hidden rounded-[28px] bg-surface p-0 text-ink shadow-float backdrop:bg-black/75 backdrop:backdrop-blur-md open:flex open:animate-[rise_320ms_var(--ease-out-expo)_both] open:backdrop:animate-[fade-in_200ms_ease-out] motion-reduce:open:animate-none max-[760px]:max-h-[calc(100svh-32px)]`}
    >
      {aside && (
        <div className="flex w-56 shrink-0 flex-col bg-canvas/70 p-3 max-[760px]:hidden">
          {aside}
        </div>
      )}
      <div className="relative flex min-w-0 flex-1 flex-col">
        <button
          type="button"
          className="absolute top-5 right-5 z-2 grid size-8.5 shrink-0 place-items-center rounded-full bg-surface-raised/80 text-muted backdrop-blur-md transition-[background-color,color,rotate] duration-300 ease-(--ease-out-expo) hover:rotate-90 hover:bg-surface-hover hover:text-ink"
          aria-label="Close dialog"
          onClick={onClose}
        >
          <X size={17} />
        </button>
        {banner && (
          <div className="relative h-32 shrink-0 overflow-hidden max-[760px]:h-24">
            {banner}
            <span className="absolute inset-x-0 bottom-0 h-16 bg-linear-to-t from-surface to-transparent" />
          </div>
        )}
        <header
          className={
            hideTitle
              ? "sr-only"
              : `relative shrink-0 overflow-hidden px-8 pb-6 max-[760px]:px-5 ${banner ? "-mt-6 pt-0" : "pt-7 max-[760px]:pt-5"}`
          }
        >
          <div className="relative flex items-start gap-4 pr-12">
            {icon && (
              <span
                className={`grid size-11 shrink-0 place-items-center rounded-[14px] ${tint[tone].tile}`}
              >
                {icon}
              </span>
            )}
            <div className="min-w-0 pt-0.5">
              <h2
                id={titleId}
                className="m-0 text-[23px] leading-tight font-medium tracking-[-0.035em] max-[760px]:text-[21px]"
              >
                {title}
              </h2>
              {description && (
                <p
                  id={descriptionId}
                  className="mb-0 mt-1.5 max-w-110 text-[13.5px] leading-relaxed text-muted"
                >
                  {description}
                </p>
              )}
            </div>
          </div>
        </header>
        <div
          className={`min-h-0 flex-1 overflow-y-auto px-8 pb-8 ${hideTitle && !banner ? "pt-8" : ""} [scrollbar-width:thin] max-[760px]:px-5 max-[760px]:pb-5 [&_:is(input:not([type=checkbox]):not([type=radio]):not([type=range]),textarea,select):not(.bg-transparent)]:bg-canvas/80 [&_:is(input,textarea,select):focus]:outline-none [&_:is(input:not([type=checkbox]):not([type=radio]),textarea,select):not(.bg-transparent):focus]:ring-2 [&_:is(input:not([type=checkbox]):not([type=radio]),textarea,select):not(.bg-transparent):focus]:ring-[color-mix(in_oklab,var(--tone)_45%,transparent)]`}
        >
          {open && children}
        </div>
      </div>
    </dialog>
  );
}
