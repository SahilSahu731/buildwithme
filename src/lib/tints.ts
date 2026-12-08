/**
 * The colour system: five hues, each meaning one thing everywhere, plus the
 * clay brand. Literal class strings so Tailwind generates every one.
 */
export type Tint = "clay" | "gold" | "mint" | "azure" | "iris" | "rose";

export const tint: Record<
  Tint,
  {
    /** Soft pill or chip: fill, line and text. */
    chip: string;
    /** Icon tile: soft fill with the hue's text tone. */
    tile: string;
    /** The solid hue, for dots and bars. */
    solid: string;
    text: string;
    line: string;
    /** Cursor-light colour for .spotlight cards. */
    spot: string;
  }
> = {
  clay: {
    chip: "border-brand-border bg-brand-soft text-brand-text",
    tile: "gem-brand text-brand-text",
    solid: "bg-brand",
    text: "text-brand-text",
    line: "border-brand-border",
    spot: "#d977571a",
  },
  gold: {
    chip: "border-gold-line bg-gold-soft text-gold-text",
    tile: "gem-gold text-gold-text",
    solid: "bg-gold",
    text: "text-gold-text",
    line: "border-gold-line",
    spot: "#e5a93c17",
  },
  mint: {
    chip: "border-mint-line bg-mint-soft text-mint-text",
    tile: "gem-mint text-mint-text",
    solid: "bg-mint",
    text: "text-mint-text",
    line: "border-mint-line",
    spot: "#5fbf8a17",
  },
  azure: {
    chip: "border-azure-line bg-azure-soft text-azure-text",
    tile: "gem-azure text-azure-text",
    solid: "bg-azure",
    text: "text-azure-text",
    line: "border-azure-line",
    spot: "#5b9cf017",
  },
  iris: {
    chip: "border-iris-line bg-iris-soft text-iris-text",
    tile: "gem-iris text-iris-text",
    solid: "bg-iris",
    text: "text-iris-text",
    line: "border-iris-line",
    spot: "#9b85f217",
  },
  rose: {
    chip: "border-rose-line bg-rose-soft text-rose-text",
    tile: "gem-rose text-rose-text",
    solid: "bg-rose",
    text: "text-rose-text",
    line: "border-rose-line",
    spot: "#ec7b9a17",
  },
};

const categories: Record<string, Tint> = {
  "developer tools": "azure",
  "ai & ml": "iris",
  ai: "iris",
  design: "rose",
  "design tools": "rose",
  productivity: "mint",
  community: "gold",
  social: "gold",
};
/** A project category's hue; anything unknown takes the brand clay. */
export function categoryTint(category: string): Tint {
  return categories[category.trim().toLowerCase()] ?? "clay";
}

export const coverTint: Record<"violet" | "mint" | "peach" | "blue", Tint> = {
  violet: "iris",
  mint: "mint",
  peach: "clay",
  blue: "azure",
};

export const stageTint: Record<string, Tint> = {
  Idea: "rose",
  Building: "gold",
  Beta: "azure",
  Launched: "mint",
};

export const postKindTint = {
  update: "azure",
  launch: "clay",
  looking: "iris",
} as const satisfies Record<string, Tint>;
