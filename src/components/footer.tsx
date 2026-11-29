import { ArrowUp } from "@phosphor-icons/react/ssr";
import { site } from "@/lib/data";
import { ScrollLink } from "./scroll-link";

export function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex max-w-[1320px] flex-col gap-6 px-5 py-10 text-[13px] text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <p>
          &copy; {year} {site.name}. Designed and built by hand. Some interactions adapted from{" "}
          <a
            href="https://skiper-ui.com"
            target="_blank"
            rel="noopener noreferrer"
            className="text-foreground underline decoration-line-strong underline-offset-4 transition-colors hover:decoration-accent-ink"
          >
            Skiper UI
          </a>
          .
        </p>
        <div className="flex items-center gap-6">
          <p className="hidden md:block">
            Press <kbd className="rounded-[3px] border border-line-strong px-1.5 py-0.5 font-mono text-[11px]">⌘K</kbd> to jump anywhere
          </p>
          <ScrollLink
            to="top"
            className="group inline-flex items-center gap-1.5 text-foreground transition-colors hover:text-accent-ink"
          >
            Back to top
            <ArrowUp size={13} className="transition-transform duration-300 ease-[var(--ease-out-expo)] group-hover:-translate-y-0.5" />
          </ScrollLink>
        </div>
      </div>
    </footer>
  );
}
