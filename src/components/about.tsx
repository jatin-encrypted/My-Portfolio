import { experience, leadership } from "@/lib/data";
import { AsciiPortrait } from "./ascii-portrait";
import { Reveal } from "./reveal";
import { HorizontalReveal } from "./horizontal-reveal";

const timeline = [
  ...experience.map((e) => ({
    title: e.organization,
    role: e.role,
    detail: e.subtitle,
    period: e.period,
  })),
  ...leadership.map((l) => ({
    title: l.role,
    role: "Campus leadership",
    detail: null as string | null,
    period: l.period,
  })),
];

export function About() {
  return (
    <section id="about" aria-labelledby="about-title" className="scroll-mt-16 border-t border-line">
      <div className="mx-auto grid max-w-[1320px] gap-12 px-5 py-24 sm:px-8 md:py-36 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-20">
        <Reveal className="mx-auto w-full max-w-[420px] lg:sticky lg:top-28 lg:mx-0 lg:self-start">
          <AsciiPortrait />
        </Reveal>

        <div>
          <h2
            id="about-title"
            className="font-wide text-[clamp(2.4rem,5.6vw,4.25rem)] font-bold leading-[0.98] tracking-[-0.035em] text-foreground"
          >
            About
          </h2>

          <HorizontalReveal
            className="mt-8 max-w-[34ch] text-[clamp(1.45rem,2.5vw,2.15rem)] font-medium leading-[1.28] tracking-[-0.015em] text-muted-foreground"
            segments={[
              { text: "I'm a developer working across " },
              { text: "AI agents", strong: true },
              { text: ", " },
              { text: "Web3 infrastructure", strong: true },
              { text: " and " },
              { text: "secure systems", strong: true },
              {
                text: ". The problem I keep coming back to: letting probabilistic LLM reasoning act in the real world while deterministic rules stay in charge, so every action can be audited.",
              },
            ]}
          />

          <Reveal className="mt-8 space-y-5 text-[clamp(1.05rem,1.45vw,1.25rem)] leading-[1.6] text-muted-foreground">
            <p>
              That has meant provably fair game loops on Monad, merchant-side commerce passports that
              let AI buyers transact through MCP, privacy-policy scoring where every finding must quote
              the policy word for word, a hackathon bug hunter that only reports what replays, privacy
              models where AI only ever sees aggregates, and validating super-resolution diffusion
              pipelines for satellite imagery.
            </p>
            <p>I like solving system bottlenecks from first principles, and I value reproducible depth over hype.</p>
          </Reveal>

          <div id="experience" className="mt-16 scroll-mt-28">
            <h3 className="text-[13px] font-medium text-foreground">Experience and leadership</h3>
            <ul className="mt-4 border-t border-line">
              {timeline.map((item) => (
                <li
                  key={item.title}
                  className="grid gap-x-6 gap-y-1 border-b border-line py-5 sm:grid-cols-[minmax(0,1fr)_auto]"
                >
                  <div>
                    <p className="text-[17px] font-semibold tracking-[-0.01em] text-foreground">{item.title}</p>
                    <p className="mt-1 text-[14.5px] text-muted-foreground">
                      {item.role}
                      {item.detail && <span className="text-faint">, {item.detail}</span>}
                    </p>
                  </div>
                  <p className="tabular font-mono text-[12.5px] text-muted-foreground sm:pt-1.5">{item.period}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
