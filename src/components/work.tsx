"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import {
  ArrowUpRight,
  GithubLogo,
  Globe,
  Presentation,
  Trophy,
} from "@phosphor-icons/react";
import { projects, isRealLink, type Project } from "@/lib/data";
import { PipelineDiagram, DiagramLegend } from "./pipeline-diagram";
import { scrollToId } from "@/lib/scroll";
import { cn } from "@/lib/utils";

function StatusChip({ status }: { status: Project["status"] }) {
  const building = status === "BUILDING";
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-2 rounded-full border px-2.5 py-1 text-[11.5px] font-medium",
        building
          ? "border-accent-ink/40 text-accent-ink"
          : "border-line-strong text-muted-foreground"
      )}
    >
      <span className={cn("size-1.5 rounded-full", building ? "bg-accent-ink" : "bg-muted-foreground/60")} />
      {building ? "Building" : "Completed"}
    </span>
  );
}

function ProjectLinks({ project }: { project: Project }) {
  const links = [
    isRealLink(project.links.github) && {
      href: project.links.github!,
      label: "Repository",
      icon: <GithubLogo size={16} />,
    },
    isRealLink(project.links.live) && {
      href: project.links.live!,
      label: "Live site",
      icon: <Globe size={16} />,
    },
    isRealLink(project.links.presentation) && {
      href: project.links.presentation!,
      label: "Presentation",
      icon: <Presentation size={16} />,
    },
  ].filter(Boolean) as { href: string; label: string; icon: React.ReactNode }[];

  if (links.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        {project.status === "BUILDING"
          ? "Code in active development."
          : "Materials available on request."}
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
            className="text-faint transition-transform duration-300 ease-[var(--ease-out-expo)] group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-foreground"
          />
        </a>
      ))}
    </div>
  );
}

function CaseStudy({ project }: { project: Project }) {
  const reduce = useReducedMotion();
  return (
    <motion.article
      id={`project-${project.id}`}
      aria-labelledby={`project-${project.id}-title`}
      initial={reduce ? false : { opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
      className="scroll-mt-24 border-t border-line pb-20 pt-10 first:border-t-0 first:pt-0 md:pb-28"
    >
      <header className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div className="min-w-0">
          {project.context && (
            <p className="mb-2 text-sm text-muted-foreground">{project.context}</p>
          )}
          <h3
            id={`project-${project.id}-title`}
            className="font-wide text-[clamp(2rem,4.4vw,3.25rem)] font-bold leading-[1] tracking-[-0.03em] text-foreground"
          >
            {project.title}
          </h3>
        </div>
        <StatusChip status={project.status} />
      </header>

      <p className="mt-4 max-w-[48ch] text-lg leading-snug text-foreground/85 md:text-xl">
        {project.tagline}
      </p>

      <figure className="mt-8 rounded-md border border-line bg-surface/70 p-3 sm:p-4 md:p-5">
        <PipelineDiagram diagram={project.diagram} label={project.title} />
        <figcaption className="mt-4 border-t border-line pt-4 text-[13.5px] font-medium text-foreground">
          {project.diagram.caption}
        </figcaption>
      </figure>

      <div className="mt-9 grid gap-10 md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] md:gap-12">
        <div className="space-y-5">
          <p className="max-w-[62ch] text-[15.5px] leading-relaxed text-muted-foreground">
            {project.description}
          </p>

          {project.achievement && (
            <div className="flex gap-3.5 rounded-md border border-accent-ink/30 bg-accent/[0.06] p-4">
              <Trophy size={20} weight="duotone" className="mt-0.5 shrink-0 text-accent-ink" />
              <p className="text-[14.5px] leading-relaxed text-foreground">
                {project.achievement}
              </p>
            </div>
          )}

          {project.team && (
            <p className="text-sm text-muted-foreground">
              Built with {project.team.filter((t) => t !== "Jatin Kukreja").join(", ")} as team{" "}
              <span className="text-foreground">{project.teamName}</span>
              {project.problemStatement && <> on {project.problemStatement}</>}.
            </p>
          )}
        </div>

        <dl className="space-y-7">
          <div>
            <dt className="mb-3 text-[13px] font-medium text-foreground">Built with</dt>
            <dd className="flex flex-wrap gap-x-1 gap-y-1.5 font-mono text-[12px] text-muted-foreground">
              {project.techStack.map((t, i) => (
                <span key={t}>
                  {t}
                  {i < project.techStack.length - 1 && <span className="px-1 text-faint">/</span>}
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
        </dl>
      </div>
    </motion.article>
  );
}

export function Work() {
  const [active, setActive] = useState(projects[0].id);

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) setActive(e.target.id.replace("project-", ""));
        });
      },
      { rootMargin: "-35% 0px -60% 0px" }
    );
    projects.forEach((p) => {
      const el = document.getElementById(`project-${p.id}`);
      if (el) io.observe(el);
    });
    return () => io.disconnect();
  }, []);

  return (
    <section id="work" aria-labelledby="work-title" className="relative scroll-mt-16">
      {/* Kept for old #projects links */}
      <span id="projects" className="absolute -top-16" aria-hidden />
      <div className="mx-auto max-w-[1320px] px-5 pt-24 sm:px-8 md:pt-36">
        <div className="max-w-[44rem]">
          <h2
            id="work-title"
            className="font-wide text-[clamp(2.4rem,5.6vw,4.25rem)] font-bold leading-[0.98] tracking-[-0.035em] text-foreground"
          >
            Selected work
          </h2>
          <p className="mt-5 max-w-[52ch] text-lg leading-relaxed text-muted-foreground">
            Four systems built on one idea: let models handle the fuzzy part, and make the part
            that matters verifiable.
          </p>
          <div className="mt-8">
            <DiagramLegend />
          </div>
        </div>

        <div className="mt-16 grid gap-10 lg:mt-20 lg:grid-cols-[200px_minmax(0,1fr)] lg:gap-16 xl:grid-cols-[240px_minmax(0,1fr)]">
          <nav aria-label="Projects" className="hidden lg:block">
            <ol className="sticky top-28 space-y-1">
              {projects.map((p) => {
                const isActive = active === p.id;
                return (
                  <li key={p.id}>
                    <a
                      href={`#project-${p.id}`}
                      onClick={(e) => {
                        e.preventDefault();
                        scrollToId(`project-${p.id}`);
                      }}
                      aria-current={isActive ? "true" : undefined}
                      className={cn(
                        "group flex items-center gap-3 rounded-md py-2 pr-2 text-[14px] transition-colors duration-300",
                        isActive ? "text-foreground" : "text-faint hover:text-muted-foreground"
                      )}
                    >
                      <span
                        className={cn(
                          "h-px bg-current transition-[width] duration-500 ease-[var(--ease-out-expo)]",
                          isActive ? "w-8 bg-accent-ink" : "w-4"
                        )}
                      />
                      <span className="font-medium">{p.title}</span>
                    </a>
                  </li>
                );
              })}
            </ol>
          </nav>

          <div>
            {projects.map((p) => (
              <CaseStudy key={p.id} project={p} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
