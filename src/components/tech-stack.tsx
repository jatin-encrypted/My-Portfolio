import { PatchBay } from "./patch-bay";

export function TechStack() {
  return (
    <section id="stack" aria-labelledby="stack-title" className="scroll-mt-16 border-t border-line">
      <div className="mx-auto max-w-[1320px] px-5 py-24 sm:px-8 md:py-36">
        <div className="max-w-[46rem]">
          <h2
            id="stack-title"
            className="font-wide text-[clamp(2.4rem,5.6vw,4.25rem)] font-bold leading-[0.98] tracking-[-0.035em] text-foreground"
          >
            Stack
          </h2>
          <p className="mt-5 max-w-[56ch] text-lg leading-relaxed text-muted-foreground">
            Every tool I work with, patched into the projects above that used it. Unplugged sockets are
            tools I use outside them.
          </p>
        </div>

        <div className="mt-14 md:mt-16">
          <PatchBay />
        </div>
      </div>
    </section>
  );
}
