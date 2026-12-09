import { motion, useReducedMotion } from 'motion/react';
import { APPLE_SPRING } from '../../utils/motionTokens.ts';

export type EnmaOrbState =
  | 'idle'
  | 'thinking'
  | 'open'
  | 'voice_listening'
  | 'voice_speaking'
  | 'error'
  | 'minimized';

interface EnmaOrbProps {
  state?: EnmaOrbState;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_MAP = {
  sm: { box: 'h-8 w-8', core: 'h-4 w-4', ring: 'inset-0.5' },
  md: { box: 'h-12 w-12', core: 'h-6 w-6', ring: 'inset-1' },
  lg: { box: 'h-28 w-28', core: 'h-14 w-14', ring: 'inset-2' },
};

export function EnmaOrb({
  state = 'idle',
  size = 'md',
  className = '',
}: EnmaOrbProps) {
  const prefersReducedMotion = useReducedMotion();
  const dims = SIZE_MAP[size];

  const isError = state === 'error';
  const isListening = state === 'voice_listening';
  const isSpeaking = state === 'voice_speaking';
  const isThinking = state === 'thinking';

  const ringGradient = isError
    ? 'from-red-500/70 via-amber-500/50 to-red-600/70'
    : isListening
      ? 'from-cyan-400/80 via-violet-500/80 to-blue-500/80'
      : isSpeaking
        ? 'from-violet-400/90 via-indigo-400/85 to-cyan-400/80'
        : 'from-violet-500/75 via-blue-500/60 to-indigo-500/75';

  const ringAnimation = prefersReducedMotion
    ? undefined
    : isListening
      ? { scale: [1, 1.12, 1], opacity: [0.75, 1, 0.75] }
      : isSpeaking
        ? { scale: [1, 1.16, 0.98, 1.1, 1], opacity: [0.8, 1, 0.85, 1, 0.8] }
        : isThinking
          ? { rotate: 360 }
          : { scale: [1, 1.04, 1], opacity: [0.65, 0.85, 0.65] };

  const ringTransition = isThinking
    ? { duration: 2.2, repeat: Infinity, ease: 'linear' as const }
    : isSpeaking
      ? { duration: 1.4, repeat: Infinity, ease: 'easeInOut' as const }
      : isListening
        ? { duration: 1.8, repeat: Infinity, ease: 'easeInOut' as const }
        : { duration: 3.4, repeat: Infinity, ease: 'easeInOut' as const };

  return (
    <div
      aria-hidden="true"
      className={`relative inline-flex shrink-0 items-center justify-center rounded-full bg-[#08080B] ${dims.box} ${className}`}
    >
      {/* Ambient aura */}
      <div
        className={`pointer-events-none absolute -inset-1 rounded-full blur-md transition-opacity duration-300 ${
          isError
            ? 'bg-red-500/30'
            : isListening || isSpeaking
              ? 'bg-gradient-to-tr from-violet-500/45 to-cyan-500/35'
              : 'bg-gradient-to-tr from-violet-600/35 to-blue-600/25'
        }`}
      />

      {/* Energy ring */}
      <motion.div
        animate={ringAnimation}
        transition={ringTransition}
        className={`absolute ${dims.ring} rounded-full bg-gradient-to-tr ${ringGradient} p-[1.5px]`}
      >
        <div className="h-full w-full rounded-full bg-[#0A0A0F]" />
      </motion.div>

      {/* Obsidian core + ENMA monogram */}
      <motion.div
        transition={APPLE_SPRING}
        animate={
          prefersReducedMotion
            ? undefined
            : isListening || isSpeaking
              ? { scale: 1.06 }
              : { scale: 1 }
        }
        className={`relative z-10 flex items-center justify-center rounded-full border border-white/15 bg-gradient-to-b from-[#1A1A28] to-[#0B0B12] shadow-[inset_0_1px_1px_rgba(255,255,255,0.2)] ${dims.core}`}
      >
        <svg
          viewBox="0 0 24 24"
          className="h-[58%] w-[58%] text-white"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M12 3l2.4 5.6L20 11l-5.6 2.4L12 19l-2.4-5.6L4 11l5.6-2.4L12 3z" />
        </svg>
      </motion.div>
    </div>
  );
}
