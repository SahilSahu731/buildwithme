"use client";
import { useState } from "react";
import { PiFlag as Flag } from "react-icons/pi";
import { useWorkspace } from "@/components/providers/workspace-provider";
import { Modal } from "@/components/ui/modal";
import type { ReportKind } from "@/lib/safety";
import { PiShieldWarningDuotone } from "react-icons/pi";

export function SafetyMenu({
  kind,
  targetId,
  ownerId,
}: {
  kind: ReportKind;
  targetId: string;
  ownerId: string;
}) {
  const { me, demo, loading, applySafety, notify, data } = useWorkspace();
  const [open, setOpen] = useState(false);
  const [confirmBlock, setConfirmBlock] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  if (
    loading ||
    ownerId === me.id ||
    data.safety?.blocked.some((b) => b.id === ownerId)
  )
    return null;
  const name =
    data.profiles.find((p) => p.id === ownerId)?.name || "this builder";
  const close = () => {
    setOpen(false);
    setReason("");
    setConfirmBlock(false);
  };
  async function submit(block: boolean) {
    if (busy) return;
    setBusy(true);
    const ok = await applySafety(
      block
        ? { type: "block", id: ownerId, blocked: true }
        : { type: "report", kind, id: targetId, reason },
    );
    setBusy(false);
    if (ok) {
      notify(
        block
          ? "Builder blocked"
          : demo
            ? "Report saved in the local preview review queue"
            : "Report sent for moderator review",
      );
      close();
    }
  }
  return (
    <>
      <button
        type="button"
        className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-surface-hover hover:text-ink"
        aria-label={`Report ${kind} or block builder`}
        title="Report or block"
        onClick={() => setOpen(true)}
      >
        <Flag size={17} />
      </button>
      <Modal
        open={open}
        onClose={close}
        title={confirmBlock ? "Block this builder?" : `Report ${kind}`}
        icon={<PiShieldWarningDuotone size={20} />}
        tone="rose"
        description={
          confirmBlock
            ? "You will stop seeing each other in discovery and private messages. You can unblock them in Safety settings."
            : demo
              ? "Preview reports stay on this device."
              : "Only moderators can see your report."
        }
      >
        {confirmBlock ? (
          <div className="flex justify-end gap-3">
            <button
              type="button"
              className="rounded-lg px-3 py-2 text-muted"
              onClick={() => setConfirmBlock(false)}
            >
              Go back
            </button>
            <button
              type="button"
              disabled={busy}
              className="rounded-lg bg-danger-bg px-3 py-2 text-danger-text"
              onClick={() => void submit(true)}
            >
              Confirm block
            </button>
          </div>
        ) : (
          <form
            className="grid gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              void submit(false);
            }}
          >
            <label className="grid gap-2 text-sm">
              What happened?
              <textarea
                required
                minLength={5}
                maxLength={1000}
                rows={4}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="rounded-lg bg-canvas p-3"
              />
            </label>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                className="rounded-lg px-3 py-2 text-sm text-danger-text"
                onClick={() => setConfirmBlock(true)}
              >
                Block {name}
              </button>
              <button
                type="submit"
                disabled={busy || reason.trim().length < 5}
                className="rounded-lg bg-primary px-4 py-2 text-sm text-primary-ink disabled:opacity-50"
              >
                Send report
              </button>
            </div>
          </form>
        )}
      </Modal>
    </>
  );
}
