"use client";
import Link from "next/link";
import {
  PiMapPin as MapPin,
  PiCaretRight as ChevronRight,
  PiUserPlus as UserPlus,
  PiCheck as Check,
  PiClock as Clock,
} from "react-icons/pi";
import { useWorkspace } from "@/components/providers/workspace-provider";
import { Avatar } from "./avatar";
import { Modal } from "./modal";
import { ProjectCover } from "./art";
import { coverTint } from "@/lib/tints";

const tones = ["violet", "mint", "peach", "blue"] as const;
/** A stable cover hue per builder. */
function profileTone(seed: string) {
  let h = 0;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) | 0;
  return tones[Math.abs(h) % tones.length];
}
import { builderHref, conversationLink } from "@/lib/community";
import {
  FollowButton,
  quietButton,
} from "@/components/features/community-controls";
import { SafetyMenu } from "@/components/features/safety-menu";
import {
  SharpEyeBadge,
  ShipGraph,
  SprintInviteButton,
  StreakBadge,
} from "@/components/features/ship-ui";
import { previewShip, shipStats } from "@/lib/ship";
import { isSharpEye, previewSwap, reputationOf } from "@/lib/swap";
import { safeUrl } from "@/lib/utils";
import type { Profile } from "@/lib/types";
export function ProfilePreview({
  profile,
  onClose,
}: {
  profile?: Profile;
  onClose: () => void;
}) {
  const { data, me, demo, requestConnection } = useWorkspace();
  const c = data.connections.find(
    (c) =>
      c.status !== "declined" &&
      ((c.senderId === me.id && c.recipientId === profile?.id) ||
        (c.recipientId === me.id && c.senderId === profile?.id)),
  );
  return (
    <Modal
      open={!!profile && !data.safety?.blocked.some((b) => b.id === profile.id)}
      onClose={onClose}
      title="Builder profile"
      hideTitle
      tone="iris"
      banner={
        profile && (
          <ProjectCover
            seed={profile.username}
            tone={coverTint[profileTone(profile.username)]}
            rows={4}
            cols={20}
            className="absolute inset-0 size-full"
          />
        )
      }
    >
      {profile && (
        <div className="[&_>_p]:text-[16px] [&_>_p]:leading-[1.8] [&_>_p]:text-text [&_h4]:text-[14px] [&_h4]:tracking-normal [&_h4]:font-medium [&_h4]:mt-6.25 [&_h4]:mx-0 [&_h4]:mb-3 max-[760px]:[&_>_p]:text-[15px]">
          <div className="relative flex items-center gap-4.5 mb-6 [&_h2]:text-[26px] [&_h2]:font-medium [&_h2]:mt-0 [&_h2]:mx-0 [&_h2]:mb-1.5 [&_p]:text-[15px] [&_p]:text-text [&_p]:mt-0 [&_p]:mx-0 [&_p]:mb-1 [&_small]:text-[13px] [&_small]:text-muted max-[760px]:[&_h2]:text-[24px]">
            <span className="rounded-full shadow-[0_0_0_5px_var(--color-surface)]">
              <Avatar profile={profile} size={76} />
            </span>
            <div>
              <h2>{profile.name}</h2>
              <p>{profile.role}</p>
              <small>@{profile.username}</small>
            </div>
          </div>
          <p>{profile.bio || "No bio yet."}</p>
          <ShipSummary userId={profile.id} />
          {profile.location && (
            <span className="flex items-center gap-1.75 text-[13px] text-muted mb-5">
              <MapPin size={15} />
              {profile.location}
            </span>
          )}
          <div className="flex gap-1.75 flex-wrap">
            {profile.skills.map((s) => (
              <span
                data-ui="badge"
                className="inline-flex items-center gap-1.25 rounded-full bg-surface-raised px-2.75 py-1 text-[12px] leading-[1.3] text-text"
                key={s}
              >
                {s}
              </span>
            ))}
          </div>
          <h4>Open to</h4>
          <div className="flex gap-1.75 flex-wrap">
            {profile.lookingFor.map((s) => (
              <span
                data-ui="badge"
                className="inline-flex items-center gap-1.25 rounded-full bg-surface-raised px-2.75 py-1 text-[12px] leading-[1.3] text-text"
                key={s}
              >
                {s}
              </span>
            ))}
          </div>
          <div className="flex items-center flex-wrap gap-2.5 mt-7.5">
            {profile.id === me.id ? (
              <Link
                data-ui="button button-primary"
                className="inline-flex items-center justify-center gap-2 min-h-9.5 py-2 px-4 rounded-lg text-[14px] font-medium leading-[1.4] whitespace-nowrap [transition:background_0.15s,color_0.15s,border-color_0.15s] bg-primary text-primary-ink enabled:hover:bg-primary-hover"
                href="/profile"
                onClick={onClose}
              >
                Your profile <ChevronRight size={16} />
              </Link>
            ) : c?.status === "accepted" ? (
              <Link
                href={conversationLink(data.conversations, me.id, profile.id)}
                onClick={onClose}
                data-ui="button button-primary"
                className="inline-flex items-center justify-center gap-2 min-h-9.5 py-2 px-4 rounded-lg text-[14px] font-medium leading-[1.4] whitespace-nowrap [transition:background_0.15s,color_0.15s,border-color_0.15s] bg-primary text-primary-ink enabled:hover:bg-primary-hover"
              >
                <Check size={16} /> Send a message
              </Link>
            ) : c ? (
              <button
                data-ui="button button-secondary"
                className="inline-flex items-center justify-center gap-2 min-h-9.5 py-2 px-4 rounded-lg text-[14px] font-medium leading-[1.4] whitespace-nowrap [transition:background_0.15s,color_0.15s,border-color_0.15s] bg-surface-raised text-ink shadow-card hover:bg-surface-hover"
                disabled
              >
                <Clock size={16} /> Request pending
              </button>
            ) : (
              <button
                data-ui="button button-primary"
                className="inline-flex items-center justify-center gap-2 min-h-9.5 py-2 px-4 rounded-lg text-[14px] font-medium leading-[1.4] whitespace-nowrap [transition:background_0.15s,color_0.15s,border-color_0.15s] bg-primary text-primary-ink enabled:hover:bg-primary-hover"
                onClick={() => void requestConnection(profile.id)}
              >
                <UserPlus size={16} /> Let's connect
              </button>
            )}
            <SprintInviteButton partner={profile} onDone={onClose} />
            <FollowButton kind="builder" id={profile.id} preview={demo} />
            <Link
              className={quietButton}
              href={builderHref(profile.username, demo)}
              onClick={onClose}
            >
              View portfolio
            </Link>
            <SafetyMenu
              kind="profile"
              targetId={profile.id}
              ownerId={profile.id}
            />
            {safeUrl(profile.website) && (
              <a
                data-ui="button button-secondary"
                className="inline-flex items-center justify-center gap-2.25 min-h-11 py-2.5 px-4.5 rounded-lg text-[14px] font-medium leading-[1.4] whitespace-nowrap [transition:background_0.15s,color_0.15s,border-color_0.15s] bg-surface text-ink enabled:hover:bg-surface-hover"
                href={safeUrl(profile.website)}
                target="_blank"
                rel="noopener noreferrer"
              >
                Website <ChevronRight size={16} />
              </a>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}

function ShipSummary({ userId }: { userId: string }) {
  const { data } = useWorkspace();
  const stats = shipStats(previewShip(data), userId);
  const rep = reputationOf(previewSwap(data), userId);
  return (
    <div className="mb-5 rounded-xl bg-canvas/50 p-4">
      <div className="mb-3 flex items-center justify-between gap-3 text-[13px]">
        <span className="text-muted">
          <strong className="font-medium text-ink tabular-nums">
            {stats.shippedTotal}
          </strong>{" "}
          shipped in 12 weeks
        </span>
        <StreakBadge count={stats.streak} size="sm" />
      </div>
      <ShipGraph userId={userId} label={false} />
      {rep.given > 0 && (
        <div className="mt-3 flex items-center justify-between gap-3 border-t border-border pt-3 text-[13px] text-muted">
          <span>
            <strong className="font-medium text-mint-text tabular-nums">
              {rep.helpful}
            </strong>{" "}
            helpful {rep.helpful === 1 ? "review" : "reviews"} given
          </span>
          {isSharpEye(rep) && <SharpEyeBadge size="sm" />}
        </div>
      )}
    </div>
  );
}
