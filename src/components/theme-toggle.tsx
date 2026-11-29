"use client";

import { useId, useSyncExternalStore } from "react";
import { useTheme } from "next-themes";
import { m } from "motion/react";
import { cn } from "@/lib/utils";

const noop = () => () => {};

/** Switches theme with a circular reveal that grows out of the button. */
export function useThemeSwitch() {
  const { resolvedTheme, setTheme } = useTheme();

  const toggle = (origin?: { x: number; y: number }) => {
    const next = resolvedTheme === "dark" ? "light" : "dark";
    const doc = document as Document & {
      startViewTransition?: (cb: () => void) => unknown;
    };
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!doc.startViewTransition || reduce) {
      setTheme(next);
      return;
    }
    const root = document.documentElement;
    root.style.setProperty("--vt-x", `${origin?.x ?? window.innerWidth - 40}px`);
    root.style.setProperty("--vt-y", `${origin?.y ?? 32}px`);
    doc.startViewTransition(() => {
      // next-themes writes the class synchronously; force it so the snapshot is exact.
      root.classList.toggle("dark", next === "dark");
      root.classList.toggle("light", next === "light");
      setTheme(next);
    });
  };

  return { resolvedTheme, toggle };
}

const EASE = { ease: "easeInOut", duration: 0.35 } as const;

/**
 * Sun that eclipses into a moon: the Skiper UI 4 "classic" theme toggle
 * (after toggles.dev by Alfie Jones), wired to next-themes. It shows the
 * current theme; the label names the action.
 */
function EclipseIcon({ dark }: { dark: boolean }) {
  const clip = useId();
  return (
    <svg viewBox="0 0 32 32" aria-hidden fill="currentColor" strokeLinecap="round" className="size-[18px]">
      <clipPath id={clip}>
        <m.path
          initial={false}
          animate={{ x: dark ? -12 : 0, y: dark ? 10 : 0 }}
          transition={EASE}
          d="M0-5h30a1 1 0 0 0 9 13v24H0Z"
        />
      </clipPath>
      <g clipPath={`url(#${clip})`}>
        <m.circle initial={false} animate={{ r: dark ? 10 : 8 }} transition={EASE} cx="16" cy="16" />
        <m.g
          initial={false}
          animate={{ rotate: dark ? -100 : 0, scale: dark ? 0.5 : 1, opacity: dark ? 0 : 1 }}
          transition={EASE}
          stroke="currentColor"
          strokeWidth="1.5"
        >
          <path d="M16 5.5v-4" />
          <path d="M16 30.5v-4" />
          <path d="M1.5 16h4" />
          <path d="M26.5 16h4" />
          <path d="m23.4 8.6 2.8-2.8" />
          <path d="m5.7 26.3 2.9-2.9" />
          <path d="m5.8 5.8 2.8 2.8" />
          <path d="m23.4 23.4 2.9 2.9" />
        </m.g>
      </g>
    </svg>
  );
}

export function ThemeToggle({ className }: { className?: string }) {
  const { resolvedTheme, toggle } = useThemeSwitch();
  const mounted = useSyncExternalStore(noop, () => true, () => false);
  const isDark = mounted ? resolvedTheme === "dark" : true;

  return (
    <button
      type="button"
      onClick={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        toggle({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
      }}
      aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
      className={cn(
        "grid size-9 place-items-center rounded-md text-muted-foreground transition-colors duration-200 hover:bg-foreground/[0.06] hover:text-foreground active:scale-95",
        className
      )}
    >
      <EclipseIcon dark={isDark} />
    </button>
  );
}
