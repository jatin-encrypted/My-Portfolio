export type DiagramRole = "input" | "model" | "rule" | "exec" | "output";

export interface DiagramNode {
  id: string;
  label: string;
  detail?: string;
  role: DiagramRole;
}

export interface ProjectDiagram {
  caption: string;
  nodes: DiagramNode[];
  /** Pairs of node ids. Defaults to a straight chain through `nodes`. */
  edges?: [string, string][];
}

export interface Project {
  id: string;
  title: string;
  /** Event or setting the project belongs to, shown above the title. */
  context?: string;
  status: "BUILDING" | "COMPLETED";
  tagline: string;
  description: string;
  techStack: string[];
  /** Repository languages, as GitHub reports them (used in structured data). */
  languages: string[];
  diagram: ProjectDiagram;
  links: {
    github?: string;
    live?: string;
  };
}

export const projects: Project[] = [
  {
    id: "mandex",
    title: "MandeX",
    status: "BUILDING",
    tagline: "Making merchants ready for AI buyers.",
    description:
      "Merchant-side infrastructure that lets AI buyer agents shop safely. A merchant's catalog becomes a Commerce Passport exposed through MCP tools. Every agent proposal is checked against the buyer's mandate and the merchant's policy before Razorpay executes, and each decision leaves a receipt and an audit trail.",
    techStack: [
      "FastAPI",
      "Python",
      "SQLite",
      "React",
      "TypeScript",
      "Tailwind",
      "Vite",
      "Firebase Auth",
      "Gemini",
      "MCP Python SDK",
      "Razorpay Orders API",
    ],
    languages: ["Python", "TypeScript"],
    diagram: {
      caption: "LLM proposes. Deterministic rules authorize. Razorpay executes.",
      nodes: [
        { id: "data", label: "Merchant data", role: "input" },
        { id: "passport", label: "Commerce Passport", role: "model" },
        { id: "mcp", label: "MCP tools", detail: "agent-facing", role: "model" },
        { id: "policy", label: "Mandate + policy", detail: "deterministic check", role: "rule" },
        { id: "razorpay", label: "Razorpay", detail: "Orders API", role: "exec" },
        { id: "verify", label: "Verification", role: "rule" },
        { id: "receipt", label: "Decision receipt", detail: "+ audit trail", role: "output" },
      ],
    },
    links: {
      github: "https://github.com/jatin-encrypted/MandeX",
      live: "ADD_LIVE_LINK",
    },
  },
  {
    id: "privascore",
    title: "PrivaScore",
    context: "LNMIIT mini project",
    status: "COMPLETED",
    tagline: "Scores privacy policies, and backs every finding with a quote.",
    description:
      "PrivaScore reads a privacy policy and reports what it says about 16 privacy practices, from selling data for advertising to training AI models on user content. An LLM proposes a state and supporting quotes for each practice; a verifier accepts a quote only if it appears word for word in the sentence it cites. Verified findings roll up into two transparent 0 to 100 scores, a Privacy Risk Index and a Disclosure Quality score. On a 15-policy annotated gold set, the extractor's evidence state matches the label 87% of the time.",
    techStack: [
      "Python",
      "FastAPI",
      "Pydantic",
      "React 19",
      "TypeScript",
      "Tailwind",
      "Vite",
      "Gemini",
      "Groq",
      "BERT (Transformers, PyTorch)",
      "scikit-learn",
      "Docker",
      "Railway",
    ],
    languages: ["Python", "TypeScript"],
    diagram: {
      caption: "The LLM proposes the evidence. A verbatim quote check decides what counts.",
      nodes: [
        { id: "policy", label: "Policy text", detail: "numbered sentences", role: "input" },
        { id: "retrieve", label: "Candidate sentences", detail: "search terms per flag", role: "rule" },
        { id: "llm", label: "LLM extractor", detail: "Gemini or Groq", role: "model" },
        { id: "verify", label: "Quote verifier", detail: "verbatim match", role: "rule" },
        { id: "scores", label: "Risk + disclosure", detail: "0 to 100, rule-based", role: "output" },
      ],
    },
    links: {
      github: "https://github.com/jatin-encrypted/PrivaScore",
      live: "https://privascore-production.up.railway.app/",
    },
  },
  {
    id: "nightshift",
    title: "Nightshift",
    context: "Nebius x NVIDIA Global AI Hackathon",
    status: "COMPLETED",
    tagline: "An overnight bug hunter that refuses to raise false alarms.",
    description:
      "A team build for the hackathon's coding and agentic engineering track. Nightshift hunts bugs in open-source Python libraries. Contracts are written from a library's documentation only, never its source, so they describe what the library promises rather than what it happens to do. Property tests probe those contracts; a failure must reproduce in three fresh processes, then survive an agent that tries to refute it with four bounded tools, before it is reported. On the team's five-task offline benchmark it found every seeded defect with no false positives.",
    techStack: [
      "Python",
      "Hypothesis",
      "pytest",
      "NVIDIA Nemotron",
      "Nebius Token Factory",
      "Tavily",
      "Docker",
      "uv",
    ],
    languages: ["Python"],
    diagram: {
      caption: "A bug only counts if it replays three times and survives an agent trying to refute it.",
      nodes: [
        { id: "docs", label: "Pinned docs", detail: "no source code", role: "input" },
        { id: "contracts", label: "Frozen contracts", detail: "Nemotron, hashed", role: "model" },
        { id: "props", label: "Property tests", detail: "audited Hypothesis", role: "exec" },
        { id: "replay", label: "3x fresh replay", detail: "determinism check", role: "rule" },
        { id: "refute", label: "Refutation agent", detail: "4 bounded tools", role: "model" },
        { id: "finding", label: "Validated finding", detail: "+ replay receipts", role: "output" },
      ],
    },
    links: {
      github: "https://github.com/jatin-encrypted/nightshift",
    },
  },
  {
    id: "spin2x",
    title: "Spin2X",
    status: "COMPLETED",
    tagline: "A provably fair spin-the-wheel game on Monad.",
    description:
      "An on-chain game loop with provably fair randomness from keccak256(blockhash, sender). Automatic chain detection and switching for Monad Testnet, a hook-based React Native frontend and MetaMask wallet integration.",
    techStack: [
      "React Native",
      "Solidity",
      "ethers.js",
      "Hardhat",
      "Monad Testnet",
      "Docker",
      "MetaMask",
    ],
    languages: ["JavaScript", "Solidity"],
    diagram: {
      caption: "Every spin is settled on-chain, so anyone can verify the result.",
      nodes: [
        { id: "wallet", label: "MetaMask", detail: "player wallet", role: "input" },
        { id: "chain", label: "Chain check", detail: "Monad Testnet", role: "rule" },
        { id: "contract", label: "Spin contract", detail: "Solidity", role: "exec" },
        { id: "rand", label: "keccak256", detail: "blockhash, sender", role: "rule" },
        { id: "result", label: "Outcome", detail: "on-chain, verifiable", role: "output" },
      ],
    },
    links: {
      github: "https://github.com/jatin-encrypted/Spin2x-Dapp",
      live: "https://spin2x-dapp.vercel.app/",
    },
  },
  {
    id: "lowkey-secure",
    title: "LowKey Secure",
    status: "COMPLETED",
    tagline: "Privacy-first event access and identity.",
    description:
      "Consent-driven identity and event access with tiered RBAC, privacy risk classification and anonymized attendance tracking. An AI Privacy Advisor (Llama-3 via Groq) reasons over aggregate statistics only, never raw attendee data.",
    techStack: ["React 19", "FastAPI", "SQLite", "JWT", "RSA-256", "Tailwind"],
    languages: ["JavaScript", "Python"],
    diagram: {
      caption: "The AI advisor only ever sees aggregates, never raw attendee data.",
      nodes: [
        { id: "identity", label: "Attendee identity", role: "input" },
        { id: "consent", label: "Consent + RBAC", detail: "tiered access", role: "rule" },
        { id: "anon", label: "Anonymized attendance", role: "exec" },
        { id: "agg", label: "Aggregate stats", detail: "risk classified", role: "rule" },
        { id: "advisor", label: "Privacy Advisor", detail: "Llama-3 via Groq", role: "model" },
      ],
    },
    links: {
      github: "https://github.com/jatin-encrypted/LowKey-secure",
      live: "https://lowkey-secure-noe9.onrender.com/login",
    },
  },
];

