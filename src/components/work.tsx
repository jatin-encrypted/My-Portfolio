"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, LayoutGroup, MotionConfig, m } from "motion/react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  GithubLogo,
  Globe,
} from "@phosphor-icons/react";
import { projects, isRealLink, type Project } from "@/lib/data";
import { PipelineDiagram, DiagramLegend } from "./pipeline-diagram";
import { scrollToId } from "@/lib/scroll";
import { useMediaQuery } from "@/lib/use-media-query";
import { cn } from "@/lib/utils";

/*
 * Work, as an index that opens into case files (the Skiper UI 80 "Projects
 * Showcase" pattern, rebuilt for this site). Hovering a name swaps the live
 * pipeline preview; opening one morphs the name into the case-file title and
 * the preview into the full pipeline figure.
 */

const OPEN_PROJECT_EVENT = "jk:open-project";

/** Opens a project's case file from anywhere on the page (⌘K, links). */
export function openProject(id: string) {
  window.dispatchEvent(new CustomEvent<string>(OPEN_PROJECT_EVENT, { detail: id }));
}

const EASE = [0.16, 1, 0.3, 1] as const;
const COUNT_WORDS: Record<number, string> = { 4: "Four", 5: "Five", 6: "Six", 7: "Seven", 8: "Eight", 9: "Nine" };
const MORPH = { type: "spring", duration: 0.75, bounce: 0.1 } as const;

function StatusChip({ status }: { status: Project["status"] }) {
  const building = status === "BUILDING";
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-2 rounded-full border px-2.5 py-1 text-[11.5px] font-medium",
        building ? "border-accent-ink/40 text-accent-ink" : "border-line-strong text-muted-foreground"
      )}
    >
      <span className={cn("size-1.5 rounded-full", building ? "bg-accent-ink" : "bg-muted-foreground/60")} />
      {building ? "Building" : "Completed"}
    </span>
  );
}

function ProjectLinks({ project }: { project: Project }) {
  const links = [
    isRealLink(project.links.github) && { href: project.links.github!, label: "Repository", icon: <GithubLogo size={16} /> },
    isRealLink(project.links.live) && { href: project.links.live!, label: "Live site", icon: <Globe size={16} /> },
  ].filter(Boolean) as { href: string; label: string; icon: React.ReactNode }[];

  if (links.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        {project.status === "BUILDING" ? "Code in active development." : "Materials available on request."}
      </p>
    );
  }

  return (
    <div className="flex flex-wrap gap-2">
      {links.map((l) => (
        <a
          key={l.label}
          href={l.href}
          target="_blank"
          rel="noopener noreferrer"
          className="group inline-flex h-10 items-center gap-2 rounded-md border border-line-strong px-3.5 text-[13.5px] font-medium text-foreground transition-colors duration-200 hover:border-foreground/30 hover:bg-foreground/[0.03] active:scale-[0.98]"
        >
          <span className="text-muted-foreground transition-colors group-hover:text-foreground">{l.icon}</span>
          {l.label}
          <ArrowUpRight
            size={13}
            className="text-faint transition-transform duration-300 ease-[var(--ease-out-expo)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-foreground"
          />
        </a>
      ))}
    </div>
  );
}

/** The live preview pinned beside the index: what the system does, at a glance. */
function Plate({ project }: { project: Project }) {
  return (
    <div className="p-5">
      <div className="flex items-center justify-between gap-4">
        <span className="text-[13px] font-semibold text-foreground">{project.title}</span>
        <StatusChip status={project.status} />
      </div>
      {project.context && <p className="mt-1 text-[12.5px] text-muted-foreground">{project.context}</p>}
      <div className="mt-5">
        <PipelineDiagram diagram={project.diagram} label={project.title} compact />
      </div>
      <p className="mt-5 border-t border-line pt-4 text-[14.5px] font-medium leading-snug text-foreground">
        {project.diagram.caption}
      </p>
    </div>
  );
}

