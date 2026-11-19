import type { Metadata, Viewport } from "next";
import { Mona_Sans, Geist_Mono } from "next/font/google";
import "./globals.css";
import { SmoothScroll } from "@/components/smooth-scroll";
import { ThemeProvider } from "@/components/theme-provider";
import { SkipToContent } from "@/components/skip-to-content";

const monaSans = Mona_Sans({
  variable: "--font-mona",
  subsets: ["latin"],
  display: "swap",
  axes: ["wdth"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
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
    "developer",
    "portfolio",
    "React",
    "TypeScript",
    "Web3",
    "AI",
    "Python",
  ],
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

const personJsonLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: "Jatin Kukreja",
  jobTitle: "Developer",
  description:
    "Developer building across AI, Web3, security, and modern software systems.",
  url: process.env.NEXT_PUBLIC_SITE_URL || "https://jatinkukreja.dev",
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
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd) }}
        />
      </head>
      <body className="grain relative flex min-h-full flex-col bg-background text-foreground">
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem
          disableTransitionOnChange
        >
          <SkipToContent />
          <SmoothScroll>{children}</SmoothScroll>
        </ThemeProvider>
      </body>
    </html>
  );
}
