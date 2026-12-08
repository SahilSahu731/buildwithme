import type { IconType } from "react-icons";
import {
  PiChartLineUpDuotone,
  PiCoinsDuotone,
  PiHandshakeDuotone,
  PiHourglassMediumDuotone,
  PiListChecksDuotone,
  PiMegaphoneDuotone,
  PiNotepadDuotone,
  PiPiggyBankDuotone,
  PiScalesDuotone,
} from "react-icons/pi";
import type { Tint } from "@/lib/tints";

export type ToolCategory = "money" | "raise" | "launch";

export type ToolInfo = {
  slug: string;
  name: string;
  /** One line on the job it does, in the founder's words. */
  job: string;
  blurb: string;
  category: ToolCategory;
  hue: Tint;
  Icon: IconType;
  /** Words people might search for. */
  keywords: string;
};

export const toolCategories: Record<
  ToolCategory,
  { name: string; hint: string }
> = {
  money: {
    name: "Money",
    hint: "Runway, revenue and whether the business works.",
  },
  raise: {
    name: "Team & fundraising",
    hint: "Split equity fairly, know what a SAFE costs you.",
  },
  launch: {
    name: "Launch & updates",
    hint: "Words for launch day and every Friday after.",
  },
};

export const tools: ToolInfo[] = [
  {
    slug: "runway",
    name: "Runway calculator",
    job: "How long until the money runs out?",
    blurb:
      "Cash, burn and growing revenue: see your zero-cash date, or the month you become default alive.",
    category: "money",
    hue: "rose",
    Icon: PiHourglassMediumDuotone,
    keywords: "burn cash default alive dead months bank",
  },
  {
    slug: "mrr-goal",
    name: "MRR goal planner",
    job: "When do I hit $10k MRR?",
    blurb:
      "Pick a target and see when you get there at your growth rate, or the growth a deadline needs.",
    category: "money",
    hue: "mint",
    Icon: PiChartLineUpDuotone,
    keywords: "revenue growth target arr subscription",
  },
  {
    slug: "ramen",
    name: "Ramen profitability",
    job: "How many customers until I can pay myself?",
    blurb:
      "Price, costs and what you need to live on: the customer count for break-even and for ramen profitable.",
    category: "money",
    hue: "gold",
    Icon: PiScalesDuotone,
    keywords: "break even pricing customers salary profit",
  },
  {
    slug: "unit-economics",
    name: "Unit economics",
    job: "Is each customer worth what they cost?",
    blurb:
      "LTV, LTV:CAC and payback months from your price, margin, churn and acquisition cost.",
    category: "money",
    hue: "azure",
    Icon: PiCoinsDuotone,
    keywords: "ltv cac churn payback margin",
  },
  {
    slug: "equity-split",
    name: "Cofounder equity split",
    job: "How should we split the company?",
    blurb:
      "Score each founder on what matters, weighted, and get a split you can both defend.",
    category: "raise",
    hue: "iris",
    Icon: PiHandshakeDuotone,
    keywords: "cofounder shares vesting split partner",
  },
  {
    slug: "safe",
    name: "SAFE dilution",
    job: "How much of my company does this SAFE cost?",
    blurb:
      "Post-money SAFEs, stacked: see what investors get and what you keep before the priced round.",
    category: "raise",
    hue: "clay",
    Icon: PiPiggyBankDuotone,
    keywords: "fundraising investors valuation cap dilution ownership",
  },
  {
    slug: "launch-post",
    name: "Launch post writer",
    job: "What do I post on launch day?",
    blurb:
      "Your product in, launch copy out: an X post, a LinkedIn post, a Show HN title and a tagline, sized for each.",
    category: "launch",
    hue: "rose",
    Icon: PiMegaphoneDuotone,
    keywords: "product hunt show hn twitter linkedin copy announce",
  },
  {
    slug: "weekly-update",
    name: "Weekly update writer",
    job: "What did I actually ship this week?",
    blurb:
      "Turns your Ship week goals into a build-in-public thread or an update email, ready to send.",
    category: "launch",
    hue: "mint",
    Icon: PiNotepadDuotone,
    keywords: "investor update build in public thread email changelog",
  },
  {
    slug: "launch-checklist",
    name: "Launch checklist",
    job: "Am I ready to launch?",
    blurb:
      "Twenty things founders forget, before, on and after launch day. Your progress is saved on this device.",
    category: "launch",
    hue: "gold",
    Icon: PiListChecksDuotone,
    keywords: "launch ready checklist product hunt preparation",
  },
];

export const toolBySlug = (slug: string) => tools.find((t) => t.slug === slug);
