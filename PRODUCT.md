# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary: recruiters, hiring managers and engineers evaluating Jatin Kukreja for internships, full-time software roles, and collaborations. They scan fast (often under a minute), usually arrive from a résumé, LinkedIn or GitHub link, and want to know: what does he build, how deep does it go, and how do I reach him.

Secondary: hackathon teammates, club peers and founders looking for a collaborator in AI agents, Web3 or security.

## Product Purpose

A single-page personal portfolio that turns a visitor into a conversation: they leave understanding Jatin's engineering focus, having seen the mechanism of at least one project, and with a one-click path to email, résumé or GitHub.

Success: a visitor can name one of his projects and what makes it technically interesting, and contacting him takes one action.

## Positioning

Jatin builds systems where probabilistic AI is fenced in by deterministic rules: "LLM proposes, deterministic rules authorize, Razorpay executes" (MandeX). The same thread runs through on-chain provable randomness (Spin2X), privacy-preserving AI over aggregate data only (LowKey Secure) and AI output validated against a geospatial foundation model (VARNA). Auditability over hype.

## Operating Context

Visitors open the site on laptops between other tabs and on phones from LinkedIn. Many recruiters are not engineers, so the mechanism must read visually, not only as jargon. Engineers will check GitHub links and look for real architecture.

## Capabilities and Constraints

- Next.js 16 App Router, React 19, Tailwind CSS 4, Motion, Lenis. Deployed site URL from `NEXT_PUBLIC_SITE_URL` (fallback `https://jatinkukreja.dev`).
- Contact form posts to `/api/contact`, delivered through Resend when `RESEND_API_KEY` and `CONTACT_TO_EMAIL` are set; otherwise it validates only.
- Open to: internships, full-time roles, and collaborations (confirmed 2026-11-20).
- Résumé: will live at `/public/resume.pdf`; the site links to it only when the file exists.
- All work happens on the `test` branch; the owner reviews before merging to `main`.

## Brand Commitments

- Name: Jatin Kukreja. Monogram "JK".
- About visual: the "Spider Man BND" ASCII loop from the 21st ASCII editor (owner's choice, 2026-11-30), self-hosted in `public/ascii/` and rendered by `src/components/ui/spider-man-bnd.tsx`. It replaced the earlier `ASCII.mp4`.
- Voice: precise, first-person, engineering-literal. No hype words.

## Evidence on Hand

- Projects with real repos/links in `src/lib/data.ts`: MandeX (building), PrivaScore (live on Railway; LNMIIT mini project; 0.87 evidence-state accuracy on its 15-policy gold set per its README), Nightshift (team build, Nebius x NVIDIA Global AI Hackathon; owner's repo is a fork of the team repo by Aryesh Singh), Spin2X (live), LowKey Secure (live; owner's own repo jatin-encrypted/LowKey-secure). All come from the owner's pinned GitHub repos. On 2026-11-29 the owner removed VARNA and the portfolio itself from the showcase; VARNA's ISRO selection may still be mentioned in About.
- Stack-to-project wiring lives in `stackUsage` (`src/lib/data.ts`); every cable must trace to a project's stack, description or repo dependency files.
- Experience: Cipher LNMIIT (Web3 Domain Member, 2024-2026); Basketball Club Coordinator (2026-present).
- Social: GitHub jatin-encrypted, LinkedIn, X @Jatink_8, email.
- Absent, never fabricate: photo, testimonials, metrics, employer logos, user counts, MandeX live link, VARNA presentation link.

## Product Principles

1. Show the mechanism, do not just claim it.
2. Clarity for non-engineers, depth for engineers, on the same page.
3. Fast first: nothing should block reading. The owner asked for a first-visit loader (2026-11-29); it is allowed only because the page renders and paints beneath it, it shows once per session, any input skips it, and it never outlasts ~2.5s. No gated content.
4. Every claim on the page is true and checkable.
