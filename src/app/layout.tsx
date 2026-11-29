import type { Metadata, Viewport } from "next";
import { Mona_Sans, Geist_Mono } from "next/font/google";
import "./globals.css";
import { SmoothScroll } from "@/components/smooth-scroll";
import { ThemeProvider } from "@/components/theme-provider";
import { SkipToContent } from "@/components/skip-to-content";
import { BootLoader } from "@/components/boot-loader";
import { MotionProvider } from "@/components/motion-provider";
import { projects, isRealLink } from "@/lib/data";

const monaSans = Mona_Sans({
  variable: "--font-mona",
  subsets: ["latin"],
  display: "swap",
  axes: ["wdth"],
});

// Mono only sets small data labels; it should not compete with the display face for bandwidth.
const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || "https://jatinkukreja.dev"
  ),
  title: {
    default: "Jatin Kukreja, Developer: AI agents, Web3 and secure systems",
    template: "%s | Jatin Kukreja",
  },
  description:
    "Jatin Kukreja builds AI agents, Web3 and secure systems where the model proposes and deterministic rules decide. Open to internships, full-time roles and collaborations.",
  keywords: [
    "Jatin Kukreja",
    "software developer",
    "AI agents",
    "LLM engineering",
    "Web3 developer",
    "Solidity",
    "FastAPI",
    "React",
    "TypeScript",
    "Python",
    "MandeX",
    "PrivaScore",
    "LNMIIT",
  ],
  alternates: { canonical: "/" },
  authors: [{ name: "Jatin Kukreja" }],
  creator: "Jatin Kukreja",
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "/",
    title: "Jatin Kukreja, Developer",
    description:
      "AI agents, Web3 and secure systems where the model proposes and deterministic rules decide.",
    siteName: "Jatin Kukreja",
  },
  twitter: {
    card: "summary_large_image",
    title: "Jatin Kukreja, Developer",
    description:
      "AI agents, Web3 and secure systems where the model proposes and deterministic rules decide.",
    creator: "@Jatink_8",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#0a0b0d" },
    { media: "(prefers-color-scheme: light)", color: "#f3f4f5" },
  ],
};

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://jatinkukreja.dev";

const personJsonLd = {
  "@type": "Person",
  "@id": `${siteUrl}/#person`,
  name: "Jatin Kukreja",
  jobTitle: "Developer",
  description:
    "Developer building AI agents, Web3 and secure systems where the model proposes and deterministic rules decide.",
  url: siteUrl,
  affiliation: { "@type": "CollegeOrUniversity", name: "The LNM Institute of Information Technology (LNMIIT)" },
  sameAs: [
    "https://github.com/jatin-encrypted",
    "https://www.linkedin.com/in/jatin-kukreja-833883m/",
    "https://x.com/Jatink_8",
  ],
  knowsAbout: [
    "Python",
    "TypeScript",
    "JavaScript",
    "Solidity",
    "SQL",
    "HTML/CSS",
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
    "Firebase Auth",
    "JWT",
    "RBAC",
    "Bcrypt",
    "RSA-256",
    "SHA-256",
    "SQLite",
    "PostgreSQL",
    "Gemini API",
    "Vertex AI",
    "HuggingFace Transformers",
    "PyTorch",
    "Groq",
    "Hardhat",
    "Foundry",
    "Git",
    "GitHub",
    "Docker",
    "EAS Build",
  ],
};

/* One graph: the site, the person, and the projects with checkable repository links. */
const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${siteUrl}/#website`,
      url: siteUrl,
      name: "Jatin Kukreja",
      inLanguage: "en",
      publisher: { "@id": `${siteUrl}/#person` },
    },
    personJsonLd,
    {
      "@type": "ItemList",
      "@id": `${siteUrl}/#work`,
      name: "Selected work",
      itemListElement: projects.map((p, i) => ({
        "@type": "ListItem",
        position: i + 1,
        item: {
          "@type": "SoftwareSourceCode",
          name: p.title,
          description: `${p.tagline} ${p.diagram.caption}`,
          ...(isRealLink(p.links.github) ? { codeRepository: p.links.github } : {}),
          ...(isRealLink(p.links.live) ? { url: p.links.live } : {}),
          programmingLanguage: p.languages,
          author: { "@id": `${siteUrl}/#person` },
        },
      })),
    },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${monaSans.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        {/* Before first paint: hide the fallback name when the oscilloscope can draw it, and
            decide whether the first-visit loader runs (JS on, motion allowed, not a crawler,
            first visit this session). The loader is also force-hidden at 3.2 s. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){var d=document.documentElement;try{if(typeof WebGL2RenderingContext!=="undefined")d.dataset.scope="pending";var m=matchMedia("(prefers-reduced-motion: reduce)").matches,b=/bot|crawl|spider|slurp|facebookexternalhit|embedly/i.test(navigator.userAgent),v=sessionStorage.getItem("jk-boot");if(!m&&!b&&!v){d.dataset.boot="on";setTimeout(function(){if(d.dataset.boot==="on")delete d.dataset.boot},3200)}}catch(e){}})()`,
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
        />
      </head>
      <body className="grain relative flex min-h-full flex-col bg-background text-foreground">
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem
          disableTransitionOnChange
        >
          <MotionProvider>
            <BootLoader />
            <SkipToContent />
            <SmoothScroll>{children}</SmoothScroll>
          </MotionProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
