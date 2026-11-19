"use client";

import { useSyncExternalStore } from "react";
import { useTheme } from "next-themes";
import { Moon, Sun } from "@phosphor-icons/react";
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
      {isDark ? <Sun size={17} weight="regular" /> : <Moon size={17} weight="regular" />}
    </button>
  );
}
