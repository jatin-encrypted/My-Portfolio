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
  pipeline?: string;
  techStack: string[];
  team?: string[];
  teamName?: string;
  problemStatement?: string;
  achievement?: string;
  diagram: ProjectDiagram;
  links: {
    github?: string;
    live?: string;
    presentation?: string;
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
      github: "https://github.com/Jay-Dosi/LowKey-secure",
      live: "https://lowkey-secure-noe9.onrender.com/login",
    },
  },
  {
    id: "isro-varna",
    title: "VARNA",
    context: "ISRO Bharatiya Antariksh Hackathon 2026",
    status: "COMPLETED",
    tagline: "Making infrared satellite imagery easier to interpret.",
    description:
      "VARNA was our attempt to make infrared satellite imagery easier to interpret. Since raw IR images are essentially colorless, we built a pipeline that enhances the imagery and generates meaningful color representations while using a geospatial AI model to check that the generated colors remain grounded in the original data.",
    pipeline:
      "IR Image → IRSRMamba Super-Resolution → Brownian Bridge Diffusion → Prithvi-EO-2.0 validation",
    techStack: [
      "IRSRMamba",
      "Brownian Bridge Diffusion",
      "Prithvi-EO-2.0",
      "Python",
    ],
    team: ["Jatin Kukreja", "Vaibhav Tandon", "Pari Goyal", "Jay Dosi"],
    teamName: "Sleep Deprived Syntax",
    problemStatement: "PS-10",
    achievement:
      "Selected by ISRO's Space Applications Centre for a direct Solution Review with ISRO evaluators.",
    diagram: {
      caption: "Generated colour is checked against a geospatial foundation model.",
      nodes: [
        { id: "ir", label: "Raw IR image", detail: "colourless", role: "input" },
        { id: "sr", label: "IRSRMamba", detail: "super-resolution", role: "model" },
        { id: "bbd", label: "Brownian Bridge", detail: "diffusion colourization", role: "model" },
        { id: "prithvi", label: "Prithvi-EO-2.0", detail: "grounding check", role: "rule" },
        { id: "out", label: "Interpretable image", role: "output" },
      ],
    },
    links: {
      presentation: "ADD_PRESENTATION_LINK",
    },
  },
];

export interface Experience {
  organization: string;
  subtitle: string;
  role: string;
  period: string;
  description: string | null;
}

export const experience: Experience[] = [
  {
    organization: "Cipher LNMIIT",
    subtitle: "Cyber Security & Blockchain Club",
    role: "Web3 Domain Member",
    period: "2024-2026",
    description: null,
  },
];

export interface Leadership {
  role: string;
  period: string;
  description: string | null;
}

export const leadership: Leadership[] = [
  {
    role: "Basketball Club Coordinator",
    period: "2026-Present",
    description: null,
  },
];

export interface TechCategory {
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

export const site = {
  name: "Jatin Kukreja",
  email: "jkukreja407@gmail.com",
  github: "https://github.com/jatin-encrypted",
  availability: "Open to internships, full-time roles and collaborations",
};

export const socialLinks = [
  { name: "GitHub", href: "https://github.com/jatin-encrypted", icon: "GithubLogo" },
  { name: "LinkedIn", href: "https://www.linkedin.com/in/jatin-kukreja-833883m/", icon: "LinkedinLogo" },
  { name: "X", href: "https://x.com/Jatink_8", icon: "XLogo" },
  { name: "Email", href: "mailto:jkukreja407@gmail.com", icon: "EnvelopeSimple" },
];

export const isRealLink = (value?: string | null): boolean => {
  return Boolean(
    value &&
    !value.startsWith("ADD_") &&
    !value.includes("ADD_") &&
    value.trim() !== ""
  );
};
