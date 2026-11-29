"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Dialog } from "radix-ui";
import { AnimatePresence, m, useReducedMotion } from "motion/react";
import {
  ArrowSquareOut,
  ArrowRight,
  Copy,
  FileText,
  GithubLogo,
  LinkedinLogo,
  MagnifyingGlass,
  MoonStars,
  XLogo,
  Check,
} from "@phosphor-icons/react";
import { site, socialLinks, projects } from "@/lib/data";
import { scrollToId } from "@/lib/scroll";
import { useThemeSwitch } from "./theme-toggle";
import { openProject } from "./work";
import { SmoothInput } from "./smooth-field";

import { OPEN_PALETTE_EVENT } from "@/lib/palette";

type Item = {
  id: string;
  group: "Navigate" | "Projects" | "Actions" | "Elsewhere";
  label: string;
  hint?: string;
  keywords?: string;
  icon: React.ReactNode;
  run: () => void | "keep-open";
};

function score(item: Item, q: string) {
  if (!q) return 1;
  const hay = `${item.label} ${item.keywords ?? ""} ${item.group}`.toLowerCase();
  const needle = q.toLowerCase().trim();
  if (hay.startsWith(needle)) return 3;
  if (hay.includes(needle)) return 2;
  // Loose subsequence match: "gh" finds "GitHub".
  let i = 0;
  for (const ch of hay) if (ch === needle[i]) i++;
  return i === needle.length ? 1 : 0;
}

