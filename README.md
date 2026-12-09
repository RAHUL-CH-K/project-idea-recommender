<div align="center">

# Project Idea Recommender

### AI-Assisted Academic Project Discovery, Skill-Gap Analysis & Blueprint Platform

A full-stack engineering workspace that matches students with structured project blueprints using a deterministic weighted scoring engine, TF-IDF catalog similarity analysis, server-side Google Gemini guidance, and Supabase Row Level Security.

<p>
  <a href="https://project-idea-recommenderenma.vercel.app/">
    <img src="https://img.shields.io/badge/Live_Demo-Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white" alt="Live Demo" />
  </a>
  <a href="https://github.com/RAHUL-CH-K/project-idea-recommender">
    <img src="https://img.shields.io/badge/GitHub-Repository-181717?style=for-the-badge&logo=github&logoColor=white" alt="GitHub Repository" />
  </a>
</p>

<p>
  <img src="https://img.shields.io/badge/React-19.0.1-61DAFB?style=flat-square&logo=react&logoColor=black" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-5.9.3-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript 5.9" />
  <img src="https://img.shields.io/badge/Vite-8.3-646CFF?style=flat-square&logo=vite&logoColor=white" alt="Vite 8" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-4.3-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS v4" />
  <img src="https://img.shields.io/badge/Express-4.21-000000?style=flat-square&logo=express&logoColor=white" alt="Express 4" />
  <img src="https://img.shields.io/badge/Supabase-PostgreSQL_%2B_RLS-3FCF8E?style=flat-square&logo=supabase&logoColor=black" alt="Supabase" />
  <img src="https://img.shields.io/badge/Google_Gemini-3.5_Flash_Lite-8E75B2?style=flat-square&logo=googlegemini&logoColor=white" alt="Google Gemini" />
  <img src="https://img.shields.io/badge/Testing-Vitest_%2B_Playwright-6E9F18?style=flat-square&logo=vitest&logoColor=white" alt="Vitest and Playwright" />
</p>

</div>

---

## Overview

### The Problem
Undergraduate and capstone students often spend weeks choosing a project that is either too generic for a strong portfolio, misaligned with their current technical skills, or poorly scoped for a single semester.

### The Solution
**Project Idea Recommender** pairs a transparent, deterministic 6-factor recommendation engine with interactive skill-gap diagnostics, a 4-phase implementation roadmap, TF-IDF catalog originality checks, and server-side **Google Gemini** guidance—persisted per user in **Supabase PostgreSQL** with strict **Row Level Security (RLS)**.

---

## Key Features

- **🎯 Weighted Project Matching**: Ranks curated blueprints across 9 engineering domains (`AI/ML`, `Web Development`, `Cybersecurity`, `IoT`, `Data Science`, `Mobile Development`, `Cloud & Systems`, `Research`, `Education`) with transparent per-factor score breakdowns.
- **🧭 Discovery Lenses & Side-by-Side Compare**: Filter projects by intent (`Ready Now`, `Growth Stretch`, `Beginner Friendly`, `Portfolio Worthy`, `Unlocks Skills`), organize saved shortlists, and compare up to 3 blueprints side-by-side.
- **📊 Project Readiness Check & Personal Workspace**: View acquired skills, ordered missing prerequisites with estimated prep hours, next recommended action, auto-saved personal notes, quick checklist tasks, and persistent 4-phase roadmap milestones.
- **🔍 TF-IDF Similarity & AI Idea Evaluator**: Computes deterministic TF-IDF cosine similarity and technology overlap against the project catalog, paired with optional Gemini evaluation for feasibility, complexity, learning value, and differentiator ideas.
- **📚 Academic Research Paper Matching**: Ranks seeded peer-reviewed papers from Supabase by relevance, domain, and publication year for literature reviews.
- **👥 Team Collaboration & Invitations**: Discover classmates with complementary skills via a privacy-scoped directory RPC (`get_teammate_directory`), create/join teams, and send, accept, or decline collaboration invitations.
- **⌨️ Global Command Palette (`⌘K` / `Ctrl+K`)**: Keyboard-first search across routes, saved projects, catalog blueprints, domains, and indexed skills/technologies.
- **✨ Scroll-Driven 3D Landing & Accessible Motion**: Built with `motion/react` GPU transforms, `prefers-reduced-motion` support, and `axe-core` WCAG 2.2 AA dialog/notification verification.

