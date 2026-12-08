"use client";

import { useEffect, useRef, useState, type RefObject } from "react";

type Box = { top: number; left: number; width: number; height: number };

/**
 * A highlight that glides to whichever child of `container` matches
 * `selector` (the current tab or nav row). The container must be positioned.
 * It follows attribute changes and resizes, so it stays put through route
 * changes and sidebar collapse.
 */
export function SlidingIndicator({
  container,
  selector,
  className = "",
}: {
  container: RefObject<HTMLElement | null>;
  selector: string;
  className?: string;
}) {
  const [box, setBox] = useState<Box>();
  const ready = useRef(false);
  const [animate, setAnimate] = useState(false);

  // A passive effect: parent refs are attached by the time it runs.
  useEffect(() => {
    const root = container.current;
    if (!root) return;
    let frame = 0;
    const measure = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const target = root.querySelector<HTMLElement>(selector);
        if (!target) return setBox(undefined);
        const a = root.getBoundingClientRect();
        const b = target.getBoundingClientRect();
        setBox({
          top: b.top - a.top + root.scrollTop,
          left: b.left - a.left + root.scrollLeft,
          width: b.width,
          height: b.height,
        });
        // Place it once without motion, then animate every move after that.
        if (!ready.current) {
          ready.current = true;
          requestAnimationFrame(() => setAnimate(true));
        }
      });
    };
    measure();
    const mutations = new MutationObserver(measure);
    mutations.observe(root, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ["aria-current", "aria-selected", "aria-pressed"],
    });
    // Older browsers and test DOMs lack ResizeObserver; fall back to window resizes.
    const sizes =
      typeof ResizeObserver === "undefined"
        ? undefined
        : new ResizeObserver(measure);
    sizes?.observe(root);
    window.addEventListener("resize", measure);
    return () => {
      cancelAnimationFrame(frame);
      mutations.disconnect();
      sizes?.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [container, selector]);

  if (!box) return null;
  return (
    <span
      aria-hidden="true"
      style={{
        transform: `translate(${box.left}px, ${box.top}px)`,
        width: box.width,
        height: box.height,
      }}
      className={`pointer-events-none absolute left-0 top-0 ${animate ? "transition-[transform,width,height] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none" : ""} ${className}`}
    />
  );
}
