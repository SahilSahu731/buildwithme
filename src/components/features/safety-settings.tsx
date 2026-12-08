"use client";
import { useEffect, useState } from "react";
import { useWorkspace } from "@/components/providers/workspace-provider";
import { Modal } from "@/components/ui/modal";
import {
  previewSafety,
  type SafetyAction,
  type SafetyState,
} from "@/lib/safety";
import { PageHeader, card } from "@/components/ui/page";
import { PiShieldWarningDuotone, PiWarningDuotone } from "react-icons/pi";

export function SafetySettings() {
  const { me, data, demo, loading, applySafety, notify } = useWorkspace();
  const [deleting, setDeleting] = useState(false);
  const [confirmation, setConfirmation] = useState("");
  const [busy, setBusy] = useState(false);
  const [removal, setRemoval] = useState<string>();
  const [error, setError] = useState("");
  const safety = data.safety ?? (demo ? previewSafety : undefined);
  const [queue, setQueue] = useState<{
    reports?: SafetyState["reports"];
    error?: string;
  }>({});
  const [queueRevision, setQueueRevision] = useState(0);
  const liveModerator = !loading && !demo && !!safety?.moderator;
  useEffect(() => {
    if (!liveModerator) return;
    const controller = new AbortController();
    setQueue({});
    async function loadQueue() {
      try {
        const response = await fetch("/api/moderation", {
          cache: "no-store",
          signal: controller.signal,
        });
        if (!response.ok) throw new Error();
        const result = await response.json();
        if (!controller.signal.aborted) setQueue({ reports: result.reports });
      } catch {
        if (!controller.signal.aborted)
          setQueue({ error: "Could not load reports." });
      }
    }
    void loadQueue();
    return () => controller.abort();
  }, [liveModerator, me.id, queueRevision]);
  const reports = demo ? safety?.reports : queue.reports;
  const warnings =
    safety?.warnings.filter((w) => !w.ownerId || w.ownerId === me.id) ?? [];
  async function change(action: SafetyAction) {
    setBusy(true);
    try {
      if (await applySafety(action)) {
        notify(
          action.type === "review" ? "Report reviewed" : "Builder unblocked",
        );
        setRemoval(undefined);
        if (action.type === "review") setQueueRevision((n) => n + 1);
      }
    } finally {
      setBusy(false);
    }
  }
  async function erase() {
    if (busy || confirmation !== "DELETE") return;
    setBusy(true);
    setError("");
    try {
      if (!demo) {
        const response = await fetch("/api/account", {
          method: "DELETE",
          headers: { "x-confirm-account-deletion": confirmation },
        });
        if (!response.ok) {
          const result = await response.json();
          throw new Error(result.error || "Please try again.");
        }
      }
      try {
        if (demo) localStorage.removeItem("buildwithme:preview:v1");
        localStorage.removeItem(
          `buildwithme:notifications:${demo ? "preview" : "account"}:${me.id}`,
        );
        if (demo) localStorage.removeItem("buildwithme:discovery:preview:v1");
      } catch {
        /* Storage is unavailable in some browsers. */
      }
      window.location.assign("/login");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Deletion failed. Try again.");
      setBusy(false);
    }
  }
  const button =
    "rounded-xl bg-surface-raised px-3.5 py-2 text-sm transition-colors hover:bg-surface-hover disabled:opacity-50";
  if (loading || !safety) return <p role="status">Loading safety settings…</p>;
  return (
    <section
      aria-labelledby="safety-heading"
      className="mx-auto grid max-w-2xl gap-4 pb-12"
    >
      <PageHeader
        id="safety-heading"
        eyebrow="Safety"
        title="Safety"
        faint="settings."
        description="Who you've blocked, moderator notices, and your data."
        className="!mb-2"
      />
      <section className={`${card} grid gap-3 p-6`}>
        <h2 className="text-[18px] font-medium tracking-[-0.02em]">
          Blocked builders
        </h2>
        {safety.blocked.length ? (
          <ul className="divide-y divide-border/60">
            {safety.blocked.map((b) => (
              <li
                key={b.id}
                className="flex items-center justify-between gap-4 py-3"
              >
                <span>{b.name}</span>
                <button
                  disabled={busy}
                  className={button}
                  onClick={() =>
                    void change({ type: "block", id: b.id, blocked: false })
                  }
                >
                  Unblock
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted">You haven't blocked anyone.</p>
        )}
      </section>
      {warnings.length > 0 && (
        <section className={`${card} grid gap-3 p-6`}>
          <h2 className="text-[18px] font-medium tracking-[-0.02em]">
            Moderator notices
          </h2>
          {warnings.map((w) => (
            <p key={w.id} className="text-sm">
              A moderator issued a warning about your {w.kind} on{" "}
              {new Date(w.createdAt).toLocaleDateString()}.
            </p>
          ))}
        </section>
      )}
      {safety.moderator && (
        <section className={`${card} grid gap-4 p-6`}>
          <h2 className="text-[18px] font-medium tracking-[-0.02em]">
            {demo ? "Preview review queue" : "Moderator review queue"}
          </h2>
          {queue.error && !demo ? (
            <div role="alert">
              {queue.error}{" "}
              <button
                className={button}
                onClick={() => setQueueRevision((n) => n + 1)}
              >
                Try again
              </button>
            </div>
          ) : !reports ? (
            <p role="status">Loading reports…</p>
          ) : reports.length ? (
            <ul className="grid gap-4">
              {reports.map((r) => (
                <li
                  key={r.id}
                  className="grid gap-3 rounded-2xl bg-canvas/60 p-4"
                >
                  <h3 className="font-medium capitalize">Reported {r.kind}</h3>
                  <blockquote className="whitespace-pre-wrap break-words border-l-2 border-border pl-3 text-sm text-muted">
                    {r.excerpt}
                  </blockquote>
                  <p className="whitespace-pre-wrap break-words text-sm">
                    {r.reason}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      disabled={busy}
                      className={button}
                      onClick={() =>
                        void change({
                          type: "review",
                          id: r.id,
                          decision: "dismiss",
                        })
                      }
                    >
                      Dismiss
                    </button>
                    <button
                      disabled={busy}
                      className={button}
                      onClick={() =>
                        void change({
                          type: "review",
                          id: r.id,
                          decision: "warn",
                        })
                      }
                    >
                      Warn builder
                    </button>
                    {r.kind !== "profile" && (
                      <button
                        disabled={busy}
                        className={button + " text-danger-text"}
                        onClick={() => setRemoval(r.id)}
                      >
                        Remove {r.kind}
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted">
              No reports are waiting for review.
            </p>
          )}
        </section>
      )}
      <section className={`${card} grid justify-items-start gap-3 p-6`}>
        <h2 className="text-[18px] font-medium tracking-[-0.02em]">
          {demo ? "Preview data" : "Account"}
        </h2>
        <button
          className={button + " text-danger-text"}
          onClick={() => {
            setDeleting(true);
            setConfirmation("");
            setError("");
          }}
        >
          {demo ? "Erase local preview" : "Delete account"}
        </button>
      </section>
      <Modal
        open={!!removal}
        onClose={() => setRemoval(undefined)}
        title="Remove reported content?"
        icon={<PiShieldWarningDuotone size={20} />}
        tone="rose"
        description="This will permanently remove the reported item."
      >
        <div className="flex justify-end gap-3">
          <button className={button} onClick={() => setRemoval(undefined)}>
            Cancel
          </button>
          <button
            disabled={busy}
            className={button + " text-danger-text"}
            onClick={() =>
              removal &&
              void change({ type: "review", id: removal, decision: "remove" })
            }
          >
            Confirm removal
          </button>
        </div>
      </Modal>
      <Modal
        open={deleting}
        onClose={() => {
          if (!busy) setDeleting(false);
        }}
        title={demo ? "Erase local preview?" : "Delete your account?"}
        icon={<PiWarningDuotone size={20} />}
        tone="rose"
        description={
          demo
            ? "This erases the changes you made in the preview on this device."
            : "This permanently deletes your profile, posts, projects you own, and private conversations, including their messages."
        }
      >
        <form
          className="grid gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            void erase();
          }}
        >
          <label className="grid gap-2 text-sm">
            Type DELETE to confirm
            <input
              value={confirmation}
              onChange={(e) => setConfirmation(e.target.value)}
              autoComplete="off"
              className="rounded-lg bg-canvas p-3"
            />
          </label>
          {error && (
            <p role="alert" className="text-sm text-danger-text">
              {error}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              disabled={busy}
              className={button}
              onClick={() => setDeleting(false)}
            >
              Cancel
            </button>
            <button
              disabled={busy || confirmation !== "DELETE"}
              className={button + " text-danger-text"}
            >
              {demo ? "Erase preview" : "Permanently delete account"}
            </button>
          </div>
        </form>
      </Modal>
    </section>
  );
}