function Index({
  hovered,
  onHover,
  onOpen,
}: {
  hovered: string;
  onHover: (id: string) => void;
  onOpen: (id: string) => void;
}) {
  const current = projects.find((p) => p.id === hovered) ?? projects[0];
  const wide = useMediaQuery("(min-width: 1024px)");
  return (
    <div className="grid gap-12 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-16">
      <ul aria-label="Projects" className="group/list border-t border-line">
        {projects.map((p) => (
          <li key={p.id} className="border-b border-line">
            <a
              id={`row-${p.id}`}
              href={`#project-${p.id}`}
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey) return;
                e.preventDefault();
                onOpen(p.id);
              }}
              onPointerEnter={() => onHover(p.id)}
              onFocus={() => onHover(p.id)}
              className="group/row grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 gap-y-2 rounded-md py-6 outline-offset-4 transition-opacity duration-300 ease-[var(--ease-out-quint)] group-hover/list:opacity-40 hover:opacity-100! focus-visible:opacity-100! md:py-8"
            >
              <span className="flex min-w-0 items-center gap-4">
                <m.h3
                  layoutId={`title-${p.id}`}
                  transition={MORPH}
                  className="inline-block font-wide text-[clamp(2rem,3.9vw,3.6rem)] font-bold leading-[0.98] tracking-[-0.035em] text-foreground"
                >
                  {p.title}
                </m.h3>
                <span
                  aria-hidden
                  className="size-2.5 shrink-0 scale-0 rounded-full bg-accent-ink transition-transform duration-300 ease-[var(--ease-out-expo)] group-hover/row:scale-100 group-focus-visible/row:scale-100"
                />
              </span>
              <span className="flex items-center gap-3">
                <span className="hidden sm:inline-flex">
                  <StatusChip status={p.status} />
                </span>
                <ArrowRight
                  size={20}
                  className="text-faint transition-[transform,color] duration-300 ease-[var(--ease-out-expo)] group-hover/row:translate-x-1 group-hover/row:text-foreground"
                />
              </span>
              <span className="col-span-2 max-w-[56ch] text-[15px] leading-snug text-muted-foreground md:text-base">
                {p.context ? <span className="text-foreground/80">{p.context}. </span> : null}
                {p.tagline}
              </span>
            </a>
          </li>
        ))}
      </ul>

      {wide && (
      <div>
        <div className="sticky top-28">
          <m.div
            layoutId="work-plate"
            transition={MORPH}
            className="paper overflow-hidden rounded-md border border-line-strong bg-surface"
            style={{ borderRadius: 6 }}
          >
            <AnimatePresence mode="popLayout" initial={false}>
              <m.div
                key={current.id}
                initial={{ opacity: 0, y: 10, filter: "blur(4px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                exit={{ opacity: 0, y: -10, filter: "blur(4px)" }}
                transition={{ duration: 0.35, ease: EASE }}
              >
                <Plate project={current} />
              </m.div>
            </AnimatePresence>
          </m.div>
          <p className="mt-4 text-[13px] text-muted-foreground">
            Hover a project for its pipeline. Open it for the full case file.
          </p>
        </div>
      </div>
      )}
    </div>
  );
}

