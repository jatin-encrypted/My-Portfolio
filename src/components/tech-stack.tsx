import {
  Database,
  Hammer,
  HardHat,
  Hash,
  Key,
  Lightning,
  Password,
  UsersThree,
} from "@phosphor-icons/react/ssr";
import { techStackCategories } from "@/lib/data";
import { Reveal } from "./reveal";

/** Brand marks from Simple Icons (CC0), stored in /public/logos. */
const LOGOS: Record<string, string> = {
  Python: "python",
  TypeScript: "typescript",
  "JavaScript (ES6+)": "javascript",
  Solidity: "solidity",
  "HTML/CSS": "html5",
  React: "react",
  "React Native": "react",
  FastAPI: "fastapi",
  Streamlit: "streamlit",
  Tailwind: "tailwindcss",
  Vite: "vite",
  "ethers.js": "ethers",
  SQLAlchemy: "sqlalchemy",
  Pydantic: "pydantic",
  "scikit-learn": "scikitlearn",
  "Firebase Auth": "firebase",
  JWT: "jsonwebtokens",
  SQLite: "sqlite",
  PostgreSQL: "postgresql",
  "Gemini API": "googlegemini",
  "Vertex AI": "googlecloud",
  "HuggingFace Transformers": "huggingface",
  PyTorch: "pytorch",
  Git: "git",
  GitHub: "github",
  Docker: "docker",
  "EAS Build": "expo",
};

/** Concepts without a brand mark get a drawn icon instead. */
const ICONS: Record<string, React.ReactNode> = {
  SQL: <Database size={18} />,
  RBAC: <UsersThree size={18} />,
  Bcrypt: <Password size={18} />,
  "RSA-256": <Key size={18} />,
  "SHA-256": <Hash size={18} />,
  Groq: <Lightning size={18} />,
  Hardhat: <HardHat size={18} />,
  Foundry: <Hammer size={18} />,
};

const LABELS: Record<string, string> = {
  "Frameworks / Libraries": "Frameworks and libraries",
  "Security / Auth": "Security and auth",
  "AI / ML": "AI and ML",
  "Web3 / Dev Tools": "Web3 and dev tools",
};

function Mark({ skill }: { skill: string }) {
  const slug = LOGOS[skill];
  if (slug) {
    return (
      <span
        aria-hidden
        className="logo-mask size-[18px] shrink-0"
        style={{ "--logo": `url(/logos/${slug}.svg)` } as React.CSSProperties}
      />
    );
  }
  return (
    <span aria-hidden className="grid size-[18px] shrink-0 place-items-center">
      {ICONS[skill] ?? <span className="size-1.5 rounded-full bg-current" />}
    </span>
  );
}

export function TechStack() {
  return (
    <section id="stack" aria-labelledby="stack-title" className="scroll-mt-16 border-t border-line">
      <div className="mx-auto max-w-[1320px] px-5 py-24 sm:px-8 md:py-36">
        <div className="max-w-[44rem]">
          <h2
            id="stack-title"
            className="font-wide text-[clamp(2.4rem,5.6vw,4.25rem)] font-bold leading-[0.98] tracking-[-0.035em] text-foreground"
          >
            Stack
          </h2>
          <p className="mt-5 max-w-[52ch] text-lg leading-relaxed text-muted-foreground">
            The tools behind the projects above, from smart contracts to model pipelines.
          </p>
        </div>

        <div className="mt-16 grid gap-x-12 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
          {techStackCategories.map((group, gi) => (
            <Reveal key={group.category} delay={(gi % 3) * 0.06}>
              <h3 className="border-b border-line pb-3 text-[13px] font-medium text-foreground">
                {LABELS[group.category] ?? group.category}
              </h3>
              <ul className="mt-2">
                {group.skills.map((skill) => (
                  <li
                    key={skill}
                    className="group flex items-center gap-3.5 py-2.5 text-[15px] text-muted-foreground transition-colors duration-200 hover:text-foreground"
                  >
                    <span className="text-faint transition-colors duration-200 group-hover:text-accent-ink">
                      <Mark skill={skill} />
                    </span>
                    {skill}
                  </li>
                ))}
              </ul>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
