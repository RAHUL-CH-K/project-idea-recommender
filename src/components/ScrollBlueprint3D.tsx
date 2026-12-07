import { useRef, type MouseEvent } from 'react';
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';
import {
  ArrowRight,
  Check,
  Clock,
  Compass,
  GitBranch,
  Layers,
  Sparkles,
} from 'lucide-react';
import { SEED_PROJECTS } from '../data/seedData.ts';
import { APPLE_SPRING } from '../utils/motionTokens.ts';

const PRIMARY_PROJECT = SEED_PROJECTS[0];
const SECONDARY_PROJECT = SEED_PROJECTS[1];

interface HeroBlueprintObjectProps {
  onExplore?: () => void;
}

export function HeroBlueprintObject({ onExplore }: HeroBlueprintObjectProps) {
  const prefersReducedMotion = useReducedMotion();
  const containerRef = useRef<HTMLDivElement | null>(null);

  const rawRotateX = useMotionValue(4);
  const rawRotateY = useMotionValue(-6);
  const mouseX = useMotionValue(220);
  const mouseY = useMotionValue(160);

  const rotateX = useSpring(rawRotateX, { stiffness: 160, damping: 24, mass: 0.4 });
  const rotateY = useSpring(rawRotateY, { stiffness: 160, damping: 24, mass: 0.4 });

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start start', 'end start'],
  });
  const scrollParallaxY = useTransform(scrollYProgress, [0, 1], [0, -28]);
  const scrollLayerSpread = useTransform(scrollYProgress, [0, 1], [0, 14]);

  const spotlight = useMotionTemplate`radial-gradient(380px circle at ${mouseX}px ${mouseY}px, rgba(139, 92, 246, 0.14), transparent 72%)`;

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    if (prefersReducedMotion) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    mouseX.set(px);
    mouseY.set(py);
    const nx = (px / rect.width - 0.5) * 2;
    const ny = (py / rect.height - 0.5) * 2;
    rawRotateX.set(-ny * 5 + 2);
    rawRotateY.set(nx * 6 - 3);
  };

  const handleMouseLeave = () => {
    rawRotateX.set(4);
    rawRotateY.set(-6);
  };

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{ perspective: 1200 }}
      className="relative mx-auto w-full max-w-lg py-2"
    >
      {/* Subtle obsidian/indigo ambient aura behind object */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-6 rounded-3xl bg-[radial-gradient(ellipse_65%_55%_at_50%_50%,rgba(139,92,246,0.16),rgba(79,70,229,0.06)_55%,transparent_80%)] blur-2xl"
      />

      <motion.div
        style={
          prefersReducedMotion
            ? undefined
            : {
                rotateX,
                rotateY,
                y: scrollParallaxY,
                transformStyle: 'preserve-3d',
              }
        }
        className="relative rounded-2xl border border-white/[0.12] bg-[#111118]/95 p-6 shadow-[0_30px_80px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.08)]"
      >
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-2xl opacity-80"
          style={{ background: spotlight }}
        />

        {/* Back dimensional plate */}
        {!prefersReducedMotion && (
          <div
            aria-hidden="true"
            style={{ transform: 'translateZ(-22px)' }}
            className="pointer-events-none absolute inset-2 rounded-2xl border border-violet-500/20 bg-[#09090D]/90"
          />
        )}

        {/* Primary Blueprint Layer */}
        <div
          style={prefersReducedMotion ? undefined : { transform: 'translateZ(10px)' }}
          className="relative z-10"
        >
          <div className="flex items-start justify-between gap-4 border-b border-white/[0.08] pb-4">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
                <span className="font-medium text-violet-300">
                  {PRIMARY_PROJECT.domain}
                </span>
                <span aria-hidden="true">·</span>
                <span>{PRIMARY_PROJECT.difficulty}</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                  <Clock className="h-3 w-3" aria-hidden="true" />
                  {PRIMARY_PROJECT.estimatedWeeks}w
                </span>
              </div>
              <h2 className="mt-1.5 font-display text-lg font-semibold text-white">
                {PRIMARY_PROJECT.title}
              </h2>
            </div>

            <div className="shrink-0 rounded-xl border border-violet-500/35 bg-violet-500/12 px-3 py-1.5 text-right shadow-[0_0_24px_rgba(139,92,246,0.18)]">
              <p className="font-mono text-lg font-bold tabular-nums text-violet-300">
                88%
              </p>
              <p className="text-[10px] text-zinc-400">Match</p>
            </div>
          </div>

          <p className="mt-4 text-xs leading-relaxed text-zinc-400">
            {PRIMARY_PROJECT.summary}
          </p>
        </div>

        {/* Elevated Skill & Tech Nodes Layer */}
        <motion.div
          style={
            prefersReducedMotion
              ? undefined
              : {
                  transform: 'translateZ(28px)',
                  y: scrollLayerSpread,
                }
          }
          className="relative z-20 mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2"
        >
          <div className="rounded-xl border border-white/[0.09] bg-[#0B0B10]/95 p-3.5 shadow-lg">
            <p className="text-[11px] font-medium text-emerald-400">Skills you have</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {PRIMARY_PROJECT.requiredSkills.slice(0, 3).map((skill) => (
                <span
                  key={skill}
                  className="inline-flex items-center gap-1 rounded-md border border-emerald-500/25 bg-emerald-500/10 px-2 py-0.5 text-[11px] text-emerald-300"
                >
                  <Check className="h-2.5 w-2.5" aria-hidden="true" />
                  {skill}
                </span>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-white/[0.09] bg-[#0B0B10]/95 p-3.5 shadow-lg">
            <p className="text-[11px] font-medium text-amber-300">Next skill to learn</p>
            <p className="mt-2 font-mono text-xs text-zinc-200">
              {PRIMARY_PROJECT.requiredSkills[3] ?? 'Vector Embeddings'}
            </p>
            <p className="mt-1 text-[11px] text-zinc-500">
              ~10h guided prep · Phase 01–04
            </p>
          </div>
        </motion.div>

        {/* Foreground Roadmap & Action Rail */}
        <div
          style={prefersReducedMotion ? undefined : { transform: 'translateZ(38px)' }}
          className="relative z-30 mt-4 flex items-center justify-between border-t border-white/[0.08] pt-3.5 text-[11px] text-zinc-400"
        >
          <span className="inline-flex items-center gap-1.5">
            <GitBranch className="h-3.5 w-3.5 text-violet-400" aria-hidden="true" />
            <span>4-phase implementation roadmap included</span>
          </span>
          {onExplore ? (
            <button
              type="button"
              onClick={onExplore}
              className="font-medium text-violet-300 transition-colors hover:text-white"
            >
              View blueprint →
            </button>
          ) : (
            <span className="font-medium text-violet-300">View blueprint →</span>
          )}
        </div>
      </motion.div>
    </div>
  );
}

interface ScrollBlueprintStoryProps {
  onGetStarted: (mode?: 'login' | 'register') => void;
}

const STORY_STAGES = [
  {
    id: 'discover',
    number: '01',
    label: 'Discover',
    headline: 'Discover projects that fit your ambitions.',
    description:
      'Explore curated engineering blueprints ranked against your academic year, domain focus, and current technical stack.',
  },
  {
    id: 'match',
    number: '02',
    label: 'Match',
    headline: 'Understand why a project matches you.',
    description:
      'See transparent skill overlap, spot missing prerequisites early, and know your realistic prep effort before committing.',
  },
  {
    id: 'build',
    number: '03',
    label: 'Build',
    headline: 'Turn your idea into a clear build plan.',
    description:
      'Follow structured 4-phase roadmaps with weekly deliverables, research references, and personal milestone tracking.',
  },
  {
    id: 'create',
    number: '04',
    label: 'Create',
    headline: 'Find your next project. Start building.',
    description:
      'Everything converges into one focused blueprint—ready for solo execution or complementary team collaboration.',
  },
];

export function ScrollBlueprintStory({ onGetStarted }: ScrollBlueprintStoryProps) {
  const prefersReducedMotion = useReducedMotion();
  const containerRef = useRef<HTMLDivElement | null>(null);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start start', 'end end'],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 110,
    damping: 26,
    mass: 0.35,
  });

  // Global 3D object orientation across the 4 stages
  const objRotateY = useTransform(
    smoothProgress,
    [0, 0.25, 0.52, 0.78, 1],
    [12, 5, -9, 6, 0],
  );
  const objRotateX = useTransform(
    smoothProgress,
    [0, 0.25, 0.52, 0.78, 1],
    [8, 4, 2, -4, 0],
  );
  const objScale = useTransform(
    smoothProgress,
    [0, 0.25, 0.55, 0.85, 1],
    [0.94, 1.0, 0.98, 1.01, 1.0],
  );

  // Stage text opacity & vertical glide
  const s1Opacity = useTransform(smoothProgress, [0, 0.2, 0.28], [1, 1, 0]);
  const s1Y = useTransform(smoothProgress, [0, 0.28], [0, -18]);

  const s2Opacity = useTransform(smoothProgress, [0.22, 0.3, 0.48, 0.56], [0, 1, 1, 0]);
  const s2Y = useTransform(smoothProgress, [0.22, 0.3, 0.56], [18, 0, -18]);

  const s3Opacity = useTransform(smoothProgress, [0.5, 0.58, 0.74, 0.82], [0, 1, 1, 0]);
  const s3Y = useTransform(smoothProgress, [0.5, 0.58, 0.82], [18, 0, -18]);

  const s4Opacity = useTransform(smoothProgress, [0.76, 0.84, 1], [0, 1, 1]);
  const s4Y = useTransform(smoothProgress, [0.76, 0.84, 1], [18, 0, 0]);

  // 3D Layer 1: Discovery cards emerging in depth
  const discoverOpacity = useTransform(smoothProgress, [0, 0.2, 0.32], [1, 1, 0]);
  const discoverZ = useTransform(smoothProgress, [0, 0.25], [16, 48]);
  const secondaryCardX = useTransform(smoothProgress, [0, 0.26], [12, 34]);
  const secondaryCardY = useTransform(smoothProgress, [0, 0.26], [18, 42]);

  // 3D Layer 2: Skill Match matrix & score assembly
  const matchOpacity = useTransform(
    smoothProgress,
    [0.22, 0.32, 0.48, 0.58],
    [0, 1, 1, 0],
  );
  const matchZ = useTransform(smoothProgress, [0.22, 0.36, 0.58], [-30, 32, -20]);
  const matchScoreScale = useTransform(smoothProgress, [0.26, 0.4], [0.85, 1]);

  // 3D Layer 3: Roadmap layers unfolding vertically
  const buildOpacity = useTransform(
    smoothProgress,
    [0.5, 0.6, 0.76, 0.84],
    [0, 1, 1, 0],
  );
  const buildZ = useTransform(smoothProgress, [0.5, 0.64, 0.84], [-28, 30, -16]);
  const roadmapSpineScaleY = useTransform(smoothProgress, [0.54, 0.74], [0.15, 1]);

  // 3D Layer 4: Final converged project blueprint
  const createOpacity = useTransform(smoothProgress, [0.76, 0.86, 1], [0, 1, 1]);
  const createZ = useTransform(smoothProgress, [0.76, 0.9, 1], [-24, 24, 24]);

  // Progress bar scale
  const progressBarScaleX = useTransform(smoothProgress, [0, 1], [0.06, 1]);

  if (prefersReducedMotion) {
    return (
      <section
        aria-label="How Project Idea Recommender works"
        className="border-t border-white/[0.07] bg-[#0B0B10] py-16 lg:py-24"
      >
        <div className="mx-auto max-w-6xl space-y-12 px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-violet-400">Interactive Blueprint</p>
            <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
              From discovery to a build-ready plan
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {STORY_STAGES.map((stage) => (
              <div
                key={stage.id}
                className="rounded-2xl border border-white/[0.08] bg-[#13131A] p-6"
              >
                <p className="font-mono text-xs font-semibold text-violet-400">
                  {stage.number} · {stage.label}
                </p>
                <h3 className="mt-2 font-display text-xl font-semibold text-white">
                  {stage.headline}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-zinc-400">
                  {stage.description}
                </p>
                {stage.id === 'create' && (
                  <div className="mt-5 flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => onGetStarted('register')}
                      className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-xs font-semibold text-black hover:bg-zinc-200"
                    >
                      <span>Find My Project</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onGetStarted('login')}
                      className="rounded-full border border-white/[0.12] bg-[#0B0B10] px-4 py-2.5 text-xs font-medium text-zinc-200 hover:text-white"
                    >
                      Explore Projects
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      ref={containerRef}
      aria-label="Scroll-driven 3D project blueprint story"
      className="relative h-[280vh] border-t border-white/[0.07] bg-[#08080B] md:h-[340vh]"
    >
      {/* Sticky Viewport Stage */}
      <div className="sticky top-16 flex h-[calc(100vh-4rem)] items-center overflow-hidden">
        {/* Subtle top-to-bottom ambient vignette */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_50%_55%_at_68%_50%,rgba(139,92,246,0.12),transparent_72%)]"
        />

        <div className="relative mx-auto grid w-full max-w-6xl grid-cols-1 items-center gap-8 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8">
          {/* Left: Synchronized 4-Stage Narrative */}
          <div className="relative z-20 lg:col-span-5">
            <div className="mb-5 flex items-center gap-3">
              <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-violet-400">
                Blueprint Sequence
              </span>
              <div className="h-1 w-28 overflow-hidden rounded-full bg-white/[0.08]">
                <motion.div
                  style={{ scaleX: progressBarScaleX, transformOrigin: 'left center' }}
                  className="h-full w-full rounded-full bg-violet-500"
                />
              </div>
            </div>

            <div className="relative min-h-[210px] sm:min-h-[230px]">
              {/* Stage 1 */}
              <motion.div
                style={{ opacity: s1Opacity, y: s1Y }}
                className="pointer-events-none absolute inset-0"
              >
                <p className="font-mono text-xs font-semibold text-violet-400">
                  01 · Discover
                </p>
                <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-white sm:text-4xl text-balance">
                  {STORY_STAGES[0].headline}
                </h2>
                <p className="mt-3 max-w-md text-sm leading-relaxed text-zinc-400 sm:text-base">
                  {STORY_STAGES[0].description}
                </p>
              </motion.div>

              {/* Stage 2 */}
              <motion.div
                style={{ opacity: s2Opacity, y: s2Y }}
                className="pointer-events-none absolute inset-0"
              >
                <p className="font-mono text-xs font-semibold text-violet-400">
                  02 · Match
                </p>
                <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-white sm:text-4xl text-balance">
                  {STORY_STAGES[1].headline}
                </h2>
                <p className="mt-3 max-w-md text-sm leading-relaxed text-zinc-400 sm:text-base">
                  {STORY_STAGES[1].description}
                </p>
              </motion.div>

              {/* Stage 3 */}
              <motion.div
                style={{ opacity: s3Opacity, y: s3Y }}
                className="pointer-events-none absolute inset-0"
              >
                <p className="font-mono text-xs font-semibold text-violet-400">
                  03 · Build
                </p>
                <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-white sm:text-4xl text-balance">
                  {STORY_STAGES[2].headline}
                </h2>
                <p className="mt-3 max-w-md text-sm leading-relaxed text-zinc-400 sm:text-base">
                  {STORY_STAGES[2].description}
                </p>
              </motion.div>

              {/* Stage 4 */}
              <motion.div
                style={{ opacity: s4Opacity, y: s4Y }}
                className="relative z-20"
              >
                <p className="font-mono text-xs font-semibold text-violet-400">
                  04 · Create
                </p>
                <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-white sm:text-4xl text-balance">
                  {STORY_STAGES[3].headline}
                </h2>
                <p className="mt-3 max-w-md text-sm leading-relaxed text-zinc-400 sm:text-base">
                  {STORY_STAGES[3].description}
                </p>
                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.96 }}
                    transition={APPLE_SPRING}
                    onClick={() => onGetStarted('register')}
                    className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-xs font-semibold text-black transition-colors hover:bg-zinc-200 sm:text-sm"
                  >
                    <span>Find My Project</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </motion.button>
                  <button
                    type="button"
                    onClick={() => onGetStarted('login')}
                    className="rounded-full border border-white/[0.12] bg-[#13131A] px-5 py-2.5 text-xs font-medium text-zinc-200 transition-colors hover:border-white/[0.24] hover:text-white sm:text-sm"
                  >
                    Explore Projects
                  </button>
                </div>
              </motion.div>
            </div>
          </div>

          {/* Right: Central Transforming 3D Object */}
          <div
            style={{ perspective: 1300 }}
            className="relative flex items-center justify-center lg:col-span-7"
          >
            <motion.div
              style={{
                rotateY: objRotateY,
                rotateX: objRotateX,
                scale: objScale,
                transformStyle: 'preserve-3d',
              }}
              className="relative h-[340px] w-full max-w-xl sm:h-[400px]"
            >
              {/* Dimensional Obsidian Outer Chassis */}
              <div
                aria-hidden="true"
                style={{ transform: 'translateZ(-28px)' }}
                className="absolute inset-0 rounded-3xl border border-white/[0.08] bg-gradient-to-br from-[#13131C] via-[#0B0B10] to-[#08080B] shadow-[0_32px_90px_rgba(0,0,0,0.9),inset_0_1px_0_rgba(255,255,255,0.06)]"
              >
                <div className="absolute inset-4 rounded-2xl border border-violet-500/15" />
              </div>

              {/* STAGE 1 LAYER: Discovery Deck */}
              <motion.div
                style={{ opacity: discoverOpacity, z: discoverZ }}
                className="absolute inset-4 flex flex-col justify-center"
              >
                <div className="relative rounded-2xl border border-white/[0.12] bg-[#13131A]/95 p-5 shadow-2xl">
                  <div className="flex items-center justify-between text-xs text-zinc-400">
                    <span className="inline-flex items-center gap-1.5 font-medium text-violet-300">
                      <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                      {PRIMARY_PROJECT.domain}
                    </span>
                    <span className="font-mono text-violet-300">88% Match</span>
                  </div>
                  <h3 className="mt-2 font-display text-base font-semibold text-white sm:text-lg">
                    {PRIMARY_PROJECT.title}
                  </h3>
                  <p className="mt-1.5 line-clamp-2 text-xs text-zinc-400">
                    {PRIMARY_PROJECT.summary}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {PRIMARY_PROJECT.technologies.slice(0, 4).map((tech) => (
                      <span
                        key={tech}
                        className="rounded-md border border-white/[0.08] bg-[#0B0B10] px-2 py-0.5 font-mono text-[10px] text-zinc-300"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                </div>

                <motion.div
                  style={{ x: secondaryCardX, y: secondaryCardY }}
                  className="hidden sm:block mt-3 rounded-xl border border-white/[0.09] bg-[#0E0E14]/90 p-4 shadow-xl"
                >
                  <div className="flex items-center justify-between text-[11px] text-zinc-400">
                    <span className="text-indigo-300">{SECONDARY_PROJECT.domain}</span>
                    <span className="font-mono">{SECONDARY_PROJECT.difficulty}</span>
                  </div>
                  <p className="mt-1 font-display text-sm font-medium text-zinc-200">
                    {SECONDARY_PROJECT.title}
                  </p>
                </motion.div>
              </motion.div>

              {/* STAGE 2 LAYER: Skill Match Visualization */}
              <motion.div
                style={{ opacity: matchOpacity, z: matchZ }}
                className="absolute inset-4 flex flex-col justify-center"
              >
                <div className="rounded-2xl border border-white/[0.12] bg-[#13131A]/95 p-5 shadow-2xl">
                  <div className="flex items-center justify-between border-b border-white/[0.08] pb-3.5">
                    <div>
                      <p className="text-[11px] font-medium text-violet-300">
                        Transparent Match Formula
                      </p>
                      <p className="mt-0.5 font-display text-base font-semibold text-white">
                        Skill &amp; Prerequisite Alignment
                      </p>
                    </div>
                    <motion.div
                      style={{ scale: matchScoreScale }}
                      className="rounded-xl border border-violet-500/40 bg-violet-500/15 px-3 py-1.5 text-center"
                    >
                      <p className="font-mono text-xl font-bold tabular-nums text-violet-200">
                        88%
                      </p>
                    </motion.div>
                  </div>

                  <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/8 p-3.5">
                      <p className="text-[11px] font-semibold text-emerald-300">
                        Matched Skills
                      </p>
                      <ul className="mt-2 space-y-1.5 text-xs text-zinc-200">
                        {PRIMARY_PROJECT.requiredSkills.slice(0, 3).map((s) => (
                          <li key={s} className="flex items-center gap-1.5">
                            <Check
                              className="h-3.5 w-3.5 text-emerald-400"
                              aria-hidden="true"
                            />
                            <span>{s}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="rounded-xl border border-amber-500/25 bg-amber-500/8 p-3.5">
                      <p className="text-[11px] font-semibold text-amber-300">
                        Missing Prerequisite
                      </p>
                      <p className="mt-2 font-mono text-xs text-white">
                        {PRIMARY_PROJECT.requiredSkills[3] ?? 'Vector Embeddings'}
                      </p>
                      <p className="mt-1 text-[11px] text-zinc-400">
                        ~10h guided prep · Core priority
                      </p>
                    </div>
                  </div>
                </div>
              </motion.div>

              {/* STAGE 3 LAYER: 4-Phase Roadmap Unfolding */}
              <motion.div
                style={{ opacity: buildOpacity, z: buildZ }}
                className="absolute inset-4 flex flex-col justify-center"
              >
                <div className="rounded-2xl border border-white/[0.12] bg-[#13131A]/95 p-5 shadow-2xl">
                  <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-white">
                      <Layers className="h-4 w-4 text-violet-400" aria-hidden="true" />
                      <span>Development Roadmap</span>
                    </span>
                    <span className="font-mono text-[11px] text-violet-300">
                      {PRIMARY_PROJECT.estimatedWeeks} weeks total
                    </span>
                  </div>

                  <div className="relative mt-4 pl-5">
                    <motion.div
                      aria-hidden="true"
                      style={{ scaleY: roadmapSpineScaleY, transformOrigin: 'top' }}
                      className="absolute left-1.5 top-1 bottom-1 w-0.5 rounded-full bg-violet-500"
                    />
                    <div className="space-y-3">
                      {PRIMARY_PROJECT.roadmap.slice(0, 4).map((phase) => (
                        <div
                          key={phase.id}
                          className="flex items-center justify-between gap-3 rounded-lg border border-white/[0.07] bg-[#0B0B10] px-3 py-2"
                        >
                          <div className="min-w-0">
                            <span className="font-mono text-[10px] font-semibold text-violet-400">
                              {phase.phase}
                            </span>
                            <p className="truncate text-xs font-medium text-white">
                              {phase.title}
                            </p>
                          </div>
                          <span className="shrink-0 font-mono text-[11px] text-zinc-400">
                            {phase.durationWeeks}w
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </motion.div>

              {/* STAGE 4 LAYER: Converged Complete Project Blueprint */}
              <motion.div
                style={{ opacity: createOpacity, z: createZ }}
                className="absolute inset-4 flex flex-col justify-center"
              >
                <div className="rounded-2xl border border-violet-500/35 bg-[#13131A] p-6 shadow-[0_24px_70px_rgba(139,92,246,0.16)]">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-500/35 bg-violet-500/15 px-2.5 py-0.5 text-[11px] font-medium text-violet-200">
                      <Sparkles className="h-3 w-3" aria-hidden="true" />
                      <span>Blueprint Ready</span>
                    </span>
                    <span className="font-mono text-xs text-zinc-400">
                      {PRIMARY_PROJECT.domain} · {PRIMARY_PROJECT.difficulty}
                    </span>
                  </div>

                  <h3 className="mt-3 font-display text-lg font-bold text-white sm:text-xl">
                    {PRIMARY_PROJECT.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-zinc-300">
                    {PRIMARY_PROJECT.uniqueSolution}
                  </p>

                  <div className="mt-4 grid grid-cols-3 gap-2.5 border-t border-white/[0.08] pt-4 text-center">
                    <div className="rounded-lg border border-white/[0.07] bg-[#0B0B10] p-2.5">
                      <p className="font-mono text-sm font-bold text-violet-300">88%</p>
                      <p className="text-[10px] text-zinc-400">Skill Fit</p>
                    </div>
                    <div className="rounded-lg border border-white/[0.07] bg-[#0B0B10] p-2.5">
                      <p className="font-mono text-sm font-bold text-white">
                        {PRIMARY_PROJECT.roadmap.length} Phases
                      </p>
                      <p className="text-[10px] text-zinc-400">Roadmap</p>
                    </div>
                    <div className="rounded-lg border border-white/[0.07] bg-[#0B0B10] p-2.5">
                      <p className="font-mono text-sm font-bold text-emerald-300">
                        {PRIMARY_PROJECT.teamSize}
                      </p>
                      <p className="text-[10px] text-zinc-400">Team Scope</p>
                    </div>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}
