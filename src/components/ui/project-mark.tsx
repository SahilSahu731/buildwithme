import type { Project } from "@/lib/types";

import { coverTint, tint } from "@/lib/tints";

// Each cover takes one of the system hues: a soft tinted tile, coloured initial.
const covers: Record<Project["cover"], string> = {
  violet: tint[coverTint.violet].tile,
  mint: tint[coverTint.mint].tile,
  peach: tint[coverTint.peach].tile,
  blue: tint[coverTint.blue].tile,
};
const sizes = {
  24: "size-6 rounded-md text-[13px]",
  36: "size-9 rounded-lg text-[19px]",
  44: "size-11 rounded-[10px] text-[23px]",
  52: "size-13 rounded-xl text-[27px]",
  64: "size-14 rounded-xl text-[30px]",
} as const;

/** Project tile: a tinted square with a bold initial. */
export function ProjectMark({
  project,
  size = 44,
}: {
  project: Pick<Project, "name" | "cover">;
  size?: keyof typeof sizes;
}) {
  return (
    <span
      aria-hidden="true"
      data-ui="project-mark"
      className={`grid shrink-0 place-items-center font-display font-semibold leading-none ${covers[project.cover] ?? covers.violet} ${sizes[size]}`}
    >
      {project.name[0]}
    </span>
  );
}