---

## Screenshots

<table>
  <tr>
    <td width="50%">
      <strong>Landing Hero &amp; 3D Blueprint Object</strong><br />
      <img src="docs/screenshots/landing-hero.png" alt="Landing page hero with 3D project blueprint object" />
    </td>
    <td width="50%">
      <strong>Scroll-Driven 3D Storytelling Stage</strong><br />
      <img src="docs/screenshots/scroll-story.png" alt="Sticky 3D scroll story showing skill alignment stage" />
    </td>
  </tr>
  <tr>
    <td colspan="2" align="center">
      <strong>Authentication Workspace (Email/Password, Google OAuth &amp; Password Recovery)</strong><br />
      <img src="docs/screenshots/auth-workspace.png" alt="Authentication page with sign in, registration, and Google OAuth" width="75%" />
    </td>
  </tr>
</table>

> **Note:** Authenticated workspace views (`Dashboard`, `Discover Projects`, `Project Details`, `Uniqueness Checker`, `Student Profile`, and `Team Collaboration`) are protected by Supabase Auth and are not captured here without an authenticated session.

---

## How It Works

1. **Authenticate & Calibrate**: Sign up with email/password or Google OAuth, then complete the 4-step guided onboarding (or Student Profile) with your academic year, skills, proficiencies, interests, and preferred domain.
2. **Discover & Compare**: Browse ranked projects tailored to your profile, inspect exact match breakdowns, and filter by Discovery Lens (`Ready Now`, `Growth Stretch`, etc.).
3. **Assess Readiness & Plan**: Open any blueprint to review missing prerequisites, check off 4-phase milestones, jot down personal notes/tasks, explore matched research papers, or generate tailored Gemini guidance.
4. **Evaluate Custom Ideas & Team Up**: Test your own project pitch against the catalog using TF-IDF similarity + Gemini evaluation, or invite teammates who cover your missing skills.

---

## Recommendation Algorithm

Every project score (`0–100`) is calculated deterministically on the client in [`src/services/matchingEngine.ts`](src/services/matchingEngine.ts)—no opaque or fabricated match numbers:

| Factor | Max Weight | How It Is Calculated |
| :--- | :---: | :--- |
| **Skill Overlap** | **40 pts** | Weighted match of student skills & aliases against project `requiredSkills` (`Core` = `1.5x`, `Recommended` = `1.0x`), scaled by proficiency (`Beginner 0.75`, `Intermediate 1.0`, `Advanced 1.15`). |
| **Interest Alignment** | **20 pts** | Token overlap between student interests and project title, summary, problem statement, solution, domain, and stack. |
| **Domain Preference** | **15 pts** | `15 pts` for exact match with `preferredDomain`, `8 pts` for related interest overlap, `7 pts` if unset, `2 pts` otherwise. |
| **Difficulty Fit** | **10 pts** | Distance between project difficulty (`Beginner` / `Intermediate` / `Advanced`) and student preference (`10` exact, `5` adjacent, `0` two tiers apart). |
| **Academic Year Fit** | **10 pts** | Suitability matrix mapping `1st Year` through `4th Year` against project difficulty scope. |
| **Technology Alignment** | **5 pts** | Ratio of project technologies already present in the student's skill profile. |

### Uniqueness & Originality Analysis Scope
In [`src/services/uniquenessEngine.ts`](src/services/uniquenessEngine.ts), submitted ideas are compared against the **in-app project catalog** using normalized tokenization, stopword filtering, TF-IDF cosine similarity, and technology overlap. This is a **catalog similarity & differentiation helper**, not a web-wide plagiarism detection engine, and Gemini originality feedback is explicitly surfaced as an AI estimate.

---

## Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React `19.0.1`, TypeScript `5.9.3`, Vite `8.3.0`, Tailwind CSS `4.3.3` (`@tailwindcss/vite`), Motion `12.23.24` (`motion/react`), Lucide React `0.546.0` |
| **Backend / API** | Express `4.21.2`, Node.js ESM (`tsx` `4.21.0` locally, Vercel Serverless adapter at `api/index.ts`) |
| **Database & Auth** | Supabase (`@supabase/supabase-js` `2.120.0`), PostgreSQL, Row Level Security (RLS), Email/Password + Google OAuth |
| **AI Integration** | Google Gemini via `@google/genai` `2.4.0` (server-side only; default model `gemini-3.5-flash-lite`) |
| **Testing & QA** | Vitest `5.1.2`, `@vitest/coverage-v8` `5.1.2`, React Testing Library `16.3.3`, `axe-core` `4.14.1`, Supertest `7.3.2`, Playwright `1.65.2`, ESLint `9.39.5` |

---

## Architecture

```mermaid
flowchart LR
    U[Browser SPA<br/>React 19 + Vite + Motion] -->|Auth & RLS Queries| SB[(Supabase<br/>Auth + PostgreSQL + RLS)]
    U -->|HTTPS /api/v1/* + Bearer JWT| API[Express API Router<br/>server.ts / api/index.ts]
    API -->|Verify JWT| SB
    API -->|Rate-Limited Server Call| GM[Google Gemini API<br/>gemini-3.5-flash-lite]
```

---

## API Documentation

All API routes are mounted under `/api/v1` via the shared router in [`src/server/apiRouter.ts`](src/server/apiRouter.ts) (served locally by `server.ts` and in production by `api/index.ts`).

| Method & Path | Auth | Rate Limit | Purpose |
| :--- | :--- | :--- | :--- |
| `GET /api/v1/health` | Public | None | Returns runtime status, timestamp, and non-secret configuration readiness flags (`supabaseConfigured`, `geminiConfigured`). |
| `GET /api/v1/public/projects` | Public | None | Returns a lightweight catalog summary (`count` and project metadata). |
| `POST /api/v1/ai/project-guidance` | Supabase Bearer JWT | `20 req / 60s` | Generates personalized project understanding, skill-gap plan, architecture blueprint, 4-phase roadmap, and defense prep via Gemini. |
| `POST /api/v1/ai/uniqueness-insights` | Supabase Bearer JWT | `20 req / 60s` | Evaluates custom idea feasibility, complexity, learning value, practicality, differentiators, and originality estimates via Gemini. |

---

## Local Installation

```bash
# 1. Clone the repository
git clone https://github.com/RAHUL-CH-K/project-idea-recommender.git
cd project-idea-recommender

# 2. Install dependencies cleanly
npm ci

# 3. Create local environment file
cp .env.example .env.local
```

Populate `.env.local` with your Supabase and Gemini credentials (never commit `.env.local`), then start the local full-stack development server:

```bash
npm run dev
```

---

## Environment Variables

Based on [`.env.example`](.env.example):

| Variable | Scope | Required | Description |
| :--- | :--- | :---: | :--- |
| `VITE_SUPABASE_URL` | Client (`VITE_*`) | Yes | Your Supabase project URL (`https://<ref>.supabase.co`). |
| `VITE_SUPABASE_ANON_KEY` | Client (`VITE_*`) | Yes | Your Supabase public anon/publishable key (safe for browser with RLS). |
| `VITE_API_BASE_URL` | Client (`VITE_*`) | No | Optional custom API base URL. Leave empty for same-origin `/api/v1`. |
| `SUPABASE_URL` | Server-only | Yes | Supabase project URL used by `/api/v1/ai/*` to verify Bearer JWTs. |
| `SUPABASE_ANON_KEY` | Server-only | Yes | Supabase anon key used by the Express server for token verification. |
| `GEMINI_API_KEY` | Server-only | Yes | Google Gemini API key. **Never** prefix with `VITE_`. |
| `GEMINI_MODEL` | Server-only | No | Defaults to `gemini-3.5-flash-lite`. |
| `ALLOWED_ORIGINS` | Server-only | No | Comma-separated CORS allowlist if frontend and API use separate origins. |

