"use client";
import { Select } from "@/components/ui/select";
import Link from "next/link";
import { recordLink } from "@/lib/public-links";
import { useEffect, useRef, useState } from "react";
import {
  PiCaretRight as ChevronRight,
  PiCaretUp as ChevronUp,
  PiPlus as Plus,
  PiMagnifyingGlass as Search,
  PiPencilSimple as Pencil,
  PiTrash as Trash2,
  PiTrophyDuotone as Trophy,
  PiX as X,
} from "react-icons/pi";
import { useWorkspace } from "@/components/providers/workspace-provider";
import { Avatar } from "@/components/ui/avatar";
import { categoryTint, coverTint, stageTint, tint } from "@/lib/tints";
import { EmptyArt, ProjectCover } from "@/components/ui/art";
import { ProjectMark } from "@/components/ui/project-mark";
import { Modal } from "@/components/ui/modal";
import { safeUrl } from "@/lib/utils";
import { projectSchema } from "@/lib/validation";
import type { Project } from "@/lib/types";
import { PageHeader, SectionHeading, button } from "@/components/ui/page";
import { SlidingIndicator } from "@/components/ui/sliding-indicator";
import { PiRocketLaunchDuotone as Rocket } from "react-icons/pi";

const categories = [
  "All projects",
  "Developer tools",
  "AI & ML",
  "Design",
  "Productivity",
  "Community",
  "Other",
];
const stages = ["Idea", "Building", "Beta", "Launched"] as const;

