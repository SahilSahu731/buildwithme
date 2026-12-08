"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { useWorkspace } from "@/components/providers/workspace-provider";
import {
  previewProject,
  recruitActionSchema,
  type ProjectDetail,
  type RecruitAction,
} from "@/lib/recruiting";
import { builderHref } from "@/lib/community";
import { recordLink } from "@/lib/public-links";
import { safeUrl } from "@/lib/utils";
import { FollowButton } from "./community-controls";
import { SafetyMenu } from "./safety-menu";
import { ProjectMark } from "@/components/ui/project-mark";
import { ProjectCover } from "@/components/ui/art";
import { coverTint, stageTint, tint } from "@/lib/tints";
import { PiArrowLeft as ArrowLeft } from "react-icons/pi";

const buttonLayout =
  "inline-flex min-h-10 items-center justify-center rounded-xl px-4 py-2 text-sm font-medium transition-colors disabled:opacity-50";
const button = `${buttonLayout} bg-surface-raised text-ink shadow-card hover:bg-surface-hover`;
const primary = `${buttonLayout} bg-primary text-primary-ink hover:bg-primary-hover`;
const field =
  "mt-1 block w-full rounded-xl bg-surface-raised px-4 py-3 text-ink transition-colors";
const section = "mt-12";
const heading = "mb-4 text-[22px] font-medium leading-tight tracking-[-0.03em]";
function textField(form: FormData, key: string) {
  return String(form.get(key) ?? "").trim();
}

