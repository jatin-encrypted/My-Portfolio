"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";
import type { DiagramRole, ProjectDiagram } from "@/lib/data";
import { cn } from "@/lib/utils";

const ROLE_LABEL: Record<DiagramRole, string> = {
  input: "Input",
  model: "Model",
  rule: "Rule",
  exec: "Execute",
  output: "Output",
};

const STEP_MS = 620;
/** Extra steps held at the end of a run before the signal restarts. */
const HOLD_STEPS = 4;

/**
 * A pipeline drawn as real UI: a signal walks node to node, lighting each
 * stage as it passes. Runs only while on screen; static under reduced motion.
 */
export function PipelineDiagram({ diagram, label }: { diagram: ProjectDiagram; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const [inView, setInView] = useState(false);
  const [step, setStep] = useState(-1);
  const n = diagram.nodes.length;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), {
      threshold: 0.35,
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!inView || reduce) return;
    const id = window.setInterval(() => {
      setStep((s) => (s + 1 >= n + HOLD_STEPS ? -1 : s + 1));
    }, STEP_MS);
    return () => window.clearInterval(id);
  }, [inView, reduce, n]);

  // Reduced motion: show the whole pipeline lit, nothing moves.
  const lit = (i: number) => (reduce ? true : i <= step);
  const done = reduce || step >= n - 1;

  return (
    <div ref={ref} role="img" aria-label={`${label} pipeline: ${diagram.nodes.map((d) => d.label).join(", then ")}.`}>
      <ol className="flex flex-col lg:flex-row lg:items-stretch" aria-hidden>
        {diagram.nodes.map((node, i) => {
          const isLit = lit(i);
          const isHead = !reduce && i === step;
          return (
            <Fragment key={node.id}>
              {i > 0 && <Connector active={lit(i)} running={!reduce && i === step} />}
              <li
                data-role={node.role}
                className={cn(
                  "relative flex min-w-0 flex-1 items-center justify-between gap-3 rounded-md border bg-background px-3.5 py-2.5 transition-[border-color,background-color,box-shadow,opacity] duration-500 ease-[var(--ease-out-expo)] lg:min-h-[104px] lg:flex-col lg:items-stretch lg:py-3",
                  node.role === "model" && "border-dashed",
                  isLit ? "opacity-100" : "opacity-[0.62]",
                  isLit && node.role === "rule"
                    ? "border-accent-ink/70"
                    : isLit
                      ? "border-foreground/25"
                      : "border-line-strong",
                  isHead && "shadow-[0_0_0_3px_color-mix(in_oklab,var(--accent-ink)_18%,transparent)]",
                  done && i === n - 1 && "border-accent-ink bg-accent/[0.07]"
                )}
              >
                <span
                  className={cn(
                    "order-2 shrink-0 font-mono text-[10px] uppercase tracking-[0.08em] transition-colors duration-500 lg:order-none",
                    isLit && (node.role === "rule" || (done && i === n - 1)) ? "text-accent-ink" : "text-faint"
                  )}
                >
                  {ROLE_LABEL[node.role]}
                </span>
                <span className="flex min-w-0 flex-col max-lg:flex-row max-lg:flex-wrap max-lg:items-baseline max-lg:gap-x-2 lg:mt-4">
                  <span className="text-[13.5px] font-semibold leading-snug tracking-[-0.01em] text-foreground">
                    {node.label}
                  </span>
                  {node.detail && (
                    <span className="font-mono text-[11px] leading-snug text-muted-foreground lg:mt-0.5">
                      {node.detail}
                    </span>
                  )}
                </span>
              </li>
            </Fragment>
          );
        })}
      </ol>
    </div>
  );
}

function Connector({ active, running }: { active: boolean; running: boolean }) {
  return (
    <div className="relative flex shrink-0 items-center justify-center max-lg:h-3.5 lg:w-5" aria-hidden>
      {/* Track */}
      <span className="absolute bg-line-strong max-lg:inset-y-0 max-lg:left-[18px] max-lg:w-px lg:inset-x-0 lg:top-1/2 lg:h-px" />
      {/* Fill */}
      <span
        className={cn(
          "absolute bg-accent-ink transition-transform duration-500 ease-[var(--ease-out-expo)]",
          "max-lg:inset-y-0 max-lg:left-[18px] max-lg:w-px max-lg:origin-top lg:inset-x-0 lg:top-1/2 lg:h-px lg:origin-left",
          active ? "max-lg:scale-y-100 lg:scale-x-100" : "max-lg:scale-y-0 lg:scale-x-0"
        )}
      />
      {/* Packet */}
      {running && (
        <span className="absolute size-[5px] rounded-full bg-accent-ink shadow-[0_0_10px_2px_color-mix(in_oklab,var(--accent-ink)_55%,transparent)] max-lg:left-[16px] max-lg:animate-[packet-y_0.5s_var(--ease-out-quint)_both] lg:top-[calc(50%-2px)] lg:animate-[packet-x_0.5s_var(--ease-out-quint)_both]" />
      )}
    </div>
  );
}

export function DiagramLegend() {
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-2 text-[12px] text-muted-foreground">
      <li className="flex items-center gap-2">
        <span className="size-3 rounded-[3px] border border-dashed border-foreground/40" />
        Model (probabilistic)
      </li>
      <li className="flex items-center gap-2">
        <span className="size-3 rounded-[3px] border border-accent-ink" />
        Rule (deterministic)
      </li>
      <li className="flex items-center gap-2">
        <span className="size-3 rounded-[3px] border border-foreground/40" />
        Execution and data
      </li>
    </ul>
  );
}
