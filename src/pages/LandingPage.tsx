import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, CheckCircle2, Layers } from 'lucide-react';
import { HERO_STUDIO_IMAGE, SEED_PROJECTS } from '../data/seedData.ts';
import { checkSupabaseCatalogAccess } from '../services/supabaseDataService.ts';

interface LandingPageProps {
  onGetStarted: (mode?: 'login' | 'register') => void;
}

const HOW_IT_WORKS_STEPS = [
  {
    number: '01',
    title: 'Map Your Academic Profile',
    description:
      'Enter your university, academic year, department, technical stack, and preferred difficulty tier so project scope fits your semester timeline.',
  },
  {
    number: '02',
    title: 'Evaluate Transparent DEMO Scores',
    description:
      'Browse curated projects across AI/ML, Web Development, Cybersecurity, and IoT ranked by an inspectable skill, domain, and difficulty formula.',
  },
  {
    number: '03',
    title: 'Close Technical Skill Gaps',
    description:
      'Open any project blueprint to separate skills you already hold from skills to study, complete with estimated prep hours and phased milestones.',
  },
  {
    number: '04',
    title: 'Form a Balanced Student Team',
    description:
      'Identify complementary undergraduate peers whose skills cover your missing requirements and send tracked collaboration requests.',
  },
];

const DOMAIN_OVERVIEW = [
  {
    name: 'AI/ML',
    scope: 'Concept graphs, explainable vision triage, retrieval systems, and evaluation benchmarks.',
    count: '2 blueprints',
  },
  {
    name: 'Web Development',
    scope: 'Accessible campus routing, collaborative electronic lab notebooks, and real-time dashboards.',
    count: '2 blueprints',
  },
  {
    name: 'Cybersecurity',
    scope: 'AST static analysis scanners, campus login anomaly detection, and phishing triage playbooks.',
    count: '2 blueprints',
  },
  {
    name: 'IoT',
    scope: 'Solar greenhouse sensor networks, MQTT telemetry pipelines, and TinyML acoustic diagnostics.',
    count: '2 blueprints',
  },
  {
    name: 'Data Science & Mobile',
    scope: 'Curriculum-to-industry skill explorers and offline-first field survey applications.',
    count: '2 blueprints',
  },
];

