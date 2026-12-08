"use client";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import { useWorkspace } from "./workspace-provider";
import {
  communitySchema,
  emptyCommunity,
  previewCommunity,
  updateCommunity,
  type Community,
  type CommunityAction,
  type MatchingPreferences,
} from "@/lib/community";
import type { Profile } from "@/lib/types";
import { demoProfiles } from "@/lib/demo-data";

const previewKey = "buildwithme:discovery:preview:v1";
type SelectedBuilder = { profile: Profile; preferences?: MatchingPreferences };
type CommunityContext = {
  community: Community;
  ready: boolean;
  error: string;
  refresh: () => void;
  change: (
    action: CommunityAction,
    builder?: SelectedBuilder,
  ) => Promise<boolean>;
};
const Context = createContext<CommunityContext | null>(null);
export function CommunityProvider({ children }: { children: React.ReactNode }) {
  const { me, demo, loading } = useWorkspace();
  const [community, setCommunity] = useState<Community>(emptyCommunity);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);
  const sequence = useRef(0);
  const state = useRef(community);
  const writes = useRef(Promise.resolve(false));
  useEffect(() => {
    const n = ++sequence.current;
    setReady(false);
    setError("");
    setCommunity(emptyCommunity);
    if (loading) return;
    function publish(next: Community) {
      if (n === sequence.current) {
        state.current = next;
        setCommunity(next);
        setReady(true);
      }
    }
    function preview() {
      const seed = previewCommunity(demoProfiles, me.id);
      try {
        const saved = communitySchema.safeParse(
          JSON.parse(localStorage.getItem(previewKey) || "null"),
        );
        publish(saved.success ? saved.data : seed);
      } catch {
        publish(seed);
      }
    }
    const reset = () => {
      try {
        localStorage.removeItem(previewKey);
      } catch {
        /* Session-only preview. */
      }
      publish(previewCommunity(demoProfiles, me.id));
    };
    const sync = (event: StorageEvent) => {
      if (event.key === previewKey || !event.key) preview();
    };
    if (demo) {
      preview();
      window.addEventListener("storage", sync);
      window.addEventListener("buildwithme:reset-preview", reset);
    } else {
      void (async () => {
        try {
          const response = await fetch("/api/community", { cache: "no-store" });
          if (!response.ok) throw new Error();
          publish(communitySchema.parse(await response.json()));
        } catch {
          if (n === sequence.current)
            setError("Couldn’t load discovery preferences.");
        }
      })();
    }
    return () => {
      sequence.current++;
      window.removeEventListener("storage", sync);
      window.removeEventListener("buildwithme:reset-preview", reset);
    };
  }, [demo, loading, me.id, revision]);
  function change(action: CommunityAction, builder?: SelectedBuilder) {
    if (!ready || loading) return Promise.resolve(false);
    const n = sequence.current;
    async function apply() {
      if (sequence.current !== n) return false;
      try {
        if (!demo) {
          const response = await fetch("/api/community", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(action),
          });
          if (!response.ok) throw new Error((await response.json()).error);
        }
        if (sequence.current !== n) return false;
        const next = updateCommunity(state.current, me.id, action);
        if (
          action.action === "select" &&
          action.value &&
          builder &&
          builder.profile.id === action.id
        ) {
          next.profiles = [
            ...next.profiles.filter((p) => p.id !== action.id),
            builder.profile,
          ];
          if (builder.preferences)
            next.preferences = {
              ...next.preferences,
              [action.id]: builder.preferences,
            };
        }
        if (demo) {
          try {
            localStorage.setItem(previewKey, JSON.stringify(next));
          } catch {
            /* Session-only preview. */
          }
        }
        state.current = next;
        setCommunity(next);
        setError("");
        return true;
      } catch (e) {
        if (sequence.current === n)
          setError(
            e instanceof Error && e.message
              ? e.message
              : "Couldn't save. Please try again.",
          );
        return false;
      }
    }
    const result = writes.current.then(apply, apply);
    writes.current = result;
    return result;
  }
  return (
    <Context.Provider
      value={{
        community,
        ready,
        error,
        refresh: () => setRevision((v) => v + 1),
        change,
      }}
    >
      {children}
    </Context.Provider>
  );
}
export function useCommunity() {
  const context = useContext(Context);
  if (!context) throw new Error("Discovery controls require CommunityProvider");
  return context;
}
