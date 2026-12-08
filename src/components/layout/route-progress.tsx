"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

/**
 * A thin clay bar across the top of the window while a page loads. It starts
 * when the router begins a navigation (see instrumentation-client.ts), creeps
 * towards the end, and finishes the moment the new path renders.
 */
export function RouteProgress() {
  const pathname = usePathname();
  // null: hidden. 0 to 1: how far along the bar is.
  const [progress, setProgress] = useState<number | null>(null);
  const current = useRef(pathname);
  const loading = useRef(false);
  const timers = useRef({ trickle: 0, giveUp: 0 });

  useEffect(() => {
    const stop = () => {
      window.clearInterval(timers.current.trickle);
      window.clearTimeout(timers.current.giveUp);
    };
    const onStart = (event: Event) => {
      let next: string;
      try {
        next = new URL((event as CustomEvent<string>).detail, location.href)
          .pathname;
      } catch {
        return;
      }
      // Same page (a hash or a filter change): nothing to wait for.
      if (next === current.current) return;
      stop();
      loading.current = true;
      setProgress(0.08);
      // Fast at first, then slower and slower, never quite reaching the end.
      timers.current.trickle = window.setInterval(
        () =>
          setProgress((p) =>
            p === null || p >= 1 ? p : p + (0.92 - p) * 0.09,
          ),
        180,
      );
      // Never hang: finish quietly after a long wait.
      timers.current.giveUp = window.setTimeout(() => {
        stop();
        loading.current = false;
        setProgress(1);
      }, 12000);
    };
    window.addEventListener("buildwithme:navigate", onStart);
    return () => {
      window.removeEventListener("buildwithme:navigate", onStart);
      stop();
    };
  }, []);

  // The new page rendered: run to the end, then fade out.
  useEffect(() => {
    current.current = pathname;
    if (!loading.current) return;
    loading.current = false;
    window.clearInterval(timers.current.trickle);
    window.clearTimeout(timers.current.giveUp);
    setProgress(1);
  }, [pathname]);

  useEffect(() => {
    if (progress !== 1) return;
    const t = window.setTimeout(() => setProgress(null), 500);
    return () => window.clearTimeout(t);
  }, [progress]);

  if (progress === null) return null;
  const done = progress >= 1;
  return (
    <div
      role="progressbar"
      aria-label="Loading page"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(progress * 100)}
      className={`pointer-events-none fixed inset-x-0 top-0 z-[200] transition-opacity duration-300 ${
        done ? "opacity-0 delay-200" : "opacity-100"
      }`}
    >
      <div
        className="h-[3px] origin-left rounded-r-full bg-brand transition-transform duration-200 ease-out"
        style={{ transform: `scaleX(${progress})` }}
      />
    </div>
  );
}
