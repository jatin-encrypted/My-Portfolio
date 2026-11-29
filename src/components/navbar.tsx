"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { AnimatePresence, m } from "motion/react";
import { Command, List, X } from "@phosphor-icons/react";
import { ThemeToggle } from "./theme-toggle";
import { openCommandPalette } from "@/lib/palette";
import { scrollToId } from "@/lib/scroll";
import { cn } from "@/lib/utils";

const noop = () => () => {};

/** Letters roll out and back in from the centre on hover (Skiper UI 58 pattern, CSS-only). */
function RollText({ text }: { text: string }) {
  const mid = (text.length - 1) / 2;
  const letters = (cls: string) => (
    <span aria-hidden className={cn("block", cls)}>
      {text.split("").map((ch, i) => (
        <span key={i} className="roll-ch" style={{ "--d": `${Math.round(Math.abs(i - mid) * 28)}ms` } as React.CSSProperties}>
          {ch}
        </span>
      ))}
    </span>
  );
  return (
    <span className="relative block overflow-hidden leading-[1.3]">
      <span className="sr-only">{text}</span>
      {letters("roll-out")}
      <span className="absolute inset-0">{letters("roll-in")}</span>
    </span>
  );
}

const NAV_LINKS = [
  { name: "Work", id: "work" },
  { name: "About", id: "about" },
  { name: "Stack", id: "stack" },
  { name: "Contact", id: "contact" },
];

export function Navbar() {
  const [active, setActive] = useState<string>("top");
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const isMac = useSyncExternalStore(
    noop,
    () => /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent),
    () => true
  );

  useEffect(() => {
    const sentinel = document.getElementById("top-sentinel");
    const topObserver = new IntersectionObserver(([entry]) =>
      setScrolled(!entry.isIntersecting)
    );
    if (sentinel) topObserver.observe(sentinel);

    const sectionObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActive(entry.target.id);
        });
      },
      { rootMargin: "-40% 0px -55% 0px" }
    );
    ["top", ...NAV_LINKS.map((l) => l.id)].forEach((id) => {
      const el = document.getElementById(id);
      if (el) sectionObserver.observe(el);
    });

    return () => {
      topObserver.disconnect();
      sectionObserver.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  const go = (id: string) => {
    setMenuOpen(false);
    scrollToId(id);
  };

  return (
    <header className="fixed inset-x-0 top-0 z-50">
      {/* Progressive blur (Skiper UI 41 pattern): heavy at the top edge, gone by the nav's foot. */}
      <div
        aria-hidden
        className={cn(
          "progressive-blur pointer-events-none absolute inset-x-0 top-0 h-28 transition-opacity duration-500",
          scrolled && !menuOpen ? "opacity-100" : "opacity-0"
        )}
      >
        <div className="backdrop-blur-[1.5px]" />
        <div className="backdrop-blur-[5px]" />
        <div className="backdrop-blur-md" />
        <div />
      </div>
      {menuOpen && <div aria-hidden className="glass absolute inset-0 border-b border-line bg-background/90 backdrop-blur-xl" />}
      <nav
        aria-label="Main"
        className="relative mx-auto flex h-16 max-w-[1320px] items-center justify-between gap-6 px-5 sm:px-8"
      >
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            go("top");
          }}
          className="group flex items-center gap-2.5 rounded-md text-sm font-semibold tracking-tight text-foreground"
        >
          <span
            aria-hidden
            className="grid size-7 place-items-center rounded-[5px] bg-foreground font-wide text-[11px] font-bold text-background transition-transform duration-300 ease-[var(--ease-out-expo)] group-hover:-rotate-6"
          >
            JK
          </span>
          <span className="hidden sm:inline">Jatin Kukreja</span>
          <span className="sr-only sm:hidden">Jatin Kukreja</span>
          <span className="sr-only">, back to top</span>
        </a>

        <div className="hidden items-center gap-1 md:flex">
          {NAV_LINKS.map((link) => {
            const isActive = active === link.id;
            return (
              <a
                key={link.id}
                href={`#${link.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  go(link.id);
                }}
                aria-current={isActive ? "location" : undefined}
                className={cn(
                  "group relative rounded-md px-3.5 py-2 text-[13px] font-medium transition-colors duration-200",
                  isActive ? "text-foreground" : "text-muted-foreground hover:text-foreground"
                )}
              >
                <RollText text={link.name} />
                {isActive && (
                  <m.span
                    layoutId="nav-active"
                    className="absolute inset-x-3.5 -bottom-[1px] h-px bg-accent-ink"
                    transition={{ type: "spring", duration: 0.4, bounce: 0 }}
                  />
                )}
              </a>
            );
          })}
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={openCommandPalette}
            className="hidden h-9 items-center gap-2 rounded-md border border-line-strong px-2.5 text-[12px] text-muted-foreground transition-colors duration-200 hover:border-foreground/25 hover:text-foreground sm:flex"
            aria-keyshortcuts="Meta+K Control+K"
          >
            <span>Search</span>
            <kbd aria-hidden className="flex items-center gap-0.5 rounded-[3px] bg-foreground/[0.07] px-1.5 py-0.5 font-mono text-[10px]">
              {isMac ? <Command size={10} weight="bold" /> : "Ctrl "}K
            </kbd>
          </button>
          <ThemeToggle />
          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            className="grid size-9 place-items-center rounded-md text-foreground hover:bg-foreground/[0.06] md:hidden"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
          >
            {menuOpen ? <X size={18} /> : <List size={18} />}
          </button>
        </div>
      </nav>

      <AnimatePresence>
        {menuOpen && (
          <m.div
            id="mobile-menu"
            initial={{ opacity: 0, clipPath: "inset(0 0 100% 0)" }}
            animate={{ opacity: 1, clipPath: "inset(0 0 0% 0)" }}
            exit={{ opacity: 0, clipPath: "inset(0 0 100% 0)" }}
            transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
            className="glass relative border-b border-line bg-background/95 backdrop-blur-xl md:hidden"
          >
            <div className="flex flex-col px-5 pb-6 pt-2">
              {NAV_LINKS.map((link, i) => (
                <m.a
                  key={link.id}
                  href={`#${link.id}`}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.04 + i * 0.04, duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                  onClick={(e) => {
                    e.preventDefault();
                    go(link.id);
                  }}
                  className={cn(
                    "border-b border-line py-4 font-wide text-2xl font-semibold tracking-tight",
                    active === link.id ? "text-accent-ink" : "text-foreground"
                  )}
                >
                  {link.name}
                </m.a>
              ))}
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  openCommandPalette();
                }}
                className="mt-5 flex h-11 items-center justify-center gap-2 rounded-md border border-line-strong text-sm text-muted-foreground"
              >
                Search and quick actions
              </button>
            </div>
          </m.div>
        )}
      </AnimatePresence>
    </header>
  );
}
