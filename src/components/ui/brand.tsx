/**
 * BuildWithMe mark: five blocks in a plus, the "with" in build with me.
 * Four builders gather around the thing they make together, in clay. On
 * hover the blocks ease apart, like a build coming together.
 */
export const markBlocks = [
  { x: 15, y: 2.5, dx: 0, dy: -1 },
  { x: 27.5, y: 15, dx: 1, dy: 0 },
  { x: 15, y: 27.5, dx: 0, dy: 1 },
  { x: 2.5, y: 15, dx: -1, dy: 0 },
] as const;
export const MARK_BLOCK = 10;

export function LogoMark({
  size = 28,
  className = "",
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      aria-hidden="true"
      focusable="false"
      className={`shrink-0 overflow-visible ${className}`}
    >
      {markBlocks.map((b) => (
        <rect
          key={`${b.x}-${b.y}`}
          x={b.x}
          y={b.y}
          width={MARK_BLOCK}
          height={MARK_BLOCK}
          rx="3"
          fill="#F4EFE6"
          style={
            {
              "--dx": `${b.dx * 1.5}px`,
              "--dy": `${b.dy * 1.5}px`,
            } as React.CSSProperties
          }
          className="transition-transform duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover/brand:translate-x-(--dx) group-hover/brand:translate-y-(--dy) motion-reduce:transition-none"
        />
      ))}
      <rect
        x="15"
        y="15"
        width={MARK_BLOCK}
        height={MARK_BLOCK}
        rx="3"
        fill="#D97757"
        className="origin-center transition-transform duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] [transform-box:fill-box] group-hover/brand:rotate-45 motion-reduce:transition-none"
      />
    </svg>
  );
}

/** Kept for existing callers: the mark at a fixed size. */
export function BrandMark({ size = 32 }: { size?: 28 | 32 | 40 }) {
  return <LogoMark size={size} />;
}

/** Wordmark: Google Sans, tightly set, with "with" picked out in clay. */
export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span
      className={`font-sans text-[19px] leading-none font-[650] tracking-[-0.045em] text-ink ${className}`}
    >
      build<span className="text-brand-text">with</span>me
    </span>
  );
}

/** Mark + wordmark lockup. */
export function Logo({ size = 26 }: { size?: number }) {
  return (
    <span className="inline-flex items-center gap-2">
      <LogoMark size={size} />
      <Wordmark />
    </span>
  );
}

/**
 * The mark, spinning: the four builders spread out, the plus turns a quarter
 * and they gather back in around the clay block, which counter-turns. A
 * quarter turn of a plus looks identical, so the loop never visibly restarts.
 * With reduced motion it only breathes.
 */
export function LogoSpinner({
  size = 40,
  className = "",
  label,
}: {
  size?: number;
  className?: string;
  /** Announced to screen readers; omit when nearby text already says it. */
  label?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
      className={`logo-spinner shrink-0 overflow-visible ${className}`}
    >
      <g className="logo-spinner-turn">
        {markBlocks.map((b) => (
          <rect
            key={`${b.x}-${b.y}`}
            x={b.x}
            y={b.y}
            width={MARK_BLOCK}
            height={MARK_BLOCK}
            rx="3"
            fill="#F4EFE6"
            style={
              {
                "--dx": `${b.dx * 3.5}px`,
                "--dy": `${b.dy * 3.5}px`,
              } as React.CSSProperties
            }
            className="logo-spinner-block"
          />
        ))}
      </g>
      <rect
        x="15"
        y="15"
        width={MARK_BLOCK}
        height={MARK_BLOCK}
        rx="3"
        className="logo-spinner-core fill-brand"
      />
    </svg>
  );
}
