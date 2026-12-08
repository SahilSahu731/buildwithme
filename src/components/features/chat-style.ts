import type { CSSProperties } from "react";
import type { Preferences } from "@/lib/preferences";
import type { Tint } from "@/lib/tints";

/** Your bubble colour, and the text that reads on it. */
export function bubbleStyle(tone: Tint): CSSProperties {
  const solid = tone === "clay" ? "#c96442" : `var(--color-${tone})`;
  return {
    "--bubble": solid,
    "--bubble-ink": tone === "gold" || tone === "mint" ? "#141413" : "#ffffff",
  } as CSSProperties;
}

/** The thread's backdrop. Every wallpaper stays quiet behind the text. */
export const wallpapers: Record<
  Preferences["wallpaper"],
  { label: string; className: string }
> = {
  plain: { label: "Plain", className: "" },
  dots: {
    label: "Dots",
    className:
      "bg-[radial-gradient(color-mix(in_oklab,var(--color-ink)_9%,transparent)_1px,transparent_1.2px)] bg-size-[22px_22px]",
  },
  blocks: {
    label: "Blocks",
    className: "bg-[url('/patterns/blocks.svg')] bg-size-[132px_132px]",
  },
  glow: {
    label: "Glow",
    className:
      "bg-[radial-gradient(90%_55%_at_50%_0%,color-mix(in_oklab,var(--bubble)_13%,transparent),transparent_75%)]",
  },
};

export const chatText: Record<Preferences["chatText"], string> = {
  sm: "text-[13.5px] leading-[1.55]",
  md: "text-[14.5px] leading-[1.6]",
  lg: "text-[16px] leading-[1.65]",
};

export const bubbleTones: Tint[] = [
  "clay",
  "azure",
  "iris",
  "mint",
  "rose",
  "gold",
];
