"use client";

import { useCallback, useSyncExternalStore } from "react";
import type { Tint } from "./tints";

/**
 * Personal interface preferences, kept on this device. One JSON record in
 * localStorage, shared across tabs, with an in-memory fallback when storage
 * is unavailable.
 */
export type Preferences = {
  /** The accent the whole app uses in place of clay. */
  accent: Tint;
  /** Calm turns off decorative motion everywhere. */
  motion: "full" | "calm";
  /** The film-grain texture over the app. */
  grain: boolean;
  /** Your bubbles' colour in chat. */
  bubble: Tint;
  wallpaper: "plain" | "dots" | "blocks" | "glow";
  chatText: "sm" | "md" | "lg";
  density: "cozy" | "compact";
  enterToSend: boolean;
  /** Conversation ids pinned to the top of the inbox. */
  pinned: string[];
  /** Conversation ids that don't count toward unread badges. */
  muted: string[];
};

export const defaultPreferences: Preferences = {
  accent: "clay",
  motion: "full",
  grain: true,
  bubble: "clay",
  wallpaper: "dots",
  chatText: "md",
  density: "cozy",
  enterToSend: true,
  pinned: [],
  muted: [],
};

const key = "buildwithme:preferences";
const event = "buildwithme:preferences-change";
let memory: Preferences = defaultPreferences;
let cache: { raw: string | null; value: Preferences } | undefined;

function read(): Preferences {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(key);
  } catch {
    return memory;
  }
  if (cache && cache.raw === raw) return cache.value;
  let value = defaultPreferences;
  try {
    const parsed = raw ? JSON.parse(raw) : {};
    if (parsed && typeof parsed === "object")
      value = { ...defaultPreferences, ...parsed };
  } catch {
    /* A corrupt record falls back to the defaults. */
  }
  cache = { raw, value };
  return value;
}

function subscribe(onChange: () => void) {
  const onStorage = (e: StorageEvent) => {
    if (e.key === key || e.key === null) onChange();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(event, onChange);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(event, onChange);
  };
}

export function setPreferences(change: Partial<Preferences>) {
  memory = { ...read(), ...change };
  try {
    window.localStorage.setItem(key, JSON.stringify(memory));
  } catch {
    /* Preferences still apply for this session. */
  }
  window.dispatchEvent(new Event(event));
}

export function usePreferences() {
  const prefs = useSyncExternalStore(subscribe, read, () => defaultPreferences);
  const set = useCallback(
    (change: Partial<Preferences>) => setPreferences(change),
    [],
  );
  return [prefs, set] as const;
}

/** Add or remove an id from one of the list preferences. */
export function toggleIn(list: string[], id: string) {
  return list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
}
