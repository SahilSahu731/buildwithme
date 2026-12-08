"use client";

import { useEffect, useState } from "react";
import { LogoSpinner } from "./brand";

/** Small truths about building, shown while a page loads. */
const lines = [
  "Small and shipped beats big and someday.",
  "Say it Monday. Prove it Sunday.",
  "Somebody here has hit the same wall.",
  "Proof of work, not posts.",
  "The best cofounder test is shipping together.",
];

/**
 * The spinning mark with a rotating line under it. `full` fills the window
 * (first load); otherwise it fills the content area inside the app shell.
 */
export function LoadingScreen({ full = false }: { full?: boolean }) {
  // Start on a fixed line so server and client render the same thing.
  const [index, setIndex] = useState(0);
  useEffect(() => {
    const t = window.setInterval(
      () => setIndex((i) => (i + 1) % lines.length),
      2200,
    );
    return () => window.clearInterval(t);
  }, []);

  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex flex-col items-center justify-center gap-7 px-6 text-center ${
        full ? "min-h-svh" : "min-h-[60svh]"
      }`}
    >
      <LogoSpinner size={full ? 64 : 52} />
      <span className="sr-only">Loading</span>
      <p
        key={index}
        aria-hidden="true"
        className="m-0 h-6 animate-[rise_0.5s_var(--ease-out-expo)_both] text-[15px] text-muted motion-reduce:animate-none"
      >
        {lines[index]}
      </p>
    </div>
  );
}
