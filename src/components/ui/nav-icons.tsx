/**
 * BuildWithMe's own navigation icons: monochrome duotone drawn in
 * currentColor, so they take the colour of the row they sit in. The second
 * tone is the same colour at lower opacity. They size with font-size (1em).
 */
import type { ReactNode } from "react";

export type NavIconProps = { className?: string };

const soft = { fill: "currentColor", opacity: 0.32 } as const;
const solid = { fill: "currentColor" } as const;

function Svg({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="1em"
      height="1em"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

/** A stream of updates: one post in front, two behind. */
export function FeedIcon({ className }: NavIconProps) {
  return (
    <Svg className={className}>
      <rect x="3" y="3" width="18" height="8" rx="2.6" {...solid} />
      <rect x="3" y="13" width="18" height="3.4" rx="1.7" {...soft} />
      <rect x="3" y="18.4" width="12" height="2.8" rx="1.4" {...soft} />
    </Svg>
  );
}

export function HomeIcon({ className }: NavIconProps) {
  return (
    <Svg className={className}>
      <path
        d="M3.6 10.3 11 4.2a1.6 1.6 0 0 1 2 0l7.4 6.1c.4.3.6.8.6 1.3V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7.4c0-.5.2-1 .6-1.3z"
        {...soft}
      />
      <path
        d="M12 2.9c.5 0 1 .2 1.4.5l8.2 6.8a.9.9 0 0 1-1.2 1.4L12 4.7l-8.4 6.9a.9.9 0 0 1-1.2-1.4l8.2-6.8c.4-.3.9-.5 1.4-.5z"
        {...solid}
      />
      <rect x="9.5" y="14" width="5" height="7" rx="1.5" {...solid} />
    </Svg>
  );
}

export function ProjectsIcon({ className }: NavIconProps) {
  return (
    <Svg className={className}>
      <rect x="3" y="3" width="8" height="8" rx="2.6" {...solid} />
      <rect x="13" y="3" width="8" height="8" rx="4" {...soft} />
      <rect x="3" y="13" width="8" height="8" rx="2.6" {...soft} />
      <rect x="13" y="13" width="8" height="8" rx="2.6" {...solid} />
    </Svg>
  );
}

export function BuildersIcon({ className }: NavIconProps) {
  return (
    <Svg className={className}>
      <circle cx="17" cy="8.8" r="2.7" {...soft} />
      <path
        d="M15.4 14.5c.5-.2 1-.3 1.6-.3 2.6 0 4.4 2 4.6 4.9a.8.8 0 0 1-.8.9h-3.5c-.1-2.2-.7-4.1-1.9-5.5z"
        {...soft}
      />
      <circle cx="9" cy="8" r="3.5" {...solid} />
      <path
        d="M2.5 19.6C3 15.9 5.6 13.5 9 13.5s6 2.4 6.5 6.1a.8.8 0 0 1-.8.9H3.3a.8.8 0 0 1-.8-.9z"
        {...solid}
      />
    </Svg>
  );
}

export function MessagesIcon({ className }: NavIconProps) {
  return (
    <Svg className={className}>
      <path
        d="M5 3.5h14A2.5 2.5 0 0 1 21.5 6v9a2.5 2.5 0 0 1-2.5 2.5h-6.6l-4.6 3.6c-.5.4-1.3 0-1.3-.6v-3H5A2.5 2.5 0 0 1 2.5 15V6A2.5 2.5 0 0 1 5 3.5z"
        {...soft}
      />
      <circle cx="8" cy="10.5" r="1.35" {...solid} />
      <circle cx="12" cy="10.5" r="1.35" {...solid} />
      <circle cx="16" cy="10.5" r="1.35" {...solid} />
    </Svg>
  );
}

export function SavedIcon({ className }: NavIconProps) {
  return (
    <Svg className={className}>
      <path
        d="M6.5 2.5h11A2.5 2.5 0 0 1 20 5v15.4c0 .8-.9 1.3-1.6.8L12 17l-6.4 4.2c-.7.5-1.6 0-1.6-.8V5a2.5 2.5 0 0 1 2.5-2.5z"
        {...soft}
      />
      <path d="M8 2.5h8v6.2l-4-2.4-4 2.4z" {...solid} />
    </Svg>
  );
}

export function ShipIcon({ className }: NavIconProps) {
  return (
    <Svg className={className}>
      <path
        d="M6 3.5h11.2c.8 0 1.2.9.7 1.5l-2.4 3 2.4 3c.5.6.1 1.5-.7 1.5H6z"
        {...soft}
      />
      <rect x="4.5" y="2.5" width="2.6" height="19" rx="1.3" {...solid} />
    </Svg>
  );
}

/** Two speech cards trading places: give a review, get a review. */
export function SwapIcon({ className }: NavIconProps) {
  return (
    <Svg className={className}>
      <rect x="2.5" y="3" width="12" height="10" rx="3" {...soft} />
      <path
        d="M12.5 11h6a3 3 0 0 1 3 3v3.5a3 3 0 0 1-3 3h-3.2l-2.6 2.1c-.4.3-.9 0-.9-.4V20.5a3 3 0 0 1-2.3-2.9V14a3 3 0 0 1 3-3z"
        {...solid}
      />
    </Svg>
  );
}

export function TogetherIcon({ className }: NavIconProps) {
  return (
    <Svg className={className}>
      <path
        d="M6.5 2.5h1.6a3 3 0 0 1 3 3v6.2c0 .4.3.8.8.8h6.1a3 3 0 0 1 3 3v2a3 3 0 0 1-3 3H6.5a3 3 0 0 1-3-3v-12a3 3 0 0 1 3-3z"
        {...soft}
      />
      <rect x="13" y="2.5" width="8" height="8" rx="3" {...solid} />
    </Svg>
  );
}

/** A toolbox: the lid in the solid tone over a soft body. */
export function ToolsIcon({ className }: NavIconProps) {
  return (
    <Svg className={className}>
      <rect x="2.5" y="8" width="19" height="13" rx="3" {...soft} />
      <path
        d="M8.5 8V5.5a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2V8h-2V5.5h-3V8z"
        {...solid}
      />
      <rect x="2.5" y="11.5" width="19" height="2.6" {...solid} />
    </Svg>
  );
}
