# Project Idea Recommender

An AI-assisted academic project discovery, skill-gap analysis, uniqueness checking, and team collaboration platform built with **React**, **TypeScript**, **Vite**, **Tailwind CSS v4**, **Express**, **Supabase (Auth + PostgreSQL + RLS)**, and **Google Gemini**.

## Architecture

- **Frontend (`src/`)**: React 19 + TypeScript SPA with lazy-loaded route splitting, deterministic weighted project matching (`40% Skills + 20% Interests + 15% Domain + 10% Difficulty + 10% Academic Year + 5% Tech`), TF-IDF uniqueness analysis, and academic research paper ranking.
- **API (`src/server/apiRouter.ts`, `api/index.ts`, `server.ts`)**: Shared Express `/api/v1` router serving `GET /health`, `GET /public/projects`, `POST /ai/project-guidance`, and `POST /ai/uniqueness-insights` with Supabase Bearer JWT verification and rate limiting.
- **Database (`supabase/`)**: Idempotent additive RLS migration (`supabase/migrations/001_phase5_additive_tables_and_rls.sql`) and academic research papers seed (`supabase/seed/001_research_papers.sql`).

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env.local` and configure:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `SUPABASE_URL`
   - `SUPABASE_ANON_KEY`
   - `GEMINI_API_KEY`
   - `GEMINI_MODEL` (defaults to `gemini-3.5-flash-lite`)
3. Start the local full-stack dev server:
   ```bash
   npm run dev
   ```

## Database Migrations

Run the SQL scripts manually in the **Supabase Dashboard → SQL Editor** in order:
1. `supabase/migrations/001_phase5_additive_tables_and_rls.sql`
2. `supabase/seed/001_research_papers.sql`

## Verification Scripts

- `npm run lint` — TypeScript (`tsc --noEmit`) + ESLint (`eslint .`)
- `npm run build` — Production Vite build (`dist/`)
- `npm run test` — Vitest unit, integration, and `axe-core` accessibility tests
- `npm run test:coverage` — Vitest with V8 coverage thresholds
- `npm run test:e2e` — Playwright end-to-end tests

## Vercel Deployment

- **Framework Preset**: `Vite`
- **Build Command**: `npm run build`
- **Output Directory**: `dist`
- Configure all production environment variables in Vercel Project Settings, and add your Vercel domain(s) to **Supabase → Authentication → URL Configuration** (`Site URL` and `Redirect URLs`).