export function LandingPage({
  onGetStarted,
}: LandingPageProps) {
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [catalogCount, setCatalogCount] = useState<number>(SEED_PROJECTS.length);

  useEffect(() => {
    let active = true;
    checkSupabaseCatalogAccess()
      .then((status) => {
        if (active && status.connected && status.projectsCount > 0) {
          setCatalogCount(status.projectsCount);
        }
      })
      .catch(() => {
        // Keep seed fallback count when offline
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="min-h-screen bg-[#080D18] text-slate-100">
      {/* Strict 3-Zone Top Navigation Bar */}
      <header className="sticky top-0 z-30 border-b border-[#1E2B45] bg-[#080D18]/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          <a
            href="#top"
            className="font-display text-lg font-semibold tracking-tight text-slate-100 whitespace-nowrap shrink-0"
          >
            Project Idea Recommender
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-300"
          >
            <a
              href="#how-it-works"
              className="transition-colors hover:text-white whitespace-nowrap shrink-0"
            >
              How It Works
            </a>
            <a
              href="#features"
              className="transition-colors hover:text-white whitespace-nowrap shrink-0"
            >
              Features
            </a>
            <a
              href="#domains"
              className="transition-colors hover:text-white whitespace-nowrap shrink-0"
            >
              Domains
            </a>
            <button
              type="button"
              onClick={() => onGetStarted('login')}
              className="transition-colors hover:text-white whitespace-nowrap shrink-0"
            >
              Sign In
            </button>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => onGetStarted('register')}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-500 whitespace-nowrap shrink-0"
            >
              Get Started
            </button>
          </div>
        </div>
      </header>

      <main id="top">
        {/* Hero Split Section */}
        <section className="mx-auto max-w-7xl px-4 pt-12 pb-16 sm:px-6 lg:px-8 lg:pt-20 lg:pb-24">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-stretch lg:gap-12">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-col justify-between lg:col-span-6"
            >
              <div>
                <p className="text-sm font-medium text-blue-400">
                  Academic Project Discovery &amp; Team Planning Platform
                </p>

                <h1 className="mt-4 font-display text-[clamp(2.35rem,4.2vw,3.75rem)] font-bold leading-[1.06] tracking-tight text-white text-balance">
                  Turn Your Skills Into Your Next Big Idea.
                </h1>

                <p className="mt-6 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
                  Built for undergraduate engineering and computer science students
                  choosing semester builds or final-year capstones. Match your current
                  stack to realistic academic blueprints, inspect missing prerequisites,
                  and assemble complementary project teammates.
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={() => onGetStarted('register')}
                    className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-blue-500 whitespace-nowrap"
                  >
                    <span>Get Started</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onGetStarted('login')}
                    className="inline-flex items-center gap-2 rounded-lg border border-[#243452] bg-[#11192B] px-5 py-3 text-sm font-medium text-slate-200 transition-colors hover:border-[#344A75] hover:bg-[#162038] hover:text-white whitespace-nowrap"
                  >
                    <span>Sign In to Workspace</span>
                  </button>
                </div>
              </div>

              <div className="mt-10 border-t border-[#1E2B45] pt-5 text-xs leading-relaxed text-slate-400">
                Transparent DEMO preview: Matching scores and team complementarity run on
                deterministic server-side calculations over a FastAPI-ready REST layer. Live AI
                models and university OAuth can be connected without rewriting the UI.
              </div>
            </motion.div>

            {/* Hero Architectural Visual */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6"
            >
              <div className="relative flex h-full min-h-[300px] flex-col overflow-hidden rounded-xl border border-[#1E2B45] bg-[#11192B]">
                {!heroImgFailed ? (
                  <img
                    src={HERO_STUDIO_IMAGE}
                    alt="Modern university engineering and computational research studio workspace"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgFailed(true)}
                    className="h-full min-h-[300px] w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full min-h-[300px] w-full flex-col items-center justify-center bg-gradient-to-br from-[#0F182D] via-[#131C35] to-[#1A1A36] p-8 text-center">
                    <Layers className="h-10 w-10 text-blue-400" aria-hidden="true" />
                    <p className="mt-4 font-display text-lg font-semibold text-slate-100">
                      Academic Engineering Studio
                    </p>
                    <p className="mt-1 max-w-sm text-sm text-slate-400">
                      Structured blueprints, skill diagnostics, and milestone tracking.
                    </p>
                  </div>
                )}
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#080D18]/95 via-[#080D18]/65 to-transparent p-5">
                  <p className="text-xs font-medium text-slate-300">
                    Featured Blueprint · Adaptive Lecture Note &amp; Concept Graph Synthesizer
                  </p>
                  <p className="mt-1 font-mono text-xs tabular-nums text-blue-300">
                    10 Weeks · AI/ML · 4 Phased Deliverables · Team of 2–3
                  </p>
                </div>
              </div>
            </motion.div>
          </div>

          {/* Full-Width Scope Facts Strip below Hero */}
          <div className="mt-12 grid grid-cols-2 border-y border-[#1E2B45] lg:grid-cols-4">
            <div className="border-b border-r border-[#1E2B45] py-5 pr-4 lg:border-b-0">
              <p className="font-mono text-2xl font-semibold tabular-nums text-white">
                {catalogCount}
              </p>
              <p className="mt-1 text-sm text-slate-400">Curated Academic Blueprints</p>
            </div>
            <div className="border-b border-[#1E2B45] py-5 pl-4 lg:border-b-0 lg:border-r lg:px-6">
              <p className="font-mono text-2xl font-semibold tabular-nums text-white">
                7
              </p>
              <p className="mt-1 text-sm text-slate-400">CS &amp; Engineering Domains</p>
            </div>
            <div className="border-r border-[#1E2B45] py-5 pr-4 lg:px-6">
              <p className="font-mono text-2xl font-semibold tabular-nums text-white">
                4 Phases
              </p>
              <p className="mt-1 text-sm text-slate-400">Deliverable-Based Roadmaps</p>
            </div>
            <div className="py-5 pl-4 lg:pl-6">
              <p className="font-mono text-2xl font-semibold tabular-nums text-indigo-300">
                /api/v1
              </p>
              <p className="mt-1 text-sm text-slate-400">FastAPI-Ready REST Contract</p>
            </div>
          </div>
        </section>

        {/* How It Works — Editorial Numbered Sequence */}
        <section
          id="how-it-works"
          className="border-t border-[#1E2B45] bg-[#0B1221] py-16 lg:py-24"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-sm font-medium text-blue-400">How It Works</p>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl text-balance">
                From existing coursework skills to a faculty-ready proposal
              </h2>
            </div>

            <div className="mt-12 grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-4">
              {HOW_IT_WORKS_STEPS.map((step) => (
                <div
                  key={step.number}
                  className="border-t border-[#243452] pt-5"
                >
                  <p className="font-mono text-sm font-semibold tabular-nums text-blue-400">
                    {step.number}.
                  </p>
                  <h3 className="mt-3 font-display text-lg font-semibold text-white">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-300">
                    {step.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Main Features — Asymmetric Bento Grid */}
        <section id="features" className="border-t border-[#1E2B45] py-16 lg:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div className="max-w-2xl">
                <p className="text-sm font-medium text-indigo-400">Core Capabilities</p>
                <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl text-balance">
                  Designed around real undergraduate project bottlenecks
                </h2>
              </div>
              <p className="max-w-sm text-sm text-slate-400">
                Every workflow connects your profile directly to concrete technical
                requirements, learning estimates, and peer skills.
              </p>
            </div>

            <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-12">
              {/* Feature 1 (7 cols) */}
              <div className="rounded-xl border border-[#1E2B45] bg-[#11192B] p-7 lg:col-span-7">
                <p className="text-xs font-medium text-blue-400">
                  01. Transparent DEMO Match Scoring
                </p>
                <h3 className="mt-3 font-display text-2xl font-semibold text-white">
                  Inspectable weighting instead of black-box rankings
                </h3>
                <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-300">
                  Every project displays a live DEMO match percentage derived from your
                  current profile: 55% required skill overlap, 25% domain and topic
                  alignment, and 20% difficulty preference fit. Updating a single skill
                  recalculates the entire catalog immediately.
                </p>

                <div className="mt-6 grid grid-cols-3 gap-4 border-t border-[#1E2B45] pt-5">
                  <div>
                    <p className="font-mono text-xl font-semibold tabular-nums text-blue-300">
                      55%
                    </p>
                    <p className="mt-1 text-xs text-slate-400">Skill Overlap</p>
                  </div>
                  <div>
                    <p className="font-mono text-xl font-semibold tabular-nums text-indigo-300">
                      25%
                    </p>
                    <p className="mt-1 text-xs text-slate-400">Domain Alignment</p>
                  </div>
                  <div>
                    <p className="font-mono text-xl font-semibold tabular-nums text-slate-200">
                      20%
                    </p>
                    <p className="mt-1 text-xs text-slate-400">Difficulty Fit</p>
                  </div>
                </div>
              </div>

              {/* Feature 2 (5 cols) */}
              <div className="rounded-xl border border-[#1E2B45] bg-[#11192B] p-7 lg:col-span-5">
                <p className="text-xs font-medium text-indigo-400">
                  02. Skill Gap Analysis
                </p>
                <h3 className="mt-3 font-display text-2xl font-semibold text-white">
                  Know what to learn before committing
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-slate-300">
                  Each blueprint compares your listed stack against required project
                  technologies, highlighting ready-to-use skills alongside focused study
                  topics and estimated preparation hours.
                </p>
                <ul className="mt-6 space-y-2.5 border-t border-[#1E2B45] pt-5 text-sm text-slate-300">
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
                    <span>Instant separation of matched vs. missing skills</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
                    <span>Core vs. recommended priority tiers</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
                    <span>One-click jump to teammates who cover gaps</span>
                  </li>
                </ul>
              </div>

              {/* Feature 3 (5 cols) */}
              <div className="rounded-xl border border-[#1E2B45] bg-[#11192B] p-7 lg:col-span-5">
                <p className="text-xs font-medium text-blue-400">
                  03. Phased Academic Roadmaps
                </p>
                <h3 className="mt-3 font-display text-2xl font-semibold text-white">
                  Week-by-week deliverables built for semester grading
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-slate-300">
                  Move past vague ideas with structured 4-phase roadmaps detailing
                  architecture setup, core engineering sprints, evaluation benchmarks,
                  and final defense documentation—with persistent milestone check-offs.
                </p>
              </div>

              {/* Feature 4 (7 cols) */}
              <div className="rounded-xl border border-[#1E2B45] bg-[#11192B] p-7 lg:col-span-7">
                <p className="text-xs font-medium text-indigo-400">
                  04. Complementary Team Collaboration
                </p>
                <h3 className="mt-3 font-display text-2xl font-semibold text-white">
                  Find peers whose strengths fill your project&apos;s blind spots
                </h3>
                <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-300">
                  Rather than pairing students with identical résumés, the team directory
                  surfaces classmates who bring the embedded, security, machine learning,
                  or frontend skills missing from your saved project shortlist.
                </p>
                <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-[#1E2B45] pt-5 text-xs text-slate-400">
                  <span>Filter by missing skill</span>
                  <span aria-hidden="true">·</span>
                  <span>Search by university or department</span>
                  <span aria-hidden="true">·</span>
                  <span>Persistent collaboration invites</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Covered Domains Index */}
        <section
          id="domains"
          className="border-t border-[#1E2B45] bg-[#0B1221] py-16 lg:py-24"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
              <div className="lg:col-span-4">
                <p className="text-sm font-medium text-blue-400">Academic Domains</p>
                <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-white text-balance">
                  Structured catalogs across major technical tracks
                </h2>
                <p className="mt-4 text-sm leading-relaxed text-slate-300">
                  Every project includes a realistic problem statement, unique solution
                  angle, stack requirements, and semester timeline calibrated for
                  undergraduate teams.
                </p>
                <button
                  type="button"
                  onClick={() => onGetStarted('register')}
                  className="mt-7 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-500 whitespace-nowrap"
                >
                  <span>Create Student Profile</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <div className="divide-y divide-[#1E2B45] border-y border-[#1E2B45] lg:col-span-8">
                {DOMAIN_OVERVIEW.map((domain) => (
                  <div
                    key={domain.name}
                    className="flex flex-col justify-between gap-2 py-5 sm:flex-row sm:items-baseline"
                  >
                    <div>
                      <h3 className="font-display text-lg font-semibold text-white">
                        {domain.name}
                      </h3>
                      <p className="mt-1 text-sm text-slate-300">{domain.scope}</p>
                    </div>
                    <span className="font-mono text-xs tabular-nums text-slate-400 whitespace-nowrap shrink-0">
                      {domain.count}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-[#1E2B45] bg-[#080D18] py-10">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div>
            <p className="font-display text-base font-semibold text-slate-100">
              Project Idea Recommender
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Undergraduate Academic Project Discovery · FastAPI-Ready Architecture · DEMO Calculations Active
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs text-slate-400">
            <a href="#how-it-works" className="hover:text-slate-200 transition-colors">
              How It Works
            </a>
            <a href="#features" className="hover:text-slate-200 transition-colors">
              Features
            </a>
            <a href="#domains" className="hover:text-slate-200 transition-colors">
              Domains
            </a>
            <button
              type="button"
              onClick={() => onGetStarted('login')}
              className="hover:text-slate-200 transition-colors"
            >
              Sign In
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