export function CommandPalette({ hasResume, initialOpen = false }: { hasResume: boolean; initialOpen?: boolean }) {
  const [open, setOpen] = useState(initialOpen);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [copied, setCopied] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { toggle } = useThemeSwitch();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    const onOpen = () => setOpen(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener(OPEN_PALETTE_EVENT, onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(OPEN_PALETTE_EVENT, onOpen);
    };
  }, []);

  const go = useCallback((id: string) => {
    setOpen(false);
    // Let the dialog release scroll lock before scrolling.
    requestAnimationFrame(() => requestAnimationFrame(() => scrollToId(id)));
  }, []);

  const items = useMemo<Item[]>(() => {
    const external = (href: string) => () => {
      window.open(href, "_blank", "noopener,noreferrer");
    };
    const iconFor = (name: string) =>
      name === "GitHub" ? (
        <GithubLogo size={16} />
      ) : name === "LinkedIn" ? (
        <LinkedinLogo size={16} />
      ) : (
        <XLogo size={16} />
      );

    const list: Item[] = [
      { id: "nav-work", group: "Navigate", label: "Selected work", keywords: "projects", icon: <ArrowRight size={16} />, run: () => go("work") },
      { id: "nav-about", group: "Navigate", label: "About", keywords: "experience background bio", icon: <ArrowRight size={16} />, run: () => go("about") },
      { id: "nav-stack", group: "Navigate", label: "Stack", keywords: "skills technologies tools", icon: <ArrowRight size={16} />, run: () => go("stack") },
      { id: "nav-contact", group: "Navigate", label: "Contact", keywords: "email hire message", icon: <ArrowRight size={16} />, run: () => go("contact") },
      ...projects.map<Item>((p) => ({
        id: `project-${p.id}`,
        group: "Projects",
        label: p.title,
        hint: p.tagline,
        keywords: p.techStack.join(" "),
        icon: <ArrowRight size={16} />,
        run: () => {
          setOpen(false);
          // Let the dialog release scroll lock, then open the case file.
          requestAnimationFrame(() => requestAnimationFrame(() => openProject(p.id)));
        },
      })),
      {
        id: "copy-email",
        group: "Actions",
        label: copied ? "Email copied" : "Copy email address",
        hint: site.email,
        keywords: "mail contact",
        icon: copied ? <Check size={16} /> : <Copy size={16} />,
        run: () => {
          navigator.clipboard?.writeText(site.email).then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 1600);
          });
          return "keep-open";
        },
      },
      ...(hasResume
        ? [
            {
              id: "resume",
              group: "Actions" as const,
              label: "Open résumé",
              hint: "PDF",
              keywords: "cv resume",
              icon: <FileText size={16} />,
              run: external("/resume.pdf"),
            },
          ]
        : []),
      {
        id: "theme",
        group: "Actions",
        label: "Toggle theme",
        keywords: "dark light mode",
        icon: <MoonStars size={16} />,
        run: () => {
          toggle();
          return "keep-open";
        },
      },
      ...socialLinks
        .filter((s) => s.href.startsWith("http"))
        .map<Item>((s) => ({
          id: `social-${s.name}`,
          group: "Elsewhere",
          label: s.name,
          hint: s.href.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, ""),
          icon: iconFor(s.name),
          run: external(s.href),
        })),
    ];
    return list;
  }, [copied, go, hasResume, toggle]);

  const filtered = useMemo(
    () =>
      items
        .map((item) => ({ item, s: score(item, query) }))
        .filter((x) => x.s > 0)
        .sort((a, b) => b.s - a.s)
        .map((x) => x.item),
    [items, query]
  );

  const groups = useMemo(() => {
    const order: Item["group"][] = ["Navigate", "Projects", "Actions", "Elsewhere"];
    return order
      .map((g) => ({ g, items: filtered.filter((i) => i.group === g) }))
      .filter((x) => x.items.length);
  }, [filtered]);

  const flat = groups.flatMap((g) => g.items);
  const activeIndex = Math.min(active, Math.max(flat.length - 1, 0));

  const runItem = (item: Item | undefined) => {
    if (!item) return;
    const result = item.run();
    if (result !== "keep-open") setOpen(false);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((activeIndex + 1) % Math.max(flat.length, 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((activeIndex - 1 + flat.length) % Math.max(flat.length, 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      runItem(flat[activeIndex]);
    }
  };

  useEffect(() => {
    listRef.current
      ?.querySelector(`[data-index="${activeIndex}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [activeIndex]);

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (!o) {
          setQuery("");
          setActive(0);
        }
      }}
    >
      <AnimatePresence>
        {open && (
          <Dialog.Portal forceMount>
            <Dialog.Overlay asChild forceMount>
              <m.div
                className="fixed inset-0 z-[70] bg-background/60 backdrop-blur-sm glass"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.18 }}
              />
            </Dialog.Overlay>
            <Dialog.Content
              asChild
              forceMount
              aria-describedby={undefined}
              onKeyDown={onKeyDown}
            >
              <m.div
                className="fixed left-1/2 top-[14vh] z-[71] w-[min(560px,calc(100vw-2rem))] -translate-x-1/2 overflow-hidden rounded-md border border-line-strong bg-surface shadow-[0_24px_80px_-12px_rgb(0_0_0/0.45)] outline-none"
                initial={reduce ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.98, filter: "blur(4px)" }}
                animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
                exit={reduce ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.985, filter: "blur(2px)" }}
                transition={{ type: "spring", duration: 0.32, bounce: 0 }}
              >
                <Dialog.Title className="sr-only">Command menu</Dialog.Title>
                <div className="flex items-center gap-3 border-b border-line px-4">
                  <MagnifyingGlass size={17} className="shrink-0 text-muted-foreground" />
                  <SmoothInput
                    wrapperClassName="min-w-0 flex-1"
                    autoFocus
                    value={query}
                    onChange={(e) => {
                      setQuery(e.target.value);
                      setActive(0);
                    }}
                    placeholder="Search sections, projects, actions"
                    aria-label="Search commands"
                    role="combobox"
                    aria-expanded="true"
                    aria-controls="palette-list"
                    aria-activedescendant={flat[activeIndex] ? `palette-${flat[activeIndex].id}` : undefined}
                    className="h-13 w-full bg-transparent text-[15px] text-foreground outline-none placeholder:text-faint"
                  />
                  <kbd className="hidden shrink-0 rounded-sm border border-line-strong px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground sm:block">
                    ESC
                  </kbd>
                </div>

                <div
                  ref={listRef}
                  id="palette-list"
                  role="listbox"
                  className="max-h-[min(420px,60vh)] overflow-y-auto overscroll-contain p-2"
                  data-lenis-prevent
                >
                  {flat.length === 0 && (
                    <p className="px-3 py-10 text-center text-sm text-muted-foreground">
                      Nothing matches &ldquo;{query}&rdquo;. Try &ldquo;email&rdquo; or a project name.
                    </p>
                  )}
                  {groups.map(({ g, items: groupItems }) => (
                    <div key={g} role="group" aria-label={g} className="pb-1">
                      <div className="px-3 pb-1 pt-2.5 text-[11px] font-medium text-faint">{g}</div>
                      {groupItems.map((item) => {
                        const index = flat.indexOf(item);
                        const isActive = index === activeIndex;
                        return (
                          <div
                            key={item.id}
                            id={`palette-${item.id}`}
                            role="option"
                            aria-selected={isActive}
                            data-index={index}
                            onMouseMove={() => setActive(index)}
                            onClick={() => runItem(item)}
                            className="relative flex cursor-pointer items-center gap-3 rounded-[4px] px-3 py-2.5 text-sm"
                          >
                            {isActive && (
                              <m.span
                                layoutId="palette-active"
                                className="absolute inset-0 rounded-[4px] bg-foreground/[0.06]"
                                transition={{ type: "spring", duration: 0.25, bounce: 0 }}
                              />
                            )}
                            <span className={`relative ${isActive ? "text-accent-ink" : "text-muted-foreground"}`}>
                              {item.icon}
                            </span>
                            <span className="relative font-medium text-foreground">{item.label}</span>
                            {item.hint && (
                              <span className="relative ml-auto truncate pl-4 text-xs text-muted-foreground">
                                {item.hint}
                              </span>
                            )}
                            {item.group === "Elsewhere" && (
                              <ArrowSquareOut size={13} className="relative shrink-0 text-faint" />
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ))}
                </div>

                <div className="flex items-center gap-4 border-t border-line px-4 py-2.5 font-mono text-[10px] text-faint">
                  <span><kbd>↑↓</kbd> move</span>
                  <span><kbd>↵</kbd> select</span>
                  <span className="ml-auto"><kbd>⌘K</kbd> toggle</span>
                </div>
              </m.div>
            </Dialog.Content>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  );
}
