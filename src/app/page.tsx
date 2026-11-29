import { existsSync } from "node:fs";
import { join } from "node:path";
import { Navbar } from "@/components/navbar";
import { Hero } from "@/components/hero";
import { Work } from "@/components/work";
import { About } from "@/components/about";
import { TechStack } from "@/components/tech-stack";
import { Contact } from "@/components/contact";
import { Footer } from "@/components/footer";
import { CommandPaletteHost } from "@/components/command-palette-host";

// The résumé link only appears once public/resume.pdf exists.
const hasResume = existsSync(join(process.cwd(), "public", "resume.pdf"));

export default function Home() {
  return (
    <>
      <Navbar />
      <main id="main-content" className="flex-1">
        <Hero hasResume={hasResume} />
        <Work />
        <About />
        <TechStack />
        <Contact />
      </main>
      <Footer />
      <CommandPaletteHost hasResume={hasResume} />
    </>
  );
}