---

## Supabase Database Setup & Migrations

Run the SQL scripts manually in **Supabase Dashboard → SQL Editor** in the following order:

1. [`supabase/migrations/001_phase5_additive_tables_and_rls.sql`](supabase/migrations/001_phase5_additive_tables_and_rls.sql) — Idempotently creates `roadmap_progress`, `team_invitations`, `activity_logs`, team RLS helper functions (`is_current_user_team_member`, `is_current_user_team_creator`, `is_team_open`), and `get_teammate_directory()` RPC.
2. [`supabase/seed/001_research_papers.sql`](supabase/seed/001_research_papers.sql) — Seeds academic reference papers into `research_papers`.

Also configure **Supabase → Authentication → URL Configuration** with your local URL (`http://localhost:3000` / `http://localhost:5173`) and production Vercel URL in `Site URL` and `Redirect URLs` (especially for Google OAuth).

---

## Development & Testing Commands

All scripts below match [`package.json`](package.json):

```bash
npm run dev            # Start Express + Vite full-stack dev server (tsx server.ts)
npm run build          # Build production frontend bundle to dist/
npm run preview        # Preview the production dist/ build locally
npm run typecheck      # Run TypeScript compiler check (tsc --noEmit)
npm run lint           # Run TypeScript check + ESLint (tsc --noEmit && eslint .)
npm test               # Run Vitest unit, API integration, and axe-core tests
npm run test:coverage  # Run Vitest with V8 coverage reporting
npm run test:e2e       # Run Playwright end-to-end browser tests
npm run clean          # Remove dist/ and coverage/ directories
```

---

## Vercel Deployment

The repository includes [`vercel.json`](vercel.json) configured for Vite + Express serverless routing:

- **Framework Preset**: `Vite`
- **Build Command**: `npm run build`
- **Output Directory**: `dist`
- **Rewrites**: `/api/(.*)` routes to `/api/index`, and all SPA routes fall back to `/index.html`.
- **Environment Variables**: Add all `VITE_*` and server-side (`SUPABASE_URL`, `SUPABASE_ANON_KEY`, `GEMINI_API_KEY`, `GEMINI_MODEL`) variables in **Vercel → Project Settings → Environment Variables**.

---

## Security Practices

- **Server-Side AI Credentials**: `GEMINI_API_KEY` is only read inside `src/server/apiRouter.ts`; it is never bundled into client `VITE_*` variables.
- **JWT Verification**: Protected `/api/v1/ai/*` endpoints require a valid Supabase `Authorization: Bearer <token>` JWT verified against Supabase Auth.
- **PostgreSQL Row Level Security**: User-owned data (`roadmap_progress`, `team_invitations`, `activity_logs`, `saved_projects`, `teams`) is isolated via Supabase RLS policies and `SECURITY DEFINER` helper functions.
- **HTTP Security Headers**: `vercel.json` enforces `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, and `Permissions-Policy`.
- **Rate Limiting**: AI endpoints enforce an in-memory `20 req / 60s` limit per authenticated user/IP with standard `X-RateLimit-*` and `Retry-After` headers. *(Note: in-memory rate limits reset across cold serverless instances.)*

---

## Future Roadmap

- [ ] **Distributed Rate Limiting**: Replace the in-memory AI rate limiter with a persistent store (e.g., Upstash Redis) for multi-instance serverless deployments.
- [ ] **Supabase Sync for Personal Notes & Tasks**: Optionally persist per-project workspace notes, checklists, and collection tags in PostgreSQL alongside `localStorage`.
- [ ] **Expanded E2E Authenticated Test Suite**: Add Playwright tests using dedicated ephemeral test accounts for full authenticated flows.

---

## Developer

**Rahul CH K**  
GitHub: [@RAHUL-CH-K](https://github.com/RAHUL-CH-K)

---

<div align="center">
  If you found this project useful or inspiring, feel free to explore the <a href="https://project-idea-recommenderenma.vercel.app/">live deployment</a> or inspect the codebase.
</div>