export function Explore({
  initialProject,
  managed,
}: {
  initialProject?: string;
  managed?: Project | null;
}) {
  const {
    data,
    demo,
    me,
    createProject,
    updateProject,
    deleteProject,
    upvoteProject,
  } = useWorkspace();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All projects");
  const [sort, setSort] = useState("popular");
  const [stage, setStage] = useState("All stages");
  const tabs = useRef<HTMLDivElement>(null);
  const sorts = useRef<HTMLDivElement>(null);
  const [selectedId, setSelectedId] = useState<string>();
  const [launching, setLaunching] = useState(false);
  const [editingProject, setEditingProject] = useState<Project>();
  const [confirmDelete, setConfirmDelete] = useState(false);
  function openLaunch() {
    setEditingProject(undefined);
    setCover("violet");
    setError("");
    setLaunching(true);
  }
  useEffect(() => {
    if (initialProject) setSelectedId(initialProject);
  }, [initialProject]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [cover, setCover] = useState<Project["cover"]>("violet");
  const ranked = [...data.projects].sort((a, b) => b.upvotes - a.upvotes);
  const filtering =
    !!query || category !== "All projects" || stage !== "All stages";
  const podium = !filtering && ranked.length >= 4 ? ranked.slice(0, 3) : [];
  const projects = data.projects
    .filter(
      (p) =>
        (category === "All projects" || p.category === category) &&
        (stage === "All stages" || p.stage === stage) &&
        !podium.includes(p) &&
        `${p.name} ${p.tagline} ${p.tags.join(" ")}`
          .toLowerCase()
          .includes(query.toLowerCase()),
    )
    .sort((a, b) =>
      sort === "popular"
        ? b.upvotes - a.upvotes
        : sort === "az"
          ? a.name.localeCompare(b.name)
          : data.projects.indexOf(a) - data.projects.indexOf(b),
    );
  const selected =
    data.projects.find((p) => p.id === selectedId) ??
    (managed?.id === selectedId ? managed : undefined);
  const maker = data.profiles.find((p) => p.id === selected?.ownerId);
  const owner = (p: Project) => data.profiles.find((o) => o.id === p.ownerId);
  const counts = stages.map(
    (name) =>
      [name, data.projects.filter((p) => p.stage === name).length] as const,
  );
  function upvote(project: Project, variant: "tile" | "glass" | "large") {
    const look =
      variant === "large"
        ? "min-h-11 flex-row gap-2 rounded-xl bg-primary px-5 text-[14.5px] text-primary-ink hover:bg-primary-hover"
        : variant === "glass"
          ? "min-h-9 flex-row gap-1.5 rounded-full bg-black/45 px-3 text-[13px] text-ink backdrop-blur-md hover:bg-black/60"
          : "size-13 flex-col gap-0 rounded-2xl bg-surface-raised text-[13.5px] text-text hover:bg-surface-active hover:text-ink";
    return (
      <button
        data-ui={`project-upvote ${project.upvoted ? "active" : ""}`}
        className={`group/up inline-flex shrink-0 items-center justify-center font-medium tabular-nums transition-colors aria-pressed:bg-brand aria-pressed:text-brand-ink ${look}`}
        aria-label={`Upvote ${project.name}`}
        aria-pressed={project.upvoted}
        onClick={() => void upvoteProject(project.id)}
      >
        <ChevronUp
          size={variant === "tile" ? 15 : 16}
          className="transition-transform duration-300 ease-(--ease-out-expo) group-hover/up:-translate-y-0.5"
        />
        {variant === "large" && (project.upvoted ? "Upvoted · " : "Upvote · ")}
        {project.upvotes}
      </button>
    );
  }
  function stageLabel(project: Project) {
    const stage = tint[stageTint[project.stage] ?? "clay"];
    return (
      <span className={`inline-flex items-center gap-1.5 ${stage.text}`}>
        <span className={`size-1.5 rounded-full ${stage.solid}`} />
        {project.stage}
      </span>
    );
  }
  async function launch(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const parsed = projectSchema.safeParse({
      name: form.get("name"),
      tagline: form.get("tagline"),
      description: form.get("description"),
      url: form.get("url"),
      category: form.get("category"),
      stage: form.get("stage"),
      cover,
      tags: [
        ...new Set(
          String(form.get("tags"))
            .split(",")
            .map((t) => t.trim())
            .filter(Boolean),
        ),
      ].slice(0, 5),
    });
    if (!parsed.success) {
      setError(
        parsed.error.issues[0]?.message || "Check your product details.",
      );
      return;
    }
    setError("");
    setSaving(true);
    const ok = editingProject
      ? await updateProject(editingProject.id, parsed.data)
      : await createProject(parsed.data);
    setSaving(false);
    if (ok) {
      setLaunching(false);
      setSort("newest");
      setCategory("All projects");
      setStage("All stages");
      setQuery("");
    }
  }
  return (
    <div className="mx-auto my-0 max-w-280">
      <PageHeader
        eyebrow="Projects"
        title="Built in the open."
        faint="Shipped for real."
        description="Every project here has a build log behind it. Upvote what you'd actually use, follow one from idea to launch, or put yours on the board."
        actions={
          <button className={button.primary} onClick={openLaunch}>
            <Plus size={16} />
            New project
          </button>
        }
        aside={
          <div className="rounded-[22px] bg-surface p-5 shadow-card">
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-[13px] text-muted">
                From idea to launch
              </span>
              <span className="text-[12.5px] text-faint tabular-nums">
                {data.projects.length} projects
              </span>
            </div>
            <div className="mt-4 flex h-2.5 gap-1" aria-hidden="true">
              {counts.map(([name, count], i) =>
                count ? (
                  <span
                    key={name}
                    style={{
                      flexGrow: count,
                      animationDelay: `${0.3 + i * 0.08}s`,
                    }}
                    className={`origin-left animate-[grow_0.9s_var(--ease-out-expo)_both] rounded-full transition-opacity duration-300 ${tint[stageTint[name]].solid} ${stage !== "All stages" && stage !== name ? "opacity-25" : ""}`}
                  />
                ) : null,
              )}
            </div>
            <div
              className="mt-4 grid grid-cols-2 gap-1"
              aria-label="Filter by stage"
            >
              {counts.map(([name, count]) => (
                <button
                  key={name}
                  type="button"
                  aria-pressed={stage === name}
                  onClick={() =>
                    setStage((current) =>
                      current === name ? "All stages" : name,
                    )
                  }
                  className="flex min-h-9 items-center gap-2 rounded-xl bg-transparent px-2.5 text-left text-[13px] text-muted transition-colors hover:bg-surface-raised hover:text-ink aria-pressed:bg-surface-raised aria-pressed:text-ink"
                >
                  <span
                    className={`size-2 rounded-full ${tint[stageTint[name]].solid}`}
                  />
                  <span className="flex-1">{name}</span>
                  <span className="tabular-nums text-faint">{count}</span>
                </button>
              ))}
            </div>
          </div>
        }
      />

      {podium.length > 0 && (
        <section aria-labelledby="top-projects" className="mb-12">
          <SectionHeading
            id="top-projects"
            title="Top of the board"
            hint="The three projects builders upvoted most."
          />
          <div className="grid grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] gap-4 max-[900px]:grid-cols-1">
            {(() => {
              const top = podium[0];
              const href = recordLink("projects", top.id, demo);
              return (
                <article className="group/top relative flex min-h-90 flex-col overflow-hidden rounded-[24px] bg-surface shadow-card animate-[content-reveal_0.8s_var(--ease-out-expo)_both] motion-reduce:animate-none">
                  <Link
                    href={href}
                    tabIndex={-1}
                    aria-hidden="true"
                    className="absolute inset-0"
                  >
                    <ProjectCover
                      seed={top.name}
                      tone={coverTint[top.cover] ?? "clay"}
                      rows={10}
                      cols={22}
                      className="absolute inset-0 size-full transition-transform duration-1000 ease-(--ease-out-expo) group-hover/top:scale-[1.04] motion-reduce:transition-none"
                    />
                    <span className="absolute inset-0 bg-linear-to-t from-surface via-surface/70 to-transparent" />
                  </Link>
                  <div className="relative flex items-start justify-between gap-3 p-5">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-black/45 px-3 py-1.5 text-[12.5px] font-medium text-gold-text backdrop-blur-md">
                      <Trophy size={14} />
                      Most upvoted
                    </span>
                    {upvote(top, "glass")}
                  </div>
                  <div className="pointer-events-none relative mt-auto p-7 max-[600px]:p-5">
                    <ProjectMark project={top} size={64} />
                    <Link
                      href={href}
                      className="pointer-events-auto mt-4 block w-fit text-[34px] leading-[1.05] font-medium tracking-[-0.045em] hover:underline max-[600px]:text-[27px]"
                    >
                      {top.name}
                    </Link>
                    <p className="mt-2 mb-5 max-w-115 text-[15.5px] leading-relaxed text-text">
                      {top.tagline}
                    </p>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px] text-muted">
                      <span className="inline-flex items-center gap-2">
                        <Avatar profile={owner(top)} size={27} />
                        {owner(top)?.name || "A builder"}
                      </span>
                      {stageLabel(top)}
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[12px] ${tint[categoryTint(top.category)].chip}`}
                      >
                        {top.category}
                      </span>
                    </div>
                  </div>
                </article>
              );
            })()}
            <ol className="stagger m-0 grid list-none grid-rows-2 gap-4 p-0">
              {podium.slice(1).map((p, i) => {
                const href = recordLink("projects", p.id, demo);
                return (
                  <li key={p.id} className="min-w-0">
                    <article className="group/runner relative flex h-full overflow-hidden rounded-[24px] bg-surface shadow-card transition-colors hover:bg-surface-raised">
                      <Link
                        href={href}
                        tabIndex={-1}
                        aria-hidden="true"
                        className="relative block w-30 shrink-0 overflow-hidden max-[480px]:w-20"
                      >
                        <ProjectCover
                          seed={p.name}
                          tone={coverTint[p.cover] ?? "clay"}
                          rows={6}
                          cols={4}
                          className="absolute inset-0 size-full transition-transform duration-700 ease-(--ease-out-expo) group-hover/runner:scale-[1.08]"
                        />
                        <span className="absolute inset-0 grid place-items-center bg-black/40 text-[44px] font-medium tracking-[-0.06em] text-ink tabular-nums transition-colors duration-500 group-hover/runner:bg-black/20">
                          0{i + 2}
                        </span>
                      </Link>
                      <div className="flex min-w-0 flex-1 flex-col p-5">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <Link
                              href={href}
                              className="block truncate text-[18px] font-medium tracking-[-0.025em] hover:underline"
                            >
                              {p.name}
                            </Link>
                            <p className="mt-1 mb-0 line-clamp-2 text-[13.5px] leading-relaxed text-muted">
                              {p.tagline}
                            </p>
                          </div>
                          {upvote(p, "tile")}
                        </div>
                        <div className="mt-auto flex items-center gap-3 pt-4 text-[12.5px] text-muted">
                          <span className="inline-flex min-w-0 items-center gap-1.5">
                            <Avatar profile={owner(p)} size={23} />
                            <span className="truncate">
                              {owner(p)?.name || "A builder"}
                            </span>
                          </span>
                          {stageLabel(p)}
                        </div>
                      </div>
                    </article>
                  </li>
                );
              })}
            </ol>
          </div>
        </section>
      )}

      <div className="mb-4 flex items-end justify-between gap-4 max-[760px]:flex-wrap">
        <div className="min-w-0">
          <h2 className="m-0 text-[21px] font-medium tracking-[-0.025em]">
            {podium.length ? "Everything else" : "All projects"}
          </h2>
          <p className="m-0 mt-1 text-[13.5px] text-muted">
            {projects.length} {projects.length === 1 ? "project" : "projects"}
            {filtering ? " match" : ""}
          </p>
        </div>
        <div className="flex items-center gap-2.5 max-[760px]:w-full">
          <label className="group/search flex min-h-10 w-56 items-center gap-2.5 rounded-full bg-surface px-3.5 text-muted shadow-card transition-[width,background-color] duration-500 ease-(--ease-out-expo) focus-within:w-72 focus-within:bg-surface-raised max-[760px]:flex-1 max-[760px]:focus-within:w-auto">
            <Search size={16} className="shrink-0" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search projects…"
              aria-label="Search products"
              className="w-full min-w-0 border-0 bg-transparent py-2 text-[14px] text-ink outline-none! placeholder:text-faint"
            />
          </label>
          <div
            ref={sorts}
            className="relative flex shrink-0 rounded-full bg-surface p-1 shadow-card"
            aria-label="Sort projects"
          >
            <SlidingIndicator
              container={sorts}
              selector='[aria-pressed="true"]'
              className="rounded-full bg-surface-active"
            />
            {(
              [
                ["popular", "Top"],
                ["newest", "New"],
                ["az", "A–Z"],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={sort === value}
                onClick={() => setSort(value)}
                className="relative z-1 min-h-8 rounded-full bg-transparent px-3.5 text-[13px] text-muted transition-colors hover:text-ink aria-pressed:text-ink"
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>
      <div
        ref={tabs}
        className="relative mb-5 flex min-w-0 gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        aria-label="Project categories"
      >
        <SlidingIndicator
          container={tabs}
          selector='[aria-pressed="true"]'
          className="rounded-full bg-primary"
        />
        {categories.map((c) => (
          <button
            key={c}
            data-ui={`filter-pill ${category === c ? "active" : ""}`}
            className="relative z-1 min-h-9 shrink-0 whitespace-nowrap rounded-full bg-transparent px-3.5 text-[13.5px] text-muted transition-colors duration-300 hover:text-ink aria-pressed:font-medium aria-pressed:text-primary-ink"
            aria-pressed={category === c}
            onClick={() => setCategory(c)}
          >
            {c}
          </button>
        ))}
      </div>
      {stage !== "All stages" && (
        <p className="-mt-2 mb-4 flex items-center gap-2 text-[13px] text-muted">
          Stage
          <button
            type="button"
            aria-label={`Clear stage filter: ${stage}`}
            onClick={() => setStage("All stages")}
            className="inline-flex items-center gap-1.5 rounded-full bg-surface-raised px-2.5 py-0.5 text-[12px] text-text hover:bg-surface-hover"
          >
            {stage}
            <X size={11} />
          </button>
        </p>
      )}
      <ol
        key={`${category}-${stage}-${sort}`}
        className="stagger m-0 grid list-none grid-cols-3 gap-4 p-0 empty:hidden max-[1100px]:grid-cols-2 max-[620px]:grid-cols-1"
      >
        {projects.map((p) => {
          const href = recordLink("projects", p.id, demo);
          const rank = ranked.indexOf(p) + 1;
          return (
            <li key={p.id} className="min-w-0">
              <article className="group/card flex h-full flex-col overflow-hidden rounded-[22px] bg-surface shadow-card transition-colors duration-300 hover:bg-surface-raised">
                <div className="relative h-36 overflow-hidden">
                  <Link
                    href={href}
                    tabIndex={-1}
                    aria-hidden="true"
                    className="absolute inset-0"
                  >
                    <ProjectCover
                      seed={p.name}
                      tone={coverTint[p.cover] ?? "clay"}
                      className="absolute inset-0 size-full transition-transform duration-700 ease-(--ease-out-expo) group-hover/card:scale-[1.06] motion-reduce:transition-none"
                    />
                  </Link>
                  <span className="pointer-events-none absolute top-3 left-3 flex items-center gap-1.5">
                    {sort === "popular" && (
                      <span className="rounded-full bg-black/45 px-2 py-0.5 text-[11.5px] font-medium tabular-nums text-ink backdrop-blur-md">
                        #{rank}
                      </span>
                    )}
                    <span className="rounded-full bg-black/45 px-2.5 py-0.5 text-[11.5px] text-text backdrop-blur-md">
                      {p.category}
                    </span>
                  </span>
                  <span className="absolute top-3 right-3">
                    {upvote(p, "glass")}
                  </span>
                </div>
                <div className="flex flex-1 flex-col px-5 pb-5">
                  <button
                    className="relative z-1 -mt-7 mb-3 w-fit rounded-xl bg-transparent p-0 shadow-[0_0_0_4px_var(--color-surface)] transition-[box-shadow,rotate] duration-500 ease-(--ease-out-expo) group-hover/card:-rotate-6 group-hover/card:shadow-[0_0_0_4px_var(--color-surface-raised)]"
                    onClick={() => setSelectedId(p.id)}
                    aria-label={`View ${p.name}`}
                  >
                    <ProjectMark project={p} size={52} />
                  </button>
                  <Link
                    href={href}
                    className="block w-fit max-w-full truncate text-[17px] font-medium tracking-[-0.02em] hover:underline"
                  >
                    <h3 className="m-0 inline text-[inherit] font-[inherit]">
                      {p.name}
                    </h3>
                  </Link>
                  <p className="mt-1 mb-5 line-clamp-2 text-[13.5px] leading-relaxed text-muted">
                    {p.tagline}
                  </p>
                  <div className="mt-auto flex items-center gap-3 text-[12.5px] text-muted">
                    <span className="inline-flex min-w-0 items-center gap-1.5">
                      <Avatar profile={owner(p)} size={23} />
                      <span className="truncate">
                        {owner(p)?.name.split(" ")[0] || "A builder"}
                      </span>
                    </span>
                    {stageLabel(p)}
                    <Link
                      href={href}
                      tabIndex={-1}
                      aria-hidden="true"
                      className="ml-auto inline-flex translate-x-1 items-center gap-0.5 text-text opacity-0 transition-[opacity,translate] duration-300 ease-(--ease-out-expo) group-hover/card:translate-x-0 group-hover/card:opacity-100"
                    >
                      Open
                      <ChevronRight size={12} />
                    </Link>
                  </div>
                </div>
              </article>
            </li>
          );
        })}
      </ol>
      {!projects.length && (
        <div className="flex flex-col items-center rounded-[22px] bg-surface px-7 py-12 text-center shadow-card">
          <EmptyArt tone="iris" className="h-28 w-auto" />
          <h3 className="mt-4 mb-2 text-[21px] font-medium text-ink">
            {filtering ? "No projects match." : "No more projects yet."}
          </h3>
          <p className="mt-0 mb-5.5 max-w-90 text-[15px] leading-[1.7] text-muted">
            {filtering
              ? "Try another idea, skill, stage or category."
              : "Be the next one on the board."}
          </p>
          {filtering ? (
            <button
              className={button.secondary}
              onClick={() => {
                setQuery("");
                setCategory("All projects");
                setStage("All stages");
              }}
            >
              Clear filters
            </button>
          ) : (
            <button className={button.primary} onClick={openLaunch}>
              <Plus size={16} />
              New project
            </button>
          )}
        </div>
      )}
      <Modal
        open={!!selected}
        onClose={() => setSelectedId(undefined)}
        title={selected?.name || "Product"}
        wide
        hideTitle
        banner={
          selected && (
            <ProjectCover
              seed={selected.name}
              tone={coverTint[selected.cover] ?? "clay"}
              rows={4}
              cols={24}
              className="absolute inset-0 size-full"
            />
          )
        }
      >
        {selected && (
          <div>
            <div className="flex items-end justify-between gap-5 max-[760px]:flex-col max-[760px]:items-start">
              <div className="flex min-w-0 items-center gap-4">
                <span className="rounded-2xl shadow-[0_0_0_5px_var(--color-surface)]">
                  <ProjectMark project={selected} size={64} />
                </span>
                <div className="min-w-0">
                  <h2 className="m-0 truncate text-[28px] leading-tight font-medium tracking-[-0.04em]">
                    {selected.name}
                  </h2>
                  <p className="m-0 mt-1 text-[15px] text-muted">
                    {selected.tagline}
                  </p>
                </div>
              </div>
              {upvote(selected, "large")}
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-2 text-[12.5px]">
              <span
                className={`rounded-full px-2.5 py-0.5 ${tint[categoryTint(selected.category)].chip}`}
              >
                {selected.category}
              </span>
              <span className="rounded-full bg-surface-raised px-2.5 py-0.5">
                {stageLabel(selected)}
              </span>
              {selected.tags.map((t) => (
                <span
                  key={t}
                  className="rounded-full bg-surface-raised px-2.5 py-0.5 text-muted"
                >
                  {t}
                </span>
              ))}
            </div>
            {selected.description && (
              <p className="mx-0 my-6 whitespace-pre-line text-[15.5px] leading-[1.8] text-text">
                {selected.description}
              </p>
            )}
            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-canvas/70 p-3 pl-4">
              <span className="flex items-center gap-3">
                <Avatar profile={maker} size={38} />
                <span>
                  <strong className="block text-[14px] font-medium">
                    {maker?.name || "A builder"}
                  </strong>
                  <small className="block text-[12px] text-muted">Maker</small>
                </span>
              </span>
              <span className="flex flex-wrap gap-2">
                {safeUrl(selected.url) && (
                  <a
                    href={safeUrl(selected.url)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={button.secondary}
                  >
                    Visit product
                  </a>
                )}
                <Link
                  className={button.primary}
                  href={recordLink("projects", selected.id, demo)}
                >
                  Open project
                  <ChevronRight size={14} />
                </Link>
              </span>
            </div>
            {selected.ownerId === me.id && (
              <div className="mt-4 flex gap-2 max-[760px]:flex-wrap">
                <button
                  className="inline-flex min-h-9.5 items-center gap-2 rounded-xl bg-transparent px-3.5 text-[13.5px] text-muted hover:bg-surface-raised hover:text-ink"
                  onClick={() => {
                    setEditingProject(selected);
                    setCover(selected.cover);
                    setError("");
                    setSelectedId(undefined);
                    setLaunching(true);
                  }}
                >
                  <Pencil size={14} />
                  Edit product
                </button>
                <button
                  className="inline-flex min-h-9.5 items-center gap-2 rounded-xl bg-transparent px-3.5 text-[13.5px] text-muted hover:bg-danger-bg hover:text-danger-text"
                  onClick={() => setConfirmDelete(true)}
                >
                  <Trash2 size={14} />
                  Delete product
                </button>
              </div>
            )}
          </div>
        )}
      </Modal>
      <Modal
        open={launching}
        onClose={() => !saving && setLaunching(false)}
        title={editingProject ? "Edit project" : "Share a project"}
        icon={<Rocket size={20} />}
        tone="iris"
        description="Show the community what you're building."
        wide
      >
        <form
          className="grid gap-5"
          onSubmit={launch}
          key={editingProject?.id || "new"}
        >
          <div className="grid grid-cols-[1fr_1fr] gap-4.5 max-[760px]:grid-cols-[1fr] max-[760px]:gap-5">
            <label className="grid gap-2 text-[14px] font-medium [&_>_span]:text-[13px] [&_>_span]:text-muted [&_>_span]:font-normal">
              Product name
              <input
                data-ui="input"
                className="w-full min-w-0 py-3 px-4 min-h-11.5 bg-surface-raised rounded-xl text-[16px] text-ink placeholder:text-faint transition-colors focus:bg-surface-hover [textarea]:resize-y [textarea]:leading-[1.7]"
                name="name"
                defaultValue={editingProject?.name}
                required
                maxLength={80}
                placeholder="Project name"
              />
            </label>
            <label className="grid gap-2 text-[14px] font-medium [&_>_span]:text-[13px] [&_>_span]:text-muted [&_>_span]:font-normal">
              Website (optional)
              <input
                data-ui="input"
                className="w-full min-w-0 py-3 px-4 min-h-11.5 bg-surface-raised rounded-xl text-[16px] text-ink placeholder:text-faint transition-colors focus:bg-surface-hover [textarea]:resize-y [textarea]:leading-[1.7]"
                name="url"
                defaultValue={editingProject?.url}
                type="url"
                maxLength={2048}
                placeholder="https://your-product.com"
              />
            </label>
          </div>
          <label className="grid gap-2 text-[14px] font-medium [&_>_span]:text-[13px] [&_>_span]:text-muted [&_>_span]:font-normal">
            One-line pitch
            <input
              data-ui="input"
              className="w-full min-w-0 py-3 px-4 min-h-11.5 bg-surface-raised rounded-xl text-[16px] text-ink placeholder:text-faint transition-colors focus:bg-surface-hover [textarea]:resize-y [textarea]:leading-[1.7]"
              name="tagline"
              defaultValue={editingProject?.tagline}
              required
              maxLength={180}
              placeholder="What does it do, and who is it for?"
            />
          </label>
          <label className="grid gap-2 text-[14px] font-medium [&_>_span]:text-[13px] [&_>_span]:text-muted [&_>_span]:font-normal">
            Description
            <textarea
              data-ui="input"
              className="w-full min-w-0 py-3 px-4 min-h-11.5 bg-surface-raised rounded-xl text-[16px] text-ink placeholder:text-faint transition-colors focus:bg-surface-hover [textarea]:resize-y [textarea]:leading-[1.7]"
              name="description"
              defaultValue={editingProject?.description}
              rows={4}
              maxLength={6000}
              placeholder="Tell us what you're building and what feedback you'd love."
            />
          </label>
          <div className="grid grid-cols-[1fr_1fr] gap-4.5 max-[760px]:grid-cols-[1fr] max-[760px]:gap-5">
            <label className="grid gap-2 text-[14px] font-medium [&_>_span]:text-[13px] [&_>_span]:text-muted [&_>_span]:font-normal">
              Category
              <Select
                name="category"
                defaultValue={editingProject?.category ?? categories[1]}
                className="font-normal"
                options={categories.slice(1).map((c) => ({
                  value: c,
                  label: c,
                  icon: (
                    <span
                      className={`size-2 rounded-full ${tint[categoryTint(c)].solid}`}
                    />
                  ),
                }))}
              />
            </label>
            <label className="grid gap-2 text-[14px] font-medium [&_>_span]:text-[13px] [&_>_span]:text-muted [&_>_span]:font-normal">
              Stage
              <Select
                name="stage"
                defaultValue={editingProject?.stage ?? "Building"}
                className="font-normal"
                options={["Building", "Idea", "Beta", "Launched"].map(
                  (name) => ({
                    value: name,
                    label: name,
                    icon: (
                      <span
                        className={`size-2 rounded-full ${tint[stageTint[name]].solid}`}
                      />
                    ),
                  }),
                )}
              />
            </label>
          </div>
          <label className="grid gap-2 text-[14px] font-medium [&_>_span]:text-[13px] [&_>_span]:text-muted [&_>_span]:font-normal">
            Tags (up to 5, separated by commas)
            <input
              data-ui="input"
              className="w-full min-w-0 py-3 px-4 min-h-11.5 bg-surface-raised rounded-xl text-[16px] text-ink placeholder:text-faint transition-colors focus:bg-surface-hover [textarea]:resize-y [textarea]:leading-[1.7]"
              name="tags"
              defaultValue={editingProject?.tags.join(", ")}
              maxLength={200}
              placeholder="Open source, SaaS, Weekend project"
            />
          </label>
          {error && (
            <p
              role="alert"
              className="text-danger-text text-[14px] leading-[1.6] m-0"
            >
              {error}
            </p>
          )}
          <div className="flex items-center justify-end gap-3 pt-2.5">
            <button
              type="submit"
              data-ui="button button-primary"
              className="inline-flex items-center justify-center gap-2 min-h-9.5 py-2 px-4 rounded-lg text-[14px] font-medium leading-[1.4] whitespace-nowrap [transition:background_0.15s,color_0.15s,border-color_0.15s] bg-primary text-primary-ink enabled:hover:bg-primary-hover"
              disabled={saving}
            >
              {saving
                ? "Saving…"
                : editingProject
                  ? "Save changes"
                  : "Publish project"}
              <ChevronRight size={15} />
            </button>
          </div>
        </form>
      </Modal>
      <Modal
        open={confirmDelete}
        onClose={() => !saving && setConfirmDelete(false)}
        title="Delete this product?"
        icon={<Trash2 size={19} />}
        tone="rose"
        description="The product and its upvotes will be removed. Your community updates will stay, without the attachment."
      >
        <div className="flex items-center justify-end gap-3 pt-2.5">
          <button
            data-ui="button button-secondary"
            className="inline-flex items-center justify-center gap-2 min-h-9.5 py-2 px-4 rounded-lg text-[14px] font-medium leading-[1.4] whitespace-nowrap [transition:background_0.15s,color_0.15s,border-color_0.15s] bg-surface-raised text-ink shadow-card hover:bg-surface-hover"
            disabled={saving}
            onClick={() => setConfirmDelete(false)}
          >
            Keep it
          </button>
          <button
            data-ui="button button-danger"
            className="inline-flex items-center justify-center gap-2 min-h-9.5 py-2 px-4 rounded-lg text-[14px] font-medium leading-[1.4] whitespace-nowrap [transition:background_0.15s,color_0.15s,border-color_0.15s] bg-danger-bg text-danger-text enabled:hover:bg-danger-hover"
            disabled={saving}
            onClick={async () => {
              if (!selected) return;
              setSaving(true);
              const ok = await deleteProject(selected.id);
              setSaving(false);
              if (ok) {
                setConfirmDelete(false);
                setSelectedId(undefined);
              }
            }}
          >
            {saving ? "Deleting…" : "Delete product"}
          </button>
        </div>
      </Modal>
    </div>
  );
}
