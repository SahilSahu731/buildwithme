"use client";

import type { ComponentType } from "react";
import {
  MrrGoalTool,
  RamenTool,
  RunwayTool,
  UnitEconomicsTool,
} from "./money-tools";
import { EquitySplitTool, SafeTool } from "./raise-tools";
import {
  LaunchChecklistTool,
  LaunchPostTool,
  WeeklyUpdateTool,
} from "./launch-tools";

const pages: Record<string, ComponentType> = {
  runway: RunwayTool,
  "mrr-goal": MrrGoalTool,
  ramen: RamenTool,
  "unit-economics": UnitEconomicsTool,
  "equity-split": EquitySplitTool,
  safe: SafeTool,
  "launch-post": LaunchPostTool,
  "weekly-update": WeeklyUpdateTool,
  "launch-checklist": LaunchChecklistTool,
};

export function ToolPage({ slug }: { slug: string }) {
  const Page = pages[slug];
  return Page ? <Page /> : null;
}
