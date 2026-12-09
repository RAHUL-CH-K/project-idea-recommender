import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Compass, Layers, Users } from 'lucide-react';
import { BrandMark } from '../components/BrandMark.tsx';
import { EnmaOrb } from '../components/enma/EnmaOrb.tsx';
import {
  MagneticButton,
  ScrollReveal,
  StaggerGroup,
  StaggerItem,
} from '../components/MotionPrimitives.tsx';
import {
  HeroBlueprintObject,
  ScrollBlueprintStory,
} from '../components/ScrollBlueprint3D.tsx';
import { PROJECT_DOMAINS, SEED_PROJECTS } from '../data/seedData.ts';
import { checkSupabaseCatalogAccess } from '../services/supabaseDataService.ts';
import { SAAS_EASE } from '../utils/motionTokens.ts';

interface LandingPageProps {
  onGetStarted: (mode?: 'login' | 'register') => void;
}

const HOW_IT_WORKS_STEPS = [
  {
    number: '01',
    title: 'Share your skills & goals',
    description:
      'Pick your interests, academic year, and current tools in under a minute.',
  },
  {
    number: '02',
    title: 'Get matched to real ideas',
    description:
      'See transparent match percentages and why each project fits your background.',
  },
  {
    number: '03',
    title: 'Close skill gaps step-by-step',
    description:
      'Follow a 4-phase roadmap with study estimates, research papers, and teammates.',
  },
];