function CaseFile({
  project,
  onClose,
  onOpen,
}: {
  project: Project;
  onClose: () => void;
  onOpen: (id: string) => void;
}) {
  const i = projects.findIndex((p) => p.id === project.id);
  const prev = projects[(i - 1 + projects.length) % projects.length];
  const next = projects[(i + 1) % projects.length];
  const rise = (d: number) => ({
    initial: { opacity: 0, y: 16 },
    animate: { opacity: 1, y: 0, transition: { duration: 0.6, ease: EASE, delay: d } },
    exit: { opacity: 0, transition: { duration: 0.15 } },
  });

  return (
    <article id={`project-${project.id}`} aria-labelledby={`project-${project.id}-title`} className="scroll-mt-24">
      <m.div {...rise(0.05)} className="flex flex-wrap items-center justify-between gap-3 border-y border-line py-3">
        <button
          type="button"
          onClick={onClose}
          className="group inline-flex h-10 items-center gap-2 rounded-md pr-3 text-[13.5px] font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft size={16} className="transition-transform duration-300 ease-[var(--ease-out-expo)] group-hover:-translate-x-0.5" />
          All projects
        </button>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onOpen(prev.id)}
            aria-label={`Previous project: ${prev.title}`}
            className="grid size-10 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-foreground/[0.05] hover:text-foreground"
          >
            <ArrowLeft size={16} />
          </button>
          <span className="tabular px-1 font-mono text-[12px] text-faint">
            {i + 1} of {projects.length}
          </span>
          <button
            type="button"
            onClick={() => onOpen(next.id)}
            className="group inline-flex h-10 items-center gap-2 rounded-md px-3 text-[13.5px] font-medium text-muted-foreground transition-colors hover:bg-foreground/[0.05] hover:text-foreground"
          >
            <span className="hidden sm:inline">{next.title}</span>
            <ArrowRight size={16} className="transition-transform duration-300 ease-[var(--ease-out-expo)] group-hover:translate-x-0.5" />
          </button>
        </div>
      </m.div>

      <AnimatePresence mode="popLayout" initial={false}>
        <m.div key={project.id} exit={{ opacity: 0, transition: { duration: 0.18 } }}>
          <header className="mt-10 flex flex-wrap items-end justify-between gap-x-8 gap-y-4 md:mt-14">
            <m.h3
              id={`project-${project.id}-title`}
              tabIndex={-1}
              layoutId={`title-${project.id}`}
              transition={MORPH}
              className="font-wide text-[clamp(2.6rem,7.4vw,6rem)] font-bold leading-[0.95] tracking-[-0.04em] text-foreground outline-none"
            >
              {project.title}
            </m.h3>
            <m.div {...rise(0.18)} className="pb-2">
              <StatusChip status={project.status} />
            </m.div>
          </header>

          <m.p {...rise(0.22)} className="mt-5 max-w-[52ch] text-lg leading-snug text-foreground/85 md:text-xl">
            {project.tagline}
            {project.context && <span className="mt-1 block text-[15px] text-muted-foreground">{project.context}</span>}
          </m.p>

          <m.figure
            layoutId="work-plate"
            transition={MORPH}
            className="paper mt-8 overflow-hidden rounded-md border border-line-strong bg-surface p-3 sm:p-4 md:p-5"
            style={{ borderRadius: 6 }}
          >
            <m.div {...rise(0.3)}>
              <PipelineDiagram diagram={project.diagram} label={project.title} />
              <figcaption className="mt-4 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-3 border-t border-line pt-4">
                <span className="text-[13.5px] font-medium text-foreground">{project.diagram.caption}</span>
                <DiagramLegend />
              </figcaption>
            </m.div>
          </m.figure>

          <div className="mt-10 grid gap-10 md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] md:gap-12">
            <m.div {...rise(0.38)}>
              <p className="max-w-[62ch] text-[15.5px] leading-relaxed text-muted-foreground">{project.description}</p>
            </m.div>

            <m.dl {...rise(0.46)} className="space-y-7">
              <div>
                <dt className="mb-3 text-[13px] font-medium text-foreground">Built with</dt>
                <dd className="flex flex-wrap gap-x-1 gap-y-1.5 font-mono text-[12px] text-muted-foreground">
                  {project.techStack.map((t, k) => (
                    <span key={t}>
                      {t}
                      {k < project.techStack.length - 1 && <span className="px-1 text-faint">/</span>}
                    </span>
                  ))}
                </dd>
              </div>
              <div>
                <dt className="sr-only">Links</dt>
                <dd>
                  <ProjectLinks project={project} />
                </dd>
              </div>
            </m.dl>
          </div>
        </m.div>
      </AnimatePresence>
    </article>
  );
}