export function ProjectPage({
  id,
  initial,
  preview,
  page,
  roleIntent,
}: {
  id: string;
  initial: ProjectDetail | null;
  preview: boolean;
  page: number;
  roleIntent?: string;
}) {
  const { data, me, demo, loading, recruit, createPost, notify } =
    useWorkspace();
  const project = preview && demo ? previewProject(data, id, me.id) : initial;
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [replyTo, setReplyTo] = useState("");
  const [roleForm, setRoleForm] = useState(false);
  const [applying, setApplying] = useState(roleIntent ?? "");
  const reply = project?.applications.find(
    (a) => a.id === replyTo,
  )?.conversationId;
  useEffect(() => {
    if (reply)
      router.push(`/messages?conversation=${encodeURIComponent(reply)}`);
  }, [reply, router]);
  if (!project || data.safety?.blocked.some((b) => b.id === project.owner.id))
    return (
      <p role="status">
        {loading
          ? "Loading project…"
          : preview
            ? "This preview project is unavailable in this browser."
            : "This project is unavailable."}
      </p>
    );
  const viewer = !loading && (preview ? demo : !demo);
  const owner = viewer && project.owner.id === me.id;
  const teammate = viewer && project.team.some((m) => m.user.id === me.id);
  const path = recordLink("projects", id, preview);
  const openings = project.roles.filter((r) => r.open).length;
  const signIn = `/login?next=${encodeURIComponent(path)}`;
  const updates = preview
    ? project.updates.slice((page - 1) * 20, page * 20 + 1)
    : project.updates;
  const pageLink = (number: number) =>
    path + (path.includes("?") ? "&" : "?") + "page=" + number + "#build-log";
  async function change(action: RecruitAction) {
    const result = recruitActionSchema.safeParse(action);
    if (!result.success) {
      notify(result.error.issues[0]?.message ?? "Check the form.");
      return false;
    }
    setBusy(true);
    try {
      const ok = await recruit(result.data);
      if (ok && !preview) router.refresh();
      return ok;
    } finally {
      setBusy(false);
    }
  }
  async function addRole(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    if (
      await change({
        type: "addRole",
        projectId: id,
        title: textField(form, "title"),
        skills: [
          ...new Set(
            textField(form, "skills")
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean),
          ),
        ],
        commitment: textField(form, "commitment"),
      })
    )
      setRoleForm(false);
  }
  async function postUpdate(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setBusy(true);
    try {
      if (
        await createPost(textField(new FormData(form), "update"), "update", id)
      ) {
        form.reset();
        if (page !== 1) router.push(pageLink(1));
        else if (!preview) router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }
  return (
    <article className="mx-auto max-w-240 pb-10">
      <Link
        href="/explore"
        className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink"
      >
        <ArrowLeft size={15} />
        All projects
      </Link>
      <header className="mt-5 overflow-hidden rounded-[24px] bg-surface shadow-card">
        <div className="relative h-48 max-[600px]:h-36">
          <ProjectCover
            seed={project.name}
            tone={coverTint[project.cover] ?? "clay"}
            rows={7}
            cols={30}
            className="absolute inset-0 size-full"
          />
          <span className="absolute inset-x-0 bottom-0 h-24 bg-linear-to-t from-surface to-transparent" />
        </div>
        <div className="relative -mt-14 px-9 pb-9 max-[600px]:px-5 max-[600px]:pb-6">
          <div className="mb-5 flex flex-wrap items-end gap-3">
            <span className="rounded-2xl shadow-[0_0_0_5px_var(--color-surface)]">
              <ProjectMark project={project} size={64} />
            </span>
            <span
              className={`mb-1 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-medium ${tint[stageTint[project.stage] ?? "clay"].chip}`}
            >
              <span
                className={`size-1.5 rounded-full ${tint[stageTint[project.stage] ?? "clay"].solid}`}
              />
              {project.stage}
            </span>
          </div>
          <h1 className="break-words text-[52px] leading-[1.02] font-medium tracking-[-0.05em] max-[600px]:text-[38px]">
            {project.name}
          </h1>
          <p className="mt-2 text-[19px] text-text">{project.tagline}</p>
          <p className="mt-3 flex items-center gap-2 text-[13.5px] text-muted">
            Built by
            <Link
              className="font-medium text-text hover:underline"
              href={builderHref(project.owner.username, preview)}
            >
              {project.owner.name}
            </Link>
          </p>
          {project.description && (
            <p className="my-5 max-w-prose whitespace-pre-wrap break-words text-[15.5px] leading-7 text-muted">
              {project.description}
            </p>
          )}
          <dl className="my-7 grid grid-cols-4 gap-3 max-[600px]:grid-cols-2">
            {(
              [
                ["Builders", 1 + project.team.length, "iris"],
                ["Open roles", openings, "gold"],
                ["Updates", project.updates.length, "azure"],
                ["Stage", project.stage, stageTint[project.stage] ?? "clay"],
              ] as const
            ).map(([label, value, hue]) => (
              <div key={label} className="rounded-2xl bg-canvas/60 px-4 py-3.5">
                <dt className="text-[12px] text-muted">{label}</dt>
                <dd
                  className={`m-0 mt-1 text-[22px] leading-none font-medium tracking-[-0.03em] ${tint[hue].text}`}
                >
                  {value}
                </dd>
              </div>
            ))}
          </dl>
          <div className="mt-6 flex flex-wrap gap-2">
            {openings > 0 && (
              <a className={primary} href="#roles">
                See {openings} open {openings === 1 ? "role" : "roles"} ↓
              </a>
            )}
            {safeUrl(project.url) && (
              <a
                className={button}
                href={safeUrl(project.url)}
                target="_blank"
                rel="noopener noreferrer"
              >
                Visit product ↗
              </a>
            )}
            <button
              className={button}
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(
                    window.location.origin + path,
                  );
                  notify("Project link copied.");
                } catch {
                  notify("Copy the project link from your address bar.");
                }
              }}
            >
              Copy project link
            </button>
            {owner && (
              <Link
                className={button}
                href={`/explore?manage=${encodeURIComponent(id)}${preview ? "&preview=1" : ""}`}
              >
                Manage project
              </Link>
            )}
            {viewer && (
              <FollowButton kind="project" id={id} preview={preview} />
            )}
            {viewer && (
              <SafetyMenu
                kind="project"
                targetId={id}
                ownerId={project.owner.id}
              />
            )}
            {!loading && !viewer && !preview && (
              <Link className={button} href={signIn}>
                Sign in to follow
              </Link>
            )}
          </div>
        </div>
      </header>
      <section className={section} aria-labelledby="project-team">
        <h2 className={heading} id="project-team">
          Team
        </h2>
        <ul className="flex flex-wrap gap-3">
          {[{ user: project.owner, title: "Founder" }, ...project.team].map(
            (m) => (
              <li
                className="flex items-center gap-3 rounded-2xl bg-surface py-3 pr-5 pl-3 shadow-card"
                key={m.user.id}
              >
                <span
                  aria-hidden="true"
                  className="gem-iris grid size-10 place-items-center rounded-xl font-medium text-iris-text"
                >
                  {m.user.name.slice(0, 1)}
                </span>
                <span>
                  <Link
                    className="font-medium hover:underline"
                    href={builderHref(m.user.username, preview)}
                  >
                    {m.user.name}
                  </Link>
                  <span className="block text-sm text-muted">{m.title}</span>
                </span>
              </li>
            ),
          )}
        </ul>
      </section>
      <section className={section} id="roles" aria-labelledby="roles-title">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className={heading} id="roles-title">
            Open roles
          </h2>
          {owner && (
            <button className={button} onClick={() => setRoleForm((v) => !v)}>
              {roleForm ? "Cancel" : "Add a role"}
            </button>
          )}
        </div>
        {roleForm && owner && (
          <form
            onSubmit={addRole}
            className="mb-5 grid gap-3 spotlight rounded-2xl bg-surface shadow-card p-4"
          >
            <label>
              Role title
              <input
                required
                maxLength={80}
                name="title"
                className={field}
                placeholder="Frontend engineer"
              />
            </label>
            <label>
              Skills, separated by commas
              <input
                maxLength={410}
                name="skills"
                className={field}
                placeholder="React, TypeScript"
              />
            </label>
            <label>
              Time commitment
              <input
                required
                maxLength={120}
                name="commitment"
                className={field}
                placeholder="5 hours a week"
              />
            </label>
            <button disabled={busy} className={primary}>
              Publish role
            </button>
          </form>
        )}
        {project.roles.every((r) => !r.open) && (
          <p className="text-muted">No roles are open right now.</p>
        )}
        <div className="grid gap-4">
          {project.roles
            .filter(
              (r) =>
                r.open ||
                owner ||
                project.applications.some(
                  (a) => a.roleId === r.id && a.applicantId === me.id,
                ),
            )
            .map((r) => {
              const application = project.applications.find(
                (a) => a.roleId === r.id && a.applicantId === me.id,
              );
              return (
                <div
                  key={r.id}
                  className="spotlight rounded-2xl bg-surface shadow-card p-5"
                >
                  <h3 className="text-lg font-medium">
                    {r.title}
                    {!r.open && (
                      <span className="ml-2 text-sm text-muted">Closed</span>
                    )}
                  </h3>
                  <p className="mt-1 text-sm text-muted">
                    {[r.commitment, ...r.skills].join(" · ")}
                  </p>
                  {owner && r.open && (
                    <button
                      disabled={busy}
                      className={button + " mt-3"}
                      onClick={() =>
                        void change({ type: "closeRole", roleId: r.id })
                      }
                    >
                      Close role
                    </button>
                  )}
                  {viewer && !owner && application && (
                    <p className="mt-3 text-sm">
                      Application {application.status}{" "}
                      {application.conversationId && (
                        <Link
                          className="text-brand-text underline"
                          href={`/messages?conversation=${application.conversationId}`}
                        >
                          Open conversation
                        </Link>
                      )}
                    </p>
                  )}
                  {viewer &&
                    !owner &&
                    !teammate &&
                    !application &&
                    r.open &&
                    (applying === r.id ? (
                      <form
                        className="mt-4 grid gap-3"
                        onSubmit={async (e) => {
                          e.preventDefault();
                          const input = new FormData(e.currentTarget);
                          if (
                            await change({
                              type: "apply",
                              roleId: r.id,
                              introduction: textField(input, "introduction"),
                              workSample: textField(input, "workSample"),
                            })
                          )
                            setApplying("");
                        }}
                      >
                        <label>
                          Your introduction
                          <textarea
                            required
                            minLength={10}
                            maxLength={1200}
                            name="introduction"
                            className={field}
                            placeholder="What would you like to build with this team?"
                          />
                        </label>
                        <label>
                          Work sample{" "}
                          <span className="text-muted">(optional)</span>
                          <input
                            name="workSample"
                            type="url"
                            maxLength={2048}
                            className={field}
                            placeholder="https://…"
                          />
                        </label>
                        <div className="flex gap-2">
                          <button disabled={busy} className={primary}>
                            Submit application
                          </button>
                          <button
                            type="button"
                            className={button}
                            onClick={() => setApplying("")}
                          >
                            Cancel
                          </button>
                        </div>
                      </form>
                    ) : (
                      <button
                        className={primary + " mt-3"}
                        onClick={() => setApplying(r.id)}
                      >
                        Apply for this role
                      </button>
                    ))}
                  {!loading && !viewer && !preview && r.open && (
                    <Link
                      className={button + " mt-3"}
                      href={`/login?next=${encodeURIComponent(path + "?role=" + encodeURIComponent(r.id) + "#roles")}`}
                    >
                      Sign in to apply
                    </Link>
                  )}
                </div>
              );
            })}
        </div>
      </section>
      {owner && (
        <section className={section} aria-labelledby="applications-title">
          <h2 className={heading} id="applications-title">
            Applications
          </h2>
          <p className="mb-4 text-sm text-muted">
            {project.twoWayThreads} recruiting{" "}
            {project.twoWayThreads === 1 ? "conversation" : "conversations"}{" "}
            with replies from both people
          </p>
          {!project.applications.length && (
            <p className="text-muted">Applications will appear here.</p>
          )}
          {project.applications.map((a) => (
            <div key={a.id} className="mb-3 rounded-2xl p-4 bg-surface-raised">
              <h3 className="font-medium">
                {a.applicant.name} ·{" "}
                {project.roles.find((r) => r.id === a.roleId)?.title}
              </h3>
              <p className="my-2 whitespace-pre-wrap break-words text-text">
                {a.introduction}
              </p>
              {safeUrl(a.workSample ?? "") && (
                <a
                  className="mb-2 inline-block text-sm text-brand-text hover:underline"
                  href={safeUrl(a.workSample ?? "")}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  View work sample ↗
                </a>
              )}
              <p className="mb-3 text-sm capitalize text-muted">{a.status}</p>
              <div className="flex flex-wrap gap-2">
                {a.conversationId ? (
                  <Link
                    href={`/messages?conversation=${encodeURIComponent(a.conversationId)}`}
                    className={button}
                  >
                    Open conversation
                  </Link>
                ) : (
                  a.status !== "declined" && (
                    <button
                      disabled={busy}
                      className={button}
                      onClick={async () => {
                        if (
                          await change({
                            type: "review",
                            applicationId: a.id,
                            decision: "reply",
                          })
                        )
                          setReplyTo(a.id);
                      }}
                    >
                      Reply privately
                    </button>
                  )
                )}
                {a.status === "pending" && (
                  <>
                    <button
                      disabled={busy}
                      className={primary}
                      onClick={() =>
                        void change({
                          type: "review",
                          applicationId: a.id,
                          decision: "accepted",
                        })
                      }
                    >
                      Accept to team
                    </button>
                    <button
                      disabled={busy}
                      className={button}
                      onClick={() =>
                        void change({
                          type: "review",
                          applicationId: a.id,
                          decision: "declined",
                        })
                      }
                    >
                      Decline
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </section>
      )}
      <section
        className={section}
        id="build-log"
        aria-labelledby="build-log-title"
      >
        <h2 className={heading} id="build-log-title">
          Build log
        </h2>
        {(owner || teammate) && (
          <form onSubmit={postUpdate} className="mb-5 grid gap-3">
            <label>
              Team update
              <textarea
                className={field}
                required
                maxLength={3000}
                name="update"
                placeholder="What changed this week?"
              />
            </label>
            <button className={primary + " justify-self-start"} disabled={busy}>
              Publish update
            </button>
          </form>
        )}
        {!updates.length && (
          <p className="text-muted">No updates on this page.</p>
        )}
        {updates.slice(0, 20).map((p) => (
          <div
            className="relative ml-1.5 border-l border-border-strong pb-7 pl-6 before:absolute before:top-1.5 before:-left-1.25 before:size-2.5 before:rounded-full before:bg-brand"
            key={p.id}
          >
            <Link
              href={recordLink("posts", p.id, preview)}
              className="font-medium hover:underline"
            >
              {p.author.name} ·{" "}
              <time dateTime={p.createdAt}>{p.createdAt.slice(0, 10)}</time>
            </Link>
            <p className="mt-2 whitespace-pre-wrap break-words leading-7 text-text">
              {p.content}
            </p>
          </div>
        ))}
        <nav aria-label="Build log pages" className="flex gap-3">
          {page > 1 && (
            <Link className={button} href={pageLink(page - 1)}>
              Newer updates
            </Link>
          )}
          {updates.length > 20 && (
            <Link className={button} href={pageLink(page + 1)}>
              Older updates
            </Link>
          )}
        </nav>
      </section>
    </article>
  );
}
