import Link from "next/link";
import type { ReactNode } from "react";
import { PiArrowRight as ArrowRight } from "react-icons/pi";

/** The borderless card surface every page shares. */
export const card = "rounded-2xl bg-surface shadow-card";

/** Shared button looks: no borders, background changes on hover only. */
export const button = {
  primary:
    "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-[14.5px] font-medium whitespace-nowrap text-primary-ink transition-colors hover:bg-primary-hover disabled:opacity-50",
  secondary:
    "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-surface px-5 text-[14.5px] font-medium whitespace-nowrap text-text shadow-card transition-colors hover:bg-surface-raised hover:text-ink disabled:opacity-50",
};

/**
 * The page intro used across the app, matching Home: a quiet context line,
 * a two-tone headline, one sentence on what the page is for, and actions.
 */
export function PageHeader({
  id,
  eyebrow,
  title,
  faint,
  description,
  actions,
  aside,
  className = "",
}: {
  id?: string;
  eyebrow?: ReactNode;
  title: ReactNode;
  /** Second half of the headline, in the faint tone. */
  faint?: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  /** Optional card shown beside the intro on wide screens. */
  aside?: ReactNode;
  className?: string;
}) {
  const intro = (
    <div className="min-w-0 animate-[content-reveal_0.8s_var(--ease-out-expo)_both] motion-reduce:animate-none">
      {eyebrow && (
        <p
          className="m-0 mb-4 flex items-center gap-2 font-mono text-[12.5px] text-muted"
          suppressHydrationWarning
        >
          <span aria-hidden="true" className="text-brand-text">
            ›
          </span>
          <span>{eyebrow}</span>
        </p>
      )}
      <h1
        id={id}
        className="m-0 mb-3 max-w-180 text-[48px] leading-[1.04] font-medium tracking-[-0.05em] max-[760px]:text-[34px]"
      >
        {title}
        {faint && (
          <>
            {" "}
            <span className="text-faint">{faint}</span>
          </>
        )}
      </h1>
      {description && (
        <p className="m-0 max-w-150 text-[16.5px] leading-relaxed text-muted max-[760px]:text-[15px]">
          {description}
        </p>
      )}
      {actions && <div className="mt-6 flex flex-wrap gap-2.5">{actions}</div>}
    </div>
  );
  if (!aside)
    return (
      <header className={`mb-10 max-[760px]:mb-8 ${className}`}>{intro}</header>
    );
  return (
    <header
      className={`mb-10 grid grid-cols-[minmax(0,1fr)_320px] items-center gap-10 max-[1000px]:grid-cols-1 max-[1000px]:gap-6 max-[760px]:mb-8 ${className}`}
    >
      {intro}
      <div className="min-w-0 animate-[content-reveal_0.9s_var(--ease-out-expo)_0.1s_both] motion-reduce:animate-none">
        {aside}
      </div>
    </header>
  );
}

/** A section title with a one-line hint and an optional link, as on Home. */
export function SectionHeading({
  id,
  title,
  hint,
  href,
  linkLabel,
  action,
  as: Tag = "h2",
}: {
  id?: string;
  title: ReactNode;
  hint?: ReactNode;
  href?: string;
  linkLabel?: string;
  action?: ReactNode;
  as?: "h2" | "h3";
}) {
  return (
    <div className="mb-4 flex items-end justify-between gap-4">
      <div className="min-w-0">
        <Tag
          id={id}
          className="m-0 text-[21px] font-medium tracking-[-0.025em]"
        >
          {title}
        </Tag>
        {hint && <p className="m-0 mt-1 text-[13.5px] text-muted">{hint}</p>}
      </div>
      {action}
      {href && (
        <Link
          href={href}
          className="group/more inline-flex shrink-0 items-center gap-1 text-[13px] text-muted transition-colors hover:text-ink"
        >
          {linkLabel}
          <ArrowRight
            size={13}
            className="transition-transform group-hover/more:translate-x-0.5"
          />
        </Link>
      )}
    </div>
  );
}
