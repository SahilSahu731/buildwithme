"use client";
import { Select } from "@/components/ui/select";
import { useState } from "react";
import {
  PiArrowUpBold as Send,
  PiPencilSimpleLine as Pencil,
  PiRocketLaunch as Rocket,
  PiUsersThree as Users,
} from "react-icons/pi";
import { useWorkspace } from "@/components/providers/workspace-provider";
import { Avatar } from "@/components/ui/avatar";
import type { Post } from "@/lib/types";

export function Composer({
  expanded = false,
  onDone,
}: {
  expanded?: boolean;
  onDone?: () => void;
}) {
  const { me, data, createPost } = useWorkspace();
  const [content, setContent] = useState("");
  const [kind, setKind] = useState<Post["kind"]>("update");
  const [projectId, setProjectId] = useState("");
  const [busy, setBusy] = useState(false);
  const [focused, setFocused] = useState(expanded);
  const projects = data.projects.filter(
    (p) =>
      p.ownerId === me.id ||
      data.teamProjectIds?.includes(p.id) ||
      data.recruiting?.members.some(
        (m) => m.projectId === p.id && m.userId === me.id,
      ),
  );
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!content.trim() || busy) return;
    setBusy(true);
    const ok = await createPost(content, kind, projectId || undefined);
    setBusy(false);
    if (ok) {
      setContent("");
      setKind("update");
      setProjectId("");
      setFocused(expanded);
      onDone?.();
    }
  }
  const kinds: [Post["kind"], string, typeof Pencil][] = [
    ["update", "Update", Pencil],
    ["launch", "Launch", Rocket],
    ["looking", "Find a cofounder", Users],
  ];
  return (
    <form
      data-ui={`composer ${expanded ? "composer-expanded" : ""}`}
      className={
        expanded
          ? "m-0"
          : "spotlight rounded-2xl bg-surface-raised px-4.5 pb-3.5 pt-4 shadow-float animate-[content-reveal_0.9s_var(--ease-out-expo)_0.25s_both] motion-reduce:animate-none transition-[border-color,box-shadow] focus-within:shadow-[inset_0_1px_0_#ffffff0d,0_0_0_4px_#c964421a,0_24px_64px_-16px_#000000cc]"
      }
      onSubmit={submit}
    >
      <div className="flex items-start gap-3">
        {expanded ? (
          <Avatar profile={me} size={38} />
        ) : (
          <span className="mt-0.5 max-[760px]:hidden">
            <Avatar profile={me} size={33} />
          </span>
        )}
        <textarea
          id={expanded ? undefined : "composer-input"}
          aria-label="Write a community update"
          placeholder="What did you ship today? Small counts."
          maxLength={3000}
          value={content}
          onFocus={() => setFocused(true)}
          onChange={(e) => setContent(e.target.value)}
          rows={focused ? 4 : 2}
          className="min-h-12 min-w-0 flex-1 resize-none border-0 bg-transparent px-1 py-1 text-[16px] leading-[1.6] text-ink outline-none! placeholder:text-faint"
        />
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <div
          role="group"
          aria-label="Post type"
          className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5"
        >
          {kinds.map(([value, label, Icon]) => (
            <button
              key={value}
              type="button"
              aria-pressed={kind === value}
              onClick={() => {
                setKind(value);
                setFocused(true);
              }}
              className="inline-flex min-h-8 items-center gap-1.5 rounded-lg bg-transparent px-2.5 text-[12.5px] text-muted transition-colors hover:bg-surface-hover hover:text-ink aria-pressed:bg-surface-active aria-pressed:text-ink"
            >
              <Icon size={14} />
              {label}
            </button>
          ))}
          {focused && projects.length > 0 && (
            <Select
              look="quiet"
              className="max-w-44"
              aria-label="Attach a project"
              value={projectId}
              onChange={setProjectId}
              placeholder="Attach project"
              options={[
                { value: "", label: "No project" },
                ...projects.map((p) => ({ value: p.id, label: p.name })),
              ]}
            />
          )}
        </div>
        <div className="flex items-center gap-3">
          {content.length > 2600 && (
            <span className="text-[12px] tabular-nums text-faint">
              {3000 - content.length}
            </span>
          )}
          <button
            type="submit"
            aria-label={busy ? "Posting…" : "Post"}
            title="Post"
            disabled={busy || !content.trim()}
            className="grid size-8.5 place-items-center rounded-lg bg-brand text-brand-ink shadow-[inset_0_1px_0_#ffffff26] transition-colors enabled:hover:bg-brand-hover disabled:bg-surface-active disabled:text-faint disabled:shadow-none"
          >
            <Send size={16} />
          </button>
        </div>
      </div>
    </form>
  );
}
