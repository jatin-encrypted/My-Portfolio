import { ArrowDown, ArrowUpRight, FileText, GithubLogo } from "@phosphor-icons/react/ssr";
import { SignalField } from "./signal-field";
import { ScrollLink } from "./scroll-link";
import { site } from "@/lib/data";

function SplitName({ text, offset = 0 }: { text: string; offset?: number }) {
  return (
    <span className="inline-block whitespace-nowrap" aria-hidden>
      {text.split("").map((ch, i) => (
        <span key={i} className="name-letter" style={{ "--i": i + offset } as React.CSSProperties}>
          {ch}
        </span>
      ))}
    </span>
  );
}

export function Hero({ hasResume }: { hasResume: boolean }) {
  return (
    <section id="top" aria-label="Introduction" className="relative isolate min-h-[100dvh] overflow-hidden">
      <div id="top-sentinel" aria-hidden className="absolute inset-x-0 top-0 h-24" />

      <SignalField className="field-mask" />

      <div className="relative mx-auto flex min-h-[100dvh] max-w-[1320px] flex-col justify-end px-5 pb-14 pt-28 sm:px-8 md:pb-20">
        <p className="rise mb-8 inline-flex w-fit items-center gap-2.5 rounded-full border border-line-strong bg-background/60 py-1.5 pl-2.5 pr-3.5 text-[12.5px] text-muted-foreground backdrop-blur-md glass" style={{ "--d": "60ms" } as React.CSSProperties}>
          <span className="relative grid size-2 place-items-center">
            <span className="status-ping absolute inset-0 rounded-full bg-accent-ink" />
            <span className="relative size-2 rounded-full bg-accent-ink" />
          </span>
          {site.availability}
        </p>

        <h1 className="font-wide text-[clamp(3rem,8.4vw,6rem)] font-bold leading-[0.92] tracking-[-0.035em] text-foreground">
          <span className="sr-only">{site.name}</span>
          <SplitName text="Jatin" />{" "}
          <SplitName text="Kukreja" offset={6} />
        </h1>

        <p
          className="rise mt-7 max-w-[34ch] text-[clamp(1.15rem,1.9vw,1.5rem)] leading-[1.35] tracking-[-0.01em] text-muted-foreground"
          style={{ "--d": "520ms" } as React.CSSProperties}
        >
          I build AI agents, Web3 and secure systems where{" "}
          <span className="text-foreground">the model proposes and deterministic rules decide.</span>
        </p>

        <div className="rise mt-10 flex flex-wrap items-center gap-3" style={{ "--d": "680ms" } as React.CSSProperties}>
          <ScrollLink
            to="work"
            className="group inline-flex h-12 items-center gap-2.5 rounded-md bg-accent pl-5 pr-4 text-[15px] font-semibold text-accent-foreground transition-[transform,filter] duration-200 ease-[var(--ease-out-quint)] hover:brightness-105 active:scale-[0.97]"
          >
            See the work
            <ArrowDown size={16} weight="bold" className="transition-transform duration-300 ease-[var(--ease-out-expo)] group-hover:translate-y-0.5" />
          </ScrollLink>

          {hasResume ? (
            <a
              href="/resume.pdf"
              target="_blank"
              rel="noopener"
              className="group inline-flex h-12 items-center gap-2.5 rounded-md border border-line-strong bg-background/50 px-5 text-[15px] font-medium text-foreground backdrop-blur-md transition-colors duration-200 hover:border-foreground/30 active:scale-[0.97] glass"
            >
              <FileText size={17} />
              Résumé
              <ArrowUpRight size={14} className="text-muted-foreground transition-transform duration-300 ease-[var(--ease-out-expo)] group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </a>
          ) : (
            <a
              href={site.github}
              target="_blank"
              rel="noopener noreferrer"
              className="group inline-flex h-12 items-center gap-2.5 rounded-md border border-line-strong bg-background/50 px-5 text-[15px] font-medium text-foreground backdrop-blur-md transition-colors duration-200 hover:border-foreground/30 active:scale-[0.97] glass"
            >
              <GithubLogo size={17} />
              GitHub
              <ArrowUpRight size={14} className="text-muted-foreground transition-transform duration-300 ease-[var(--ease-out-expo)] group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </a>
          )}
        </div>
      </div>
    </section>
  );
}
