import { ArrowDown, ArrowUpRight, FileText, GithubLogo } from "@phosphor-icons/react/ssr";
import { Oscilloscope } from "./oscilloscope";
import { ScopeTrigger } from "./scope-trigger";
import { ScrollLink } from "./scroll-link";
import { site } from "@/lib/data";

/** Fallback lettering, shown only when the oscilloscope can't run. */
function SplitName({ text, offset = 0 }: { text: string; offset?: number }) {
  return (
    <span className="inline-block whitespace-nowrap">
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
    <section
      id="top"
      aria-label="Introduction"
      data-scope-root
      className="relative isolate min-h-[100dvh] overflow-hidden"
    >
      <div id="top-sentinel" aria-hidden className="absolute inset-x-0 top-0 h-24" />

      <Oscilloscope />

      <div
        data-scope-content
        className="pointer-events-none relative mx-auto flex min-h-[100dvh] max-w-[1320px] flex-col px-5 pb-12 pt-24 sm:px-8 md:pb-14 md:pt-28"
      >
        <div className="flex flex-1 flex-col justify-center">
          <h1
            data-scope-name
            className="pointer-events-auto flex h-[clamp(9rem,44vw,12.5rem)] items-center font-wide text-[clamp(3rem,8.4vw,6rem)] font-bold leading-[0.92] tracking-[-0.035em] text-foreground sm:h-[clamp(6.5rem,11vw,10rem)]"
          >
            <span className="sr-only">{site.name}</span>
            <span aria-hidden className="scope-text">
              <SplitName text="Jatin" />{" "}
              <SplitName text="Kukreja" offset={6} />
            </span>
          </h1>

          <div className="pointer-events-auto mt-6 md:mt-8">
            <p
              className="rise inline-flex w-fit items-center gap-2.5 rounded-full border border-line-strong bg-background/60 py-1.5 pl-2.5 pr-3.5 text-[12.5px] text-muted-foreground backdrop-blur-md glass"
              style={{ "--d": "60ms" } as React.CSSProperties}
            >
              <span className="relative grid size-2 place-items-center">
                <span className="status-ping absolute inset-0 rounded-full bg-accent-ink" />
                <span className="relative size-2 rounded-full bg-accent-ink" />
              </span>
              {site.availability}
            </p>

            <p
              className="rise-soft mt-6 max-w-[36ch] text-[clamp(1.15rem,1.9vw,1.5rem)] leading-[1.35] tracking-[-0.01em] text-muted-foreground"
              style={{ "--d": "380ms" } as React.CSSProperties}
            >
              I build AI agents, Web3 and secure systems where{" "}
              <span className="text-foreground">the model proposes and deterministic rules decide.</span>
            </p>

            <div className="rise mt-8 flex flex-wrap items-center gap-3" style={{ "--d": "520ms" } as React.CSSProperties}>
              <ScrollLink
                to="work"
                className="cta-accent group inline-flex h-12 items-center gap-2.5 rounded-md bg-accent pl-5 pr-4 text-[15px] font-semibold text-accent-foreground transition-[transform,filter] duration-200 ease-[var(--ease-out-quint)] hover:brightness-105 active:scale-[0.97]"
              >
                See the work
                <ArrowDown size={16} weight="bold" className="transition-transform duration-300 ease-[var(--ease-out-expo)] group-hover:translate-y-0.5" />
              </ScrollLink>

              <a
                href={hasResume ? "/resume.pdf" : site.github}
                target="_blank"
                rel={hasResume ? "noopener" : "noopener noreferrer"}
                className="group inline-flex h-12 items-center gap-2.5 rounded-md border border-line-strong bg-background/50 px-5 text-[15px] font-medium text-foreground backdrop-blur-md transition-colors duration-200 hover:border-foreground/30 active:scale-[0.97] glass"
              >
                {hasResume ? <FileText size={17} /> : <GithubLogo size={17} />}
                {hasResume ? "Résumé" : "GitHub"}
                <ArrowUpRight size={14} className="text-muted-foreground transition-transform duration-300 ease-[var(--ease-out-expo)] group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </a>
            </div>
          </div>
        </div>

        <div
          data-scope-wave
          className="scope-fade relative mt-14 h-[clamp(84px,13vh,136px)] md:mt-16"
          style={{ "--d": "700ms" } as React.CSSProperties}
        >
          <ScopeTrigger />
        </div>
      </div>
    </section>
  );
}
