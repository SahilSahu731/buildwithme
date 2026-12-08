"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { PiCheck, PiPlus, PiSlidersHorizontal } from "react-icons/pi";
import { useCommunity } from "@/components/providers/community-provider";
import { useWorkspace } from "@/components/providers/workspace-provider";
import { Modal } from "@/components/ui/modal";
import { matchingSchema } from "@/lib/community";
import { supabaseConfigured } from "@/lib/env";
import { PiUsersThreeDuotone } from "react-icons/pi";

export const quietButton =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-surface px-3.5 py-2 text-sm font-medium text-text shadow-card transition-colors hover:bg-surface-raised hover:text-ink disabled:opacity-50";
export const primaryButton =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-medium text-primary-ink hover:bg-primary-hover disabled:opacity-50";
const inputClass =
  "mt-2 w-full rounded-xl bg-surface-raised px-4 py-2.5 text-base text-ink transition-colors";
export function FollowButton({
  kind,
  id,
  preview,
}: {
  preview?: boolean;
  kind: "builder" | "project";
  id: string;
}) {
  const { community, ready, change, error, refresh } = useCommunity();
  const { data, demo, loading, me, notify } = useWorkspace();
  const path = usePathname();
  const [busy, setBusy] = useState(false);
  const active =
    community[kind === "builder" ? "builders" : "projects"].includes(id);
  if (kind === "builder" && id === me.id) return null;
  // A real public permalink can be visited by a signed-out guest in preview mode.
  const needsLogin =
    demo &&
    !preview &&
    supabaseConfigured &&
    !(kind === "builder" ? data.profiles : data.projects).some(
      (record) => record.id === id,
    ) &&
    /^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(id);
  const label = active ? `Following ${kind}` : `Follow ${kind}`;
  if (needsLogin && !loading)
    return (
      <Link
        className={quietButton}
        href={`/login?next=${encodeURIComponent(path || "/")}`}
      >
        <PiPlus />
        {label}
      </Link>
    );
  if (!ready && error)
    return (
      <button className={quietButton} onClick={refresh}>
        Retry follow controls
      </button>
    );
  return (
    <button
      className={quietButton}
      type="button"
      aria-pressed={active}
      disabled={!ready || busy || loading}
      onClick={async () => {
        setBusy(true);
        const ok = await change({ action: "follow", kind, id, value: !active });
        setBusy(false);
        if (!ok) notify("Couldn't change this follow. Try again.");
      }}
    >
      {active ? <PiCheck /> : <PiPlus />}
      {label}
    </button>
  );
}
export function MatchingSetup({ compact = false }: { compact?: boolean }) {
  const { me } = useWorkspace();
  const { community, ready, change } = useCommunity();
  const prefs = community.preferences[me.id];
  const [open, setOpen] = useState(false);
  return (
    <>
      {compact ? (
        <button
          className={quietButton}
          onClick={() => setOpen(true)}
          disabled={!ready}
        >
          <PiSlidersHorizontal />
          Matching preferences
        </button>
      ) : (
        <section className="mb-6 flex flex-wrap items-center justify-between gap-4 spotlight rounded-2xl bg-surface shadow-card p-5">
          <div>
            <h2 className="text-lg font-medium tracking-normal">
              {prefs
                ? prefs.available
                  ? "Your matching profile is live"
                  : "Your matching profile is paused"
                : "Find someone with the skills you need"}
            </h2>
            <p className="mt-1 text-sm text-muted">
              {prefs
                ? `${prefs.offers.join(", ")} · ${prefs.hours} hours per week`
                : "Tell builders what you bring and who you want to meet."}
            </p>
          </div>
          <button
            className={quietButton}
            disabled={!ready}
            onClick={() => setOpen(true)}
          >
            <PiSlidersHorizontal />
            {prefs ? "Edit preferences" : "Set up matching"}
          </button>
        </section>
      )}
      {open && <MatchingForm onClose={() => setOpen(false)} onSave={change} />}
    </>
  );
}
function MatchingForm({
  onClose,
  onSave,
}: {
  onClose: () => void;
  onSave: ReturnType<typeof useCommunity>["change"];
}) {
  const { me } = useWorkspace();
  const { community, error } = useCommunity();
  const prior = community.preferences[me.id];
  const [step, setStep] = useState(0),
    [offers, setOffers] = useState((prior?.offers ?? me.skills).join(", ")),
    [wants, setWants] = useState((prior?.wants ?? me.lookingFor).join(", "));
  const [hours, setHours] = useState(prior?.hours.toString() ?? ""),
    [timezone, setTimezone] = useState(
      prior?.timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone ?? "",
    ),
    [available, setAvailable] = useState(prior?.available ?? false),
    [busy, setBusy] = useState(false),
    [issue, setIssue] = useState("");
  const list = (value: string) => [
    ...new Set(
      value
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
    ),
  ];
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setIssue("");
    const data = {
      offers: list(offers),
      wants: list(wants),
      hours: Number(hours),
      timezone,
      available,
    };
    if (
      !matchingSchema.shape.offers.safeParse(data.offers).success ||
      !matchingSchema.shape.wants.safeParse(data.wants).success
    ) {
      setIssue("Enter 1–10 skills per field, up to 60 characters each.");
      return;
    }
    if (step === 0) {
      setStep(1);
      return;
    }
    if (!matchingSchema.safeParse(data).success) {
      setIssue(
        "Choose 1–80 hours per week and a time zone of up to 80 characters.",
      );
      return;
    }
    setBusy(true);
    const ok = await onSave({ action: "preferences", preferences: data });
    setBusy(false);
    if (ok) onClose();
  }
  return (
    <Modal
      open
      onClose={() => {
        if (!busy) onClose();
      }}
      title={
        step === 0 ? "Build your matching profile" : "Set your availability"
      }
      icon={<PiUsersThreeDuotone size={20} />}
      tone="iris"
      description={
        step === 0
          ? "Step 1 of 2 · Skills"
          : "Step 2 of 2 · Commitment and visibility"
      }
    >
      <form key={step} onSubmit={submit} className="grid gap-5">
        {step === 0 ? (
          <>
            <label className="text-sm font-medium">
              What skills can you offer?
              <input
                autoFocus
                required
                className={inputClass}
                value={offers}
                onChange={(e) => setOffers(e.target.value)}
                placeholder="Product design, React"
                maxLength={620}
              />
            </label>
            <label className="text-sm font-medium">
              Which skills would complement yours?
              <input
                required
                className={inputClass}
                value={wants}
                onChange={(e) => setWants(e.target.value)}
                placeholder="Marketing, engineering"
                maxLength={620}
              />
              <small className="mt-2 block text-muted">
                Separate skills with commas.
              </small>
            </label>
          </>
        ) : (
          <>
            <label className="text-sm font-medium">
              Hours available per week
              <input
                autoFocus
                required
                type="number"
                min={1}
                max={80}
                className={inputClass}
                value={hours}
                onChange={(e) => setHours(e.target.value)}
              />
            </label>
            <label className="text-sm font-medium">
              Time zone (optional)
              <input
                className={inputClass}
                maxLength={80}
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                placeholder="Asia/Kolkata"
              />
            </label>
            <label className="flex items-start gap-3 spotlight rounded-2xl bg-surface shadow-card p-4 text-sm">
              <input
                type="checkbox"
                checked={available}
                onChange={(e) => setAvailable(e.target.checked)}
                className="mt-1 accent-brand"
              />
              <span>
                <strong className="block">Show me in cofounder matches</strong>
                <span className="text-muted">
                  Other signed-in builders can see these skills and
                  availability. You can pause matching anytime.
                </span>
              </span>
            </label>
          </>
        )}
        {(issue || error) && (
          <p role="alert" className="text-sm text-danger-text">
            {issue || error}
          </p>
        )}
        <div className="flex justify-end gap-2">
          <button
            type="button"
            className={quietButton}
            disabled={busy}
            onClick={() => (step === 0 ? onClose() : setStep(0))}
          >
            {step === 0 ? "Cancel" : "Back"}
          </button>
          <button className={primaryButton} disabled={busy}>
            {step === 0 ? "Continue" : busy ? "Saving…" : "Save preferences"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function FirstMatchingInvitation() {
  const { demo, loading, me } = useWorkspace();
  const { community, ready } = useCommunity();
  const key = `buildwithme:matching-invitation:${me.id}`;
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (demo || loading) {
      setVisible(false);
      return;
    }
    try {
      setVisible(localStorage.getItem(key) !== "dismissed");
    } catch {
      setVisible(true);
    }
  }, [demo, loading, key]);
  if (!visible || !ready || community.preferences[me.id]) return null;
  return (
    <div className="my-5">
      <MatchingSetup />
      <button
        className="-mt-4 ml-auto block min-h-9 px-3 text-xs text-muted underline"
        onClick={() => {
          setVisible(false);
          try {
            localStorage.setItem(key, "dismissed");
          } catch {
            /* Keep this visit dismissed. */
          }
        }}
      >
        Maybe later
      </button>
    </div>
  );
}