export function Work() {
  const [open, setOpen] = useState<string | null>(null);
  const [hovered, setHovered] = useState(projects[0].id);
  const stageRef = useRef<HTMLDivElement>(null);
  const returnTo = useRef<string | null>(null);
  const openRef = useRef<string | null>(null);

  const openCase = useCallback((id: string) => {
    if (!projects.some((p) => p.id === id)) return;
    setHovered(id);
    setOpen(id);
    returnTo.current = id;
    history.replaceState(null, "", `#project-${id}`);
  }, []);

  const close = useCallback(() => {
    setOpen(null);
    history.replaceState(null, "", "#work");
  }, []);

  // Keep the case file in view when it opens.
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || !open) return;
    const top = stage.getBoundingClientRect().top;
    if (top < 0 || top > window.innerHeight * 0.6) scrollToId("work-stage", { updateHash: false });
  }, [open]);

  // Once the outgoing view has left, hand focus to what replaced it.
  const settle = useCallback(() => {
    const current = openRef.current;
    if (current) {
      document.getElementById(`project-${current}-title`)?.focus({ preventScroll: true });
      return;
    }
    const id = returnTo.current;
    const row = id ? document.getElementById(`row-${id}`) : null;
    if (!row) return;
    row.focus({ preventScroll: true });
    const r = row.getBoundingClientRect();
    if (r.top < 0 || r.bottom > window.innerHeight) scrollToId(`row-${id}`, { updateHash: false });
  }, []);

  // Deep links, ⌘K and Escape.
  useEffect(() => {
    openRef.current = open;
  }, [open]);
  useEffect(() => {
    const fromHash = () => {
      const match = location.hash.match(/^#project-([\w-]+)$/);
      if (match) openCase(match[1]);
    };
    const onOpen = (e: Event) => openCase((e as CustomEvent<string>).detail);
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || !openRef.current) return;
      if (document.querySelector("[role='dialog'][data-state='open']")) return;
      close();
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    window.addEventListener(OPEN_PROJECT_EVENT, onOpen);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("hashchange", fromHash);
      window.removeEventListener(OPEN_PROJECT_EVENT, onOpen);
      window.removeEventListener("keydown", onKey);
    };
  }, [openCase, close]);

  const project = open ? projects.find((p) => p.id === open) : null;

  return (
    <section id="work" aria-labelledby="work-title" className="relative scroll-mt-16">
      {/* Kept for old #projects links */}
      <span id="projects" className="absolute -top-16" aria-hidden />
      <div className="mx-auto max-w-[1320px] px-5 pb-24 pt-24 sm:px-8 md:pb-36 md:pt-36">
        <div className="max-w-[44rem]">
          <h2
            id="work-title"
            className="font-wide text-[clamp(2.4rem,5.6vw,4.25rem)] font-bold leading-[0.98] tracking-[-0.035em] text-foreground"
          >
            Selected work
          </h2>
          <p className="mt-5 max-w-[52ch] text-lg leading-relaxed text-muted-foreground">
            {COUNT_WORDS[projects.length] ?? projects.length} projects, one idea: let models handle the fuzzy part,
            and make the part that matters verifiable.
          </p>
        </div>

        <div id="work-stage" ref={stageRef} className="relative mt-14 scroll-mt-24 md:mt-20">
          <MotionConfig reducedMotion="user">
            <LayoutGroup id="work">
              <AnimatePresence mode="popLayout" initial={false} onExitComplete={settle}>
                {project ? (
                  <m.div key="case" exit={{ opacity: 0, transition: { duration: 0.18 } }}>
                    <CaseFile project={project} onClose={close} onOpen={openCase} />
                  </m.div>
                ) : (
                  <m.div
                    key="index"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1, transition: { duration: 0.4, ease: EASE } }}
                    exit={{ opacity: 0, transition: { duration: 0.2 } }}
                  >
                    <Index hovered={hovered} onHover={setHovered} onOpen={openCase} />
                  </m.div>
                )}
              </AnimatePresence>
            </LayoutGroup>
          </MotionConfig>
        </div>
      </div>
    </section>
  );
}