export function LandingPage({ onGetStarted }: LandingPageProps) {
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
        // Keep fallback count when offline
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="relative min-h-screen overflow-x-clip bg-[#08080B] text-slate-50">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 -top-44 h-[460px] bg-[radial-gradient(ellipse_55%_50%_at_50%_0%,rgba(139,92,246,0.12),transparent_70%)]"
      />

      <a
        href="#top"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-violet-600 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to main content
      </a>

      <header className="sticky top-0 z-30 border-b border-white/[0.07] bg-[#08080B]/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <a
            href="#top"
            className="flex items-center gap-2.5 font-display text-sm font-semibold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            <BrandMark />
            <span>Project Idea Recommender</span>
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-6 rounded-full border border-white/[0.09] bg-[#0E0E13]/85 px-5 py-1.5 text-xs font-medium text-zinc-400 backdrop-blur-xl"
          >
            <a href="#how-it-works" className="transition-colors hover:text-white">
              How It Works
            </a>
            <a href="#capabilities" className="transition-colors hover:text-white">
              Features
            </a>
            <a href="#domains" className="transition-colors hover:text-white">
              Domains
            </a>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onGetStarted('login')}
              className="hidden sm:inline-flex text-xs font-medium text-zinc-300 transition-colors hover:text-white whitespace-nowrap"
            >
              Sign In
            </button>
            <MagneticButton
              type="button"
              onClick={() => onGetStarted('register')}
              className="rounded-full bg-white px-4 py-2 text-xs font-semibold text-black transition-colors hover:bg-zinc-200 whitespace-nowrap"
            >
              Get Started
            </MagneticButton>
          </div>
        </div>
      </header>

      <main id="top">
        <section className="mx-auto max-w-6xl px-4 pt-12 pb-16 sm:px-6 lg:px-8 lg:pt-20 lg:pb-24">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center lg:gap-12">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, ease: SAAS_EASE }}
              className="lg:col-span-6"
            >
              <span className="inline-flex items-center gap-2 rounded-full border border-violet-500/30 bg-violet-500/10 px-3 py-1 text-xs font-medium text-violet-300">
                {catalogCount} curated blueprints · {PROJECT_DOMAINS.length} domains
              </span>

              <h1 className="mt-5 font-display text-[clamp(2.25rem,4.3vw,3.5rem)] font-bold leading-[1.07] tracking-tight text-white text-balance">
                Find the project that moves you forward.
              </h1>

              <p className="mt-5 max-w-lg text-base leading-relaxed text-zinc-400">
                Discover projects that match your skills, interests, and ambitions. Build
                something meaningful, one step at a time.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <MagneticButton
                  type="button"
                  onClick={() => onGetStarted('register')}
                  icon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
                  className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-semibold text-black transition-colors hover:bg-zinc-200 whitespace-nowrap"
                >
                  Find My Project
                </MagneticButton>

                <button
                  type="button"
                  onClick={() => onGetStarted('login')}
                  className="inline-flex items-center gap-2 rounded-full border border-white/[0.1] bg-[#13131A] px-5 py-3 text-sm font-medium text-zinc-200 transition-colors hover:border-white/[0.2] hover:bg-[#191922] hover:text-white whitespace-nowrap"
                >
                  Explore Projects
                </button>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.36, delay: 0.08, ease: SAAS_EASE }}
              className="lg:col-span-6"
            >
              <HeroBlueprintObject onExplore={() => onGetStarted('login')} />
            </motion.div>
          </div>
        </section>

        <ScrollBlueprintStory onGetStarted={onGetStarted} />

        <section
          id="how-it-works"
          className="border-t border-white/[0.07] bg-[#0E0E13] py-14 lg:py-20"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-xl">
              <p className="text-xs font-medium text-violet-400">How It Works</p>
              <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
                From your current skills to a clear build plan
              </h2>
            </div>

            <StaggerGroup className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
              {HOW_IT_WORKS_STEPS.map((step) => (
                <StaggerItem
                  key={step.number}
                  className="rounded-xl border border-white/[0.08] bg-[#13131A] p-6"
                >
                  <p className="font-mono text-xs font-semibold tabular-nums text-violet-400">
                    {step.number}
                  </p>
                  <h3 className="mt-3 font-display text-base font-semibold text-white">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-zinc-400">
                    {step.description}
                  </p>
                </StaggerItem>
              ))}
            </StaggerGroup>
          </div>
        </section>

        <section id="capabilities" className="border-t border-white/[0.07] py-14 lg:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-xl">
              <p className="text-xs font-medium text-violet-400">Designed for clarity</p>
              <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Everything you need to choose and ship with confidence
              </h2>
            </div>

            <ScrollReveal className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-3">
              <div className="saas-card-interactive p-6">
                <Compass className="h-5 w-5 text-violet-400" aria-hidden="true" />
                <h3 className="mt-4 font-display text-base font-semibold text-white">
                  Personalized discovery
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-zinc-400">
                  Projects are ranked by your actual skills, interests, and preferred
                  difficulty—never generic popularity lists.
                </p>
              </div>

              <div className="saas-card-interactive p-6">
                <Layers className="h-5 w-5 text-violet-400" aria-hidden="true" />
                <h3 className="mt-4 font-display text-base font-semibold text-white">
                  Skill matching &amp; uniqueness
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-zinc-400">
                  See exactly which skills you already hold, what to learn next, and how
                  original your idea is before committing.
                </p>
              </div>

              <div className="saas-card-interactive p-6">
                <Users className="h-5 w-5 text-violet-400" aria-hidden="true" />
                <h3 className="mt-4 font-display text-base font-semibold text-white">
                  Project planning &amp; teams
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-zinc-400">
                  Track 4-phase roadmaps, explore peer-reviewed papers, and invite
                  teammates whose strengths complement yours.
                </p>
              </div>
            </ScrollReveal>

            {/* ENMA AI Intelligence OS Showcase */}
            <div className="mt-8 flex flex-col justify-between gap-6 rounded-2xl border border-violet-500/25 bg-[#111119] p-6 sm:p-8 lg:flex-row lg:items-center">
              <div className="flex items-start gap-4">
                <EnmaOrb state="idle" size="md" />
                <div className="max-w-2xl">
                  <p className="text-xs font-semibold text-violet-300">
                    ENMA AI · Project Intelligence OS
                  </p>
                  <h3 className="mt-1 font-display text-lg font-bold text-white sm:text-xl">
                    Context-aware AI companion across every page
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-zinc-400">
                    Open ENMA anywhere in the workspace to plan architectures, debug stack
                    traces, match job descriptions, fuse project ideas, or practice viva
                    defense via text or browser voice.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onGetStarted('register')}
                className="inline-flex shrink-0 items-center gap-2 self-start rounded-full border border-violet-500/40 bg-violet-500/15 px-5 py-2.5 text-xs font-semibold text-violet-100 transition-colors hover:bg-violet-500/25 whitespace-nowrap lg:self-auto"
              >
                <span>Launch Workspace</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </section>

        <section
          id="domains"
          className="border-t border-white/[0.07] bg-[#0E0E13] py-14 lg:py-20"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col justify-between gap-8 rounded-2xl border border-white/[0.08] bg-[#13131A] p-8 md:flex-row md:items-center">
              <div className="max-w-xl">
                <h2 className="font-display text-2xl font-bold text-white">
                  Ready to find your next build?
                </h2>
                <p className="mt-2 text-sm text-zinc-400">
                  Explore {PROJECT_DOMAINS.length} domains including{' '}
                  {PROJECT_DOMAINS.slice(0, 5).join(', ')}, and more.
                </p>
              </div>

              <MagneticButton
                type="button"
                onClick={() => onGetStarted('register')}
                icon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
                className="inline-flex shrink-0 items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-semibold text-black transition-colors hover:bg-zinc-200 whitespace-nowrap"
              >
                Find My Project
              </MagneticButton>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-white/[0.07] bg-[#08080B] py-8">
        <div className="mx-auto flex max-w-6xl flex-col justify-between gap-4 px-4 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5">
            <BrandMark className="h-6 w-6" />
            <span className="font-display text-sm font-semibold text-white">
              Project Idea Recommender
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs text-zinc-400">
            <a href="#how-it-works" className="hover:text-white transition-colors">
              How It Works
            </a>
            <a href="#capabilities" className="hover:text-white transition-colors">
              Features
            </a>
            <button
              type="button"
              onClick={() => onGetStarted('login')}
              className="hover:text-white transition-colors"
            >
              Sign In
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