interface Experience {
  organization: string;
  subtitle: string;
  role: string;
  period: string;
}

export const experience: Experience[] = [
  {
    organization: "Cipher LNMIIT",
    subtitle: "Cyber Security & Blockchain Club",
    role: "Web3 Domain Member",
    period: "2024-2026",
  },
];

interface Leadership {
  role: string;
  period: string;
}

export const leadership: Leadership[] = [
  {
    role: "Basketball Club Coordinator",
    period: "2026-Present",
  },
];

interface TechCategory {
  category: string;
  skills: string[];
}

export const techStackCategories: TechCategory[] = [
  {
    category: "Languages",
    skills: ["Python", "TypeScript", "JavaScript (ES6+)", "Solidity", "SQL", "HTML/CSS"],
  },
  {
    category: "Frameworks / Libraries",
    skills: [
      "React",
      "React Native",
      "FastAPI",
      "Streamlit",
      "Tailwind",
      "Vite",
      "ethers.js",
      "SQLAlchemy",
      "Pydantic",
      "scikit-learn",
    ],
  },
  {
    category: "Security / Auth",
    skills: ["Firebase Auth", "JWT", "RBAC", "Bcrypt", "RSA-256", "SHA-256"],
  },
  {
    category: "Databases",
    skills: ["SQLite", "PostgreSQL"],
  },
  {
    category: "AI / ML",
    skills: ["Gemini API", "Vertex AI", "HuggingFace Transformers", "PyTorch", "Groq"],
  },
  {
    category: "Web3 / Dev Tools",
    skills: ["Hardhat", "Foundry", "Git", "GitHub", "Docker", "EAS Build"],
  },
];

