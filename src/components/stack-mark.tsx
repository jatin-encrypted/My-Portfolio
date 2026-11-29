import {
  Database,
  Hammer,
  HardHat,
  Hash,
  Key,
  Lightning,
  Password,
  UsersThree,
} from "@phosphor-icons/react";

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
  SQL: <Database size={16} />,
  RBAC: <UsersThree size={16} />,
  Bcrypt: <Password size={16} />,
  "RSA-256": <Key size={16} />,
  "SHA-256": <Hash size={16} />,
  Groq: <Lightning size={16} />,
  Hardhat: <HardHat size={16} />,
  Foundry: <Hammer size={16} />,
};

export function StackMark({ skill }: { skill: string }) {
  const slug = LOGOS[skill];
  if (slug) {
    return (
      <span
        aria-hidden
        className="logo-mask size-4 shrink-0"
        style={{ "--logo": `url(/logos/${slug}.svg)` } as React.CSSProperties}
      />
    );
  }
  return (
    <span aria-hidden className="grid size-4 shrink-0 place-items-center">
      {ICONS[skill] ?? <span className="size-1.5 rounded-full bg-current" />}
    </span>
  );
}

export const STACK_LABELS: Record<string, string> = {
  "Frameworks / Libraries": "Frameworks and libraries",
  "Security / Auth": "Security and auth",
  "AI / ML": "AI and ML",
  "Web3 / Dev Tools": "Web3 and dev tools",
};
