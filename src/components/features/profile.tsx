"use client";
import { Select } from "@/components/ui/select";
import { useRef, useState } from "react";
import Link from "next/link";
import { OwnProjects } from "./portfolio-projects";
import {
  PiCaretRight as ChevronRight,
  PiCheck as Check,
  PiGithubLogo as Github,
  PiGlobe as Globe,
  PiHandshake as HeartHandshake,
  PiMapPin as MapPin,
  PiPencilSimple as Pencil,
  PiRocketLaunch as Rocket,
  PiFlameDuotone,
  PiFlagBannerDuotone,
  PiLightningDuotone,
  PiSealCheckDuotone,
} from "react-icons/pi";
import { ProjectCover } from "@/components/ui/art";
import { SlidingIndicator } from "@/components/ui/sliding-indicator";
import { SharpEyeBadge, ShipGraph } from "./ship-ui";
import { previewShip, shipStats } from "@/lib/ship";
import { isSharpEye, previewSwap, reputationOf } from "@/lib/swap";
import { tint } from "@/lib/tints";
import { useWorkspace } from "@/components/providers/workspace-provider";
import { Avatar } from "@/components/ui/avatar";
import { Modal } from "@/components/ui/modal";
import { safeUrl } from "@/lib/utils";
import { builderHref } from "@/lib/community";
import { MatchingSetup } from "./community-controls";
import { profileSchema } from "@/lib/validation";
import { button } from "@/components/ui/page";
import { PiUserCircleDuotone } from "react-icons/pi";
export function Profile() {
  const { me, demo, data, updateProfile } = useWorkspace();
  const stats = [
    [data.posts.filter((post) => post.authorId === me.id).length, "Posts"],
    [
      data.projects.filter((project) => project.ownerId === me.id).length,
      "Projects",
    ],
    [
      data.connections.filter(
        (c) =>
          c.status === "accepted" &&
          (c.senderId === me.id || c.recipientId === me.id),
      ).length,
      "Connections",
    ],
  ] as const;
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [tab, setTab] = useState<"products" | "about">("products");
  const tabsRef = useRef<HTMLDivElement>(null);

  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const list = (key: string) =>
      [
        ...new Set(
          String(f.get(key) || "")
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
        ),
      ].slice(0, 10);
    const p = profileSchema.safeParse({
      name: f.get("name"),
      username: String(f.get("username")).trim().toLowerCase(),
      role: f.get("role"),
      bio: f.get("bio"),
      location: f.get("location"),
      skills: list("skills"),
      lookingFor: list("lookingFor"),
      availability: f.get("availability"),
      website: f.get("website"),
      github: f.get("github"),
    });
    if (!p.success) {
      setError(p.error.issues[0]?.message || "Check your profile.");
      return;
    }
    setSaving(true);
    setError("");
    const ok = await updateProfile(p.data);
    setSaving(false);
    if (ok) setEditing(false);
  }
  const ship = previewShip(data);
  const record = shipStats(ship, me.id);
  const sprints = ship.sprints.filter(
    (s) =>
      (s.ownerId === me.id || s.partnerId === me.id) &&
      (s.status === "active" || s.status === "completed"),
  ).length;
  const rep = reputationOf(previewSwap(data), me.id);
  const tiles = [
    ["Week streak", record.streak, PiFlameDuotone, "gold"],
    ["Goals shipped", record.shippedTotal, PiFlagBannerDuotone, "mint"],
    [sprints === 1 ? "Sprint" : "Sprints", sprints, PiLightningDuotone, "iris"],
    ["Helpful reviews", rep.helpful, PiSealCheckDuotone, "azure"],
  ] as const;
  const ownsProject = data.projects.some((p) => p.ownerId === me.id);
  const checklist = [
    ["Write a short bio", !!me.bio.trim()],
    ["Add your skills", me.skills.length > 0],
    ["Say who you'd love to meet", me.lookingFor.length > 0],
    ["Link a website or GitHub", !!(me.website || me.github)],
    ["Share a project", ownsProject],
    ["Ship your first goal", record.shippedTotal > 0],
  ] as const;
  const done = checklist.filter(([, ok]) => ok).length;
  const links = [
    me.location && { icon: <MapPin size={14} />, label: me.location },
    safeUrl(me.website) && {
      icon: <Globe size={14} />,
      label: me.website.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, ""),
      href: safeUrl(me.website),
    },
    safeUrl(me.github) && {
      icon: <Github size={14} />,
      label: "GitHub",
      href: safeUrl(me.github),
    },
  ].filter(Boolean) as {
    icon: React.ReactNode;
    label: string;
    href?: string;
  }[];

  return (
    <div className="mx-auto my-0 max-w-280 animate-[content-reveal_0.5s_var(--ease-out-expo)_both] motion-reduce:animate-none">
      <section
        aria-labelledby="profile-name"
        className="group/hero overflow-hidden rounded-[26px] bg-surface shadow-card"
      >
        <div className="relative h-44 overflow-hidden max-[760px]:h-32">
          <ProjectCover
            seed={me.username || me.name}
            tone={me.availability === "open" ? "mint" : "clay"}
            rows={7}
            cols={36}
            className="absolute inset-0 size-full transition-transform duration-1000 ease-(--ease-out-expo) group-hover/hero:scale-[1.03] motion-reduce:transition-none"
          />
          <span className="absolute inset-x-0 bottom-0 h-24 bg-linear-to-t from-surface to-transparent" />
          <span className="absolute top-4 right-4 inline-flex items-center gap-2 rounded-full bg-black/45 px-3 py-1.5 text-[12.5px] text-ink backdrop-blur-md">
            <span className="relative grid size-2 place-items-center">
              {me.availability === "open" && (
                <span className="absolute size-2 animate-ping rounded-full bg-mint/60 motion-reduce:animate-none" />
              )}
              <span
                className={`size-2 rounded-full ${me.availability === "open" ? "bg-mint" : "bg-gold"}`}
              />
            </span>
            {me.availability === "open"
              ? "Open to collaborate"
              : "Heads down building"}
          </span>
        </div>
        <div className="relative -mt-14 flex flex-wrap items-end justify-between gap-5 px-8 max-[760px]:-mt-10 max-[760px]:px-5">
          <span className="rounded-full shadow-[0_0_0_6px_var(--color-surface)] transition-transform duration-700 ease-(--ease-out-expo) group-hover/hero:-rotate-3">
            <Avatar profile={me} size={90} />
          </span>
          <div className="flex flex-wrap gap-2 pb-1">
            <button className={button.primary} onClick={() => setEditing(true)}>
              <Pencil size={14} />
              Edit profile
            </button>
            <Link
              className={button.secondary}
              href={builderHref(me.username, demo)}
            >
              View public portfolio
            </Link>
          </div>
        </div>
        <div className="px-8 pt-4 pb-8 max-[760px]:px-5 max-[760px]:pb-6">
          <h1
            id="profile-name"
            className="m-0 text-[36px] leading-[1.05] font-medium tracking-[-0.045em] max-[760px]:text-[29px]"
          >
            {me.name}
          </h1>
          <p className="mt-1.5 mb-0 text-[15px] text-muted">
            @{me.username}
            <span aria-hidden="true" className="mx-2 text-faint">
              ·
            </span>
            {me.role || "Builder of things"}
          </p>
          <p className="mt-4 mb-0 max-w-170 text-[15.5px] leading-[1.75] whitespace-pre-line wrap-anywhere text-text">
            {me.bio || (
              <button
                type="button"
                onClick={() => setEditing(true)}
                className="bg-transparent p-0 text-faint hover:text-ink"
              >
                Add a short bio to introduce yourself.
              </button>
            )}
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-2 text-[13px]">
            {links.map((link) =>
              link.href ? (
                <a
                  key={link.label}
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group/link inline-flex items-center gap-1.5 rounded-full bg-surface-raised px-3 py-1.5 text-text transition-colors hover:bg-surface-hover hover:text-ink"
                >
                  {link.icon}
                  {link.label}
                  <ChevronRight
                    size={11}
                    className="text-faint transition-transform group-hover/link:translate-x-0.5"
                  />
                </a>
              ) : (
                <span
                  key={link.label}
                  className="inline-flex items-center gap-1.5 rounded-full bg-surface-raised px-3 py-1.5 text-text"
                >
                  {link.icon}
                  {link.label}
                </span>
              ),
            )}
            <dl className="m-0 ml-auto flex gap-5 text-muted max-[760px]:ml-0 max-[760px]:basis-full">
              {stats.map(([value, label]) => (
                <div key={label} className="flex items-baseline gap-1.5">
                  <dt className="sr-only">{label}</dt>
                  <dd className="m-0 font-medium tabular-nums text-ink">
                    {value}
                  </dd>
                  <span aria-hidden="true">{label}</span>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      <div className="mt-4 grid grid-cols-[minmax(0,1fr)_320px] gap-4 max-[1000px]:grid-cols-1">
        <div className="min-w-0 space-y-4">
          <ul className="stagger m-0 grid list-none grid-cols-4 gap-3 p-0 max-[760px]:grid-cols-2">
            {tiles.map(([label, value, Icon, tone]) => (
              <li
                key={label}
                className="group/tile rounded-[20px] bg-surface p-4 shadow-card transition-colors hover:bg-surface-raised"
              >
                <span
                  className={`grid size-9 place-items-center rounded-xl transition-transform duration-500 ease-(--ease-out-expo) group-hover/tile:-rotate-8 group-hover/tile:scale-110 ${tint[tone].tile}`}
                >
                  <Icon size={18} />
                </span>
                <span className="mt-4 flex items-center gap-2 text-[28px] leading-none font-medium tracking-[-0.04em] tabular-nums">
                  {value}
                  {label === "Helpful reviews" && isSharpEye(rep) && (
                    <SharpEyeBadge size="sm" />
                  )}
                </span>
                <span className="mt-1.5 block text-[12.5px] text-muted">
                  {label}
                </span>
              </li>
            ))}
          </ul>

          <section
            aria-labelledby="ship-graph"
            className="rounded-[22px] bg-surface p-5 shadow-card"
          >
            <div className="mb-4 flex items-end justify-between gap-3">
              <div>
                <h2
                  id="ship-graph"
                  className="m-0 text-[15px] font-medium tracking-normal"
                >
                  Ship graph
                </h2>
                <p className="m-0 mt-0.5 text-[12.5px] text-muted">
                  The last 12 weeks. Deeper green, more shipped.
                </p>
              </div>
              <Link
                href="/ship"
                className="group/more inline-flex items-center gap-1 text-[13px] text-muted hover:text-ink"
              >
                Ship week
                <ChevronRight
                  size={12}
                  className="transition-transform group-hover/more:translate-x-0.5"
                />
              </Link>
            </div>
            <ShipGraph userId={me.id} />
          </section>

          <section>
            <div
              ref={tabsRef}
              className="relative mb-4 inline-flex rounded-full bg-surface p-1 shadow-card"
              role="tablist"
              aria-label="Profile sections"
            >
              <SlidingIndicator
                container={tabsRef}
                selector='[aria-selected="true"]'
                className="rounded-full bg-surface-active"
              />
              {(
                [
                  ["products", "Projects", Rocket],
                  ["about", "Matching", HeartHandshake],
                ] as const
              ).map(([value, label, Icon]) => (
                <button
                  key={value}
                  role="tab"
                  aria-selected={tab === value}
                  onClick={() => setTab(value)}
                  className="relative z-1 inline-flex min-h-9 items-center gap-2 rounded-full bg-transparent px-4 text-[13.5px] text-muted transition-colors hover:text-ink aria-selected:text-ink"
                >
                  <Icon size={15} />
                  {label}
                </button>
              ))}
            </div>
            {tab === "products" ? (
              <OwnProjects />
            ) : (
              <div className="rounded-[22px] bg-surface p-5 shadow-card">
                <p className="mt-0 mb-4 max-w-120 text-[14px] leading-relaxed text-muted">
                  Tell us what you want to build and who with, and we&rsquo;ll
                  suggest builders who fit.
                </p>
                <MatchingSetup compact />
              </div>
            )}
          </section>
        </div>

        <aside className="min-w-0 space-y-4">
          {done < checklist.length && (
            <section
              aria-labelledby="profile-strength"
              className="rounded-[22px] bg-surface p-5 shadow-card"
            >
              <div className="flex items-center gap-4">
                <span
                  aria-hidden="true"
                  className="grid size-14 shrink-0 place-items-center rounded-full"
                  style={
                    {
                      "--ring": (done / checklist.length) * 360,
                      background:
                        "conic-gradient(var(--color-brand) calc(var(--ring) * 1deg), var(--color-surface-active) 0deg)",
                    } as React.CSSProperties
                  }
                >
                  <span className="grid size-11 place-items-center rounded-full bg-surface text-[14px] font-medium tabular-nums">
                    {Math.round((done / checklist.length) * 100)}%
                  </span>
                </span>
                <div>
                  <h2
                    id="profile-strength"
                    className="m-0 text-[15px] font-medium tracking-normal"
                  >
                    Profile strength
                  </h2>
                  <p className="m-0 mt-0.5 text-[12.5px] text-muted">
                    A full profile helps the right builders find you.
                  </p>
                </div>
              </div>
              <ul className="m-0 mt-4 grid list-none gap-0.5 p-0">
                {checklist.map(([label, ok]) => (
                  <li
                    key={label}
                    className={`flex min-h-8 items-center gap-2.5 text-[13px] ${ok ? "text-faint line-through decoration-faint/50" : "text-text"}`}
                  >
                    <span
                      className={`grid size-4.5 shrink-0 place-items-center rounded-full ${ok ? "bg-mint text-canvas" : "border border-dashed border-border-strong"}`}
                    >
                      {ok && <Check size={11} />}
                    </span>
                    {label}
                  </li>
                ))}
              </ul>
            </section>
          )}
          <section
            aria-labelledby="profile-skills"
            className="rounded-[22px] bg-surface p-5 shadow-card"
          >
            <div className="flex items-center justify-between">
              <h2
                id="profile-skills"
                className="m-0 text-[15px] font-medium tracking-normal"
              >
                Skills
              </h2>
              <button
                type="button"
                aria-label="Edit skills"
                onClick={() => setEditing(true)}
                className="grid size-8 place-items-center rounded-full bg-transparent text-muted hover:bg-surface-raised hover:text-ink"
              >
                <Pencil size={14} />
              </button>
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {me.skills.length ? (
                me.skills.map((s) => (
                  <span
                    key={s}
                    className="rounded-full bg-surface-raised px-2.5 py-1 text-[12.5px] text-text"
                  >
                    {s}
                  </span>
                ))
              ) : (
                <span className="text-[13px] text-faint">No skills yet.</span>
              )}
            </div>
            <h2 className="mt-5 mb-0 text-[15px] font-medium tracking-normal">
              Looking for
            </h2>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {me.lookingFor.length ? (
                me.lookingFor.map((s) => (
                  <span
                    key={s}
                    className={`rounded-full px-2.5 py-1 text-[12.5px] ${tint.iris.chip}`}
                  >
                    {s}
                  </span>
                ))
              ) : (
                <span className="text-[13px] text-faint">
                  Say who you&rsquo;d love to build with.
                </span>
              )}
            </div>
          </section>
        </aside>
      </div>
      <Modal
        open={editing}
        onClose={() => !saving && setEditing(false)}
        title="Edit profile"
        icon={<PiUserCircleDuotone size={20} />}
        tone="mint"
        description="Let other builders know who you are."
        wide
      >
        <form className="grid gap-5" onSubmit={save}>
          <div className="grid grid-cols-[1fr_1fr] gap-4.5 max-[760px]:grid-cols-[1fr] max-[760px]:gap-5">
            <label className="grid gap-2 text-[14px] font-medium [&_>_span]:text-[13px] [&_>_span]:text-muted [&_>_span]:font-normal">
              Full name
              <input
                data-ui="input"
                className="w-full min-w-0 py-3 px-4 min-h-11.5 bg-surface-raised rounded-xl text-[16px] text-ink placeholder:text-faint transition-colors focus:bg-surface-hover [textarea]:resize-y [textarea]:leading-[1.7]"
                name="name"
                defaultValue={me.name}
                required
                maxLength={80}
              />
            </label>
            <label className="grid gap-2 text-[14px] font-medium [&_>_span]:text-[13px] [&_>_span]:text-muted [&_>_span]:font-normal">
              Username
              <input
                data-ui="input"
                className="w-full min-w-0 py-3 px-4 min-h-11.5 bg-surface-raised rounded-xl text-[16px] text-ink placeholder:text-faint transition-colors focus:bg-surface-hover [textarea]:resize-y [textarea]:leading-[1.7]"
                name="username"
                defaultValue={me.username}
                pattern="[a-z0-9_]{3,40}"
                required
                maxLength={40}
              />
            </label>
          </div>
          <label className="grid gap-2 text-[14px] font-medium [&_>_span]:text-[13px] [&_>_span]:text-muted [&_>_span]:font-normal">
            What do you do?
            <input
              data-ui="input"
              className="w-full min-w-0 py-3 px-4 min-h-11.5 bg-surface-raised rounded-xl text-[16px] text-ink placeholder:text-faint transition-colors focus:bg-surface-hover [textarea]:resize-y [textarea]:leading-[1.7]"
              name="role"
              defaultValue={me.role}
              maxLength={100}
              placeholder="Full-stack developer"
            />
          </label>
          <label className="grid gap-2 text-[14px] font-medium [&_>_span]:text-[13px] [&_>_span]:text-muted [&_>_span]:font-normal">
            Bio
            <textarea
              data-ui="input"
              className="w-full min-w-0 py-3 px-4 min-h-11.5 bg-surface-raised rounded-xl text-[16px] text-ink placeholder:text-faint transition-colors focus:bg-surface-hover [textarea]:resize-y [textarea]:leading-[1.7]"
              name="bio"
              defaultValue={me.bio}
              rows={4}
              maxLength={1200}
            />
          </label>
          <div className="grid grid-cols-[1fr_1fr] gap-4.5 max-[760px]:grid-cols-[1fr] max-[760px]:gap-5">
            <label className="grid gap-2 text-[14px] font-medium [&_>_span]:text-[13px] [&_>_span]:text-muted [&_>_span]:font-normal">
              Based in
              <input
                data-ui="input"
                className="w-full min-w-0 py-3 px-4 min-h-11.5 bg-surface-raised rounded-xl text-[16px] text-ink placeholder:text-faint transition-colors focus:bg-surface-hover [textarea]:resize-y [textarea]:leading-[1.7]"
                name="location"
                defaultValue={me.location}
                maxLength={100}
              />
            </label>
            <label className="grid gap-2 text-[14px] font-medium [&_>_span]:text-[13px] [&_>_span]:text-muted [&_>_span]:font-normal">
              Availability
              <Select
                name="availability"
                defaultValue={me.availability}
                options={[
                  {
                    value: "open",
                    label: "Open to collaborate",
                    icon: <span className="size-2 rounded-full bg-mint" />,
                  },
                  {
                    value: "busy",
                    label: "Heads down building",
                    icon: <span className="size-2 rounded-full bg-gold" />,
                  },
                ]}
              />
            </label>
          </div>
          <label className="grid gap-2 text-[14px] font-medium [&_>_span]:text-[13px] [&_>_span]:text-muted [&_>_span]:font-normal">
            Skills (separated by commas)
            <input
              data-ui="input"
              className="w-full min-w-0 py-3 px-4 min-h-11.5 bg-surface-raised rounded-xl text-[16px] text-ink placeholder:text-faint transition-colors focus:bg-surface-hover [textarea]:resize-y [textarea]:leading-[1.7]"
              name="skills"
              defaultValue={me.skills.join(", ")}
              maxLength={300}
            />
          </label>
          <label className="grid gap-2 text-[14px] font-medium [&_>_span]:text-[13px] [&_>_span]:text-muted [&_>_span]:font-normal">
            Who would you love to meet? (separated by commas)
            <input
              data-ui="input"
              className="w-full min-w-0 py-3 px-4 min-h-11.5 bg-surface-raised rounded-xl text-[16px] text-ink placeholder:text-faint transition-colors focus:bg-surface-hover [textarea]:resize-y [textarea]:leading-[1.7]"
              name="lookingFor"
              defaultValue={me.lookingFor.join(", ")}
              maxLength={300}
            />
          </label>
          <div className="grid grid-cols-[1fr_1fr] gap-4.5 max-[760px]:grid-cols-[1fr] max-[760px]:gap-5">
            <label className="grid gap-2 text-[14px] font-medium [&_>_span]:text-[13px] [&_>_span]:text-muted [&_>_span]:font-normal">
              Personal website
              <input
                data-ui="input"
                className="w-full min-w-0 py-3 px-4 min-h-11.5 bg-surface-raised rounded-xl text-[16px] text-ink placeholder:text-faint transition-colors focus:bg-surface-hover [textarea]:resize-y [textarea]:leading-[1.7]"
                name="website"
                type="url"
                defaultValue={me.website}
                maxLength={2048}
                placeholder="https://your-site.com"
              />
            </label>
            <label className="grid gap-2 text-[14px] font-medium [&_>_span]:text-[13px] [&_>_span]:text-muted [&_>_span]:font-normal">
              GitHub
              <input
                data-ui="input"
                className="w-full min-w-0 py-3 px-4 min-h-11.5 bg-surface-raised rounded-xl text-[16px] text-ink placeholder:text-faint transition-colors focus:bg-surface-hover [textarea]:resize-y [textarea]:leading-[1.7]"
                name="github"
                type="url"
                defaultValue={me.github}
                maxLength={2048}
                placeholder="https://github.com/you"
              />
            </label>
          </div>
          {error && (
            <p
              className="text-danger-text text-[14px] leading-[1.6] m-0"
              role="alert"
            >
              {error}
            </p>
          )}
          <div className="flex items-center justify-end gap-3 pt-2.5">
            <button
              data-ui="button button-secondary"
              className="inline-flex items-center justify-center gap-2 min-h-9.5 py-2 px-4 rounded-lg text-[14px] font-medium leading-[1.4] whitespace-nowrap [transition:background_0.15s,color_0.15s,border-color_0.15s] bg-surface-raised text-ink shadow-card hover:bg-surface-hover"
              type="button"
              onClick={() => setEditing(false)}
              disabled={saving}
            >
              Cancel
            </button>
            <button
              data-ui="button button-primary"
              className="inline-flex items-center justify-center gap-2 min-h-9.5 py-2 px-4 rounded-lg text-[14px] font-medium leading-[1.4] whitespace-nowrap [transition:background_0.15s,color_0.15s,border-color_0.15s] bg-primary text-primary-ink enabled:hover:bg-primary-hover"
              disabled={saving}
            >
              {saving ? "Saving…" : "Save profile"}
              <Check size={15} />
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