/**
 * Which listed projects each stack item was used in. Every entry traces to a
 * project's techStack, or to its description where noted, so each patch
 * cable on the page is checkable. Tools missing here are used outside these
 * projects and stay unpatched.
 */
export const stackUsage: Record<string, string[]> = {
  Python: ["mandex", "privascore", "nightshift"],
  TypeScript: ["mandex", "privascore"],
  Solidity: ["spin2x"],
  React: ["mandex", "privascore", "lowkey-secure"], // React 19 in PrivaScore and LowKey Secure
  "React Native": ["spin2x"],
  FastAPI: ["mandex", "privascore", "lowkey-secure"],
  Pydantic: ["privascore"],
  Tailwind: ["mandex", "privascore", "lowkey-secure"],
  Vite: ["mandex", "privascore"],
  "ethers.js": ["spin2x"],
  "scikit-learn": ["privascore"], // TF-IDF + logistic regression baseline
  SQLite: ["mandex", "lowkey-secure"],
  "Firebase Auth": ["mandex"],
  JWT: ["lowkey-secure"],
  RBAC: ["lowkey-secure"], // "tiered RBAC" in the LowKey Secure description
  "RSA-256": ["lowkey-secure"],
  "Gemini API": ["mandex", "privascore"], // MandeX and PrivaScore list Gemini
  "HuggingFace Transformers": ["privascore"], // fine-tuned BERT classifier
  PyTorch: ["privascore"],
  Groq: ["lowkey-secure", "privascore"], // "Llama-3 via Groq"; PrivaScore's extractor runs on Gemini or Groq
  Hardhat: ["spin2x"],
  Docker: ["spin2x", "privascore", "nightshift"],
};

export const site = {
  name: "Jatin Kukreja",
  email: "jkukreja407@gmail.com",
  github: "https://github.com/jatin-encrypted",
  availability: "Open to internships, full-time roles and collaborations",
};

export const socialLinks = [
  { name: "GitHub", href: "https://github.com/jatin-encrypted" },
  { name: "LinkedIn", href: "https://www.linkedin.com/in/jatin-kukreja-833883m/" },
  { name: "X", href: "https://x.com/Jatink_8" },
  { name: "Email", href: "mailto:jkukreja407@gmail.com" },
];

export const isRealLink = (value?: string | null): boolean => {
  return Boolean(
    value &&
    !value.startsWith("ADD_") &&
    !value.includes("ADD_") &&
    value.trim() !== ""
  );
};
