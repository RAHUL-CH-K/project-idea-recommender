import {
  useEffect,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type MouseEvent,
  type ReactNode,
} from 'react';
import {
  animate,
  motion,
  useMotionTemplate,
  useMotionValue,
  useSpring,
} from 'motion/react';
import {
  MAGNETIC_SPRING,
  PAGE_VARIANTS,
  SAAS_EASE,
  STAGGER_CONTAINER,
  STAGGER_ITEM,
  TILT_SPRING,
} from '../utils/motionTokens.ts';

function useFinePointerAndMotion(): boolean {
  const [allowRichMotion, setAllowRichMotion] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    const finePointer = window.matchMedia('(pointer: fine)');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => {
      setAllowRichMotion(finePointer.matches && !reducedMotion.matches);
    };
    sync();
    finePointer.addEventListener('change', sync);
    reducedMotion.addEventListener('change', sync);
    return () => {
      finePointer.removeEventListener('change', sync);
      reducedMotion.removeEventListener('change', sync);
    };
  }, []);

  return allowRichMotion;
}

export function PageTransition({
  children,
  routeKey,
}: {
  children: ReactNode;
  routeKey: string;
}) {
  return (
    <motion.div
      key={routeKey}
      variants={PAGE_VARIANTS}
      initial="initial"
      animate="animate"
      exit="exit"
    >
      {children}
    </motion.div>
  );
}

export function StaggerGroup({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={STAGGER_CONTAINER}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <motion.div variants={STAGGER_ITEM} className={className}>
      {children}
    </motion.div>
  );
}

export function ScrollReveal({
  children,
  className = '',
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.36, delay, ease: SAAS_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function SpotlightCard({
  children,
  className = '',
  hoverLift = true,
}: {
  children: ReactNode;
  className?: string;
  hoverLift?: boolean;
}) {
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    mouseX.set(e.clientX - rect.left);
    mouseY.set(e.clientY - rect.top);
  };

  const background = useMotionTemplate`radial-gradient(380px circle at ${mouseX}px ${mouseY}px, rgba(139, 92, 246, 0.085), transparent 70%)`;

  return (
    <motion.div
      data-cursor="card"
      onMouseMove={handleMouseMove}
      whileHover={hoverLift ? { y: -2 } : undefined}
      transition={{ duration: 0.18, ease: SAAS_EASE }}
      className={`group relative overflow-hidden rounded-xl border border-white/[0.08] bg-[#13131A] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)] transition-colors duration-200 hover:border-white/[0.16] ${className}`}
    >
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{ background }}
      />
      <div className="relative z-10 h-full">{children}</div>
    </motion.div>
  );
}

export function TiltCard({
  children,
  className = '',
  maxTilt = 2.8,
}: {
  children: ReactNode;
  className?: string;
  maxTilt?: number;
}) {
  const allowRichMotion = useFinePointerAndMotion();
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const rawRotateX = useMotionValue(0);
  const rawRotateY = useMotionValue(0);

  const rotateX = useSpring(rawRotateX, TILT_SPRING);
  const rotateY = useSpring(rawRotateY, TILT_SPRING);

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    mouseX.set(px);
    mouseY.set(py);

    if (!allowRichMotion) return;
    const nx = (px / rect.width - 0.5) * 2;
    const ny = (py / rect.height - 0.5) * 2;
    rawRotateX.set(-ny * maxTilt);
    rawRotateY.set(nx * maxTilt);
  };

  const handleMouseLeave = () => {
    rawRotateX.set(0);
    rawRotateY.set(0);
  };

  const spotlight = useMotionTemplate`radial-gradient(400px circle at ${mouseX}px ${mouseY}px, rgba(139, 92, 246, 0.1), transparent 70%)`;

  return (
    <motion.div
      data-cursor="card"
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={
        allowRichMotion
          ? {
              perspective: 900,
              rotateX,
              rotateY,
              transformStyle: 'preserve-3d',
            }
          : undefined
      }
      whileHover={allowRichMotion ? { y: -2 } : undefined}
      transition={{ duration: 0.18, ease: SAAS_EASE }}
      className={`group relative overflow-hidden rounded-xl border border-white/[0.08] bg-[#13131A] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)] transition-colors duration-200 hover:border-white/[0.16] ${className}`}
    >
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{ background: spotlight }}
      />
      <div className="relative z-10 h-full">{children}</div>
    </motion.div>
  );
}

interface MagneticButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  icon?: ReactNode;
  className?: string;
}

export function MagneticButton({
  children,
  icon,
  className = '',
  ...props
}: MagneticButtonProps) {
  const allowRichMotion = useFinePointerAndMotion();
  const ref = useRef<HTMLButtonElement | null>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const textX = useMotionValue(0);
  const textY = useMotionValue(0);
  const iconX = useMotionValue(0);
  const iconY = useMotionValue(0);

  const springX = useSpring(x, MAGNETIC_SPRING);
  const springY = useSpring(y, MAGNETIC_SPRING);
  const springTextX = useSpring(textX, MAGNETIC_SPRING);
  const springTextY = useSpring(textY, MAGNETIC_SPRING);
  const springIconX = useSpring(iconX, MAGNETIC_SPRING);
  const springIconY = useSpring(iconY, MAGNETIC_SPRING);

  const handleMouseMove = (e: MouseEvent<HTMLButtonElement>) => {
    const el = ref.current;
    if (!el || props.disabled || !allowRichMotion) return;
    const rect = el.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    x.set(nx * 8);
    y.set(ny * 5);
    textX.set(nx * 3);
    textY.set(ny * 2);
    iconX.set(nx * 5.5);
    iconY.set(ny * 3.5);
  };

  const handleMouseLeave = () => {
    x.set(0);
    y.set(0);
    textX.set(0);
    textY.set(0);
    iconX.set(0);
    iconY.set(0);
  };

  return (
    <motion.button
      ref={ref}
      data-cursor="magnetic"
      style={allowRichMotion ? { x: springX, y: springY } : undefined}
      whileTap={{ scale: 0.965 }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={className}
      {...(props as Record<string, unknown>)}
    >
      <motion.span
        style={allowRichMotion ? { x: springTextX, y: springTextY } : undefined}
        className="inline-flex items-center gap-2"
      >
        <span>{children}</span>
        {icon && (
          <motion.span
            style={allowRichMotion ? { x: springIconX, y: springIconY } : undefined}
            className="inline-flex items-center"
          >
            {icon}
          </motion.span>
        )}
      </motion.span>
    </motion.button>
  );
}

export function AnimatedCounter({
  value,
  suffix = '',
  className = '',
}: {
  value: number;
  suffix?: string;
  className?: string;
}) {
  const [displayValue, setDisplayValue] = useState(value);
  const prevValueRef = useRef(0);

  useEffect(() => {
    const controls = animate(prevValueRef.current, value, {
      duration: 0.6,
      ease: SAAS_EASE,
      onUpdate: (latest) => setDisplayValue(Math.round(latest)),
    });
    prevValueRef.current = value;
    return () => controls.stop();
  }, [value]);

  return (
    <span className={className}>
      {displayValue}
      {suffix}
    </span>
  );
}

export function AnimatedArcGauge({
  value,
  label,
  sublabel,
  size = 132,
  accentColor = '#8B5CF6',
}: {
  value: number;
  label: string;
  sublabel?: string;
  size?: number;
  accentColor?: string;
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  const strokeWidth = 9;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const arcFraction = 240 / 360;
  const arcLength = circumference * arcFraction;
  const filledLength = arcLength * (clamped / 100);

  return (
    <div className="relative flex flex-col items-center justify-center">
      <svg
        width={size}
        height={size * 0.78}
        viewBox={`0 0 ${size} ${size * 0.85}`}
        aria-hidden="true"
        className="overflow-visible"
      >
        <g transform={`rotate(150 ${size / 2} ${size / 2})`}>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="rgba(255, 255, 255, 0.08)"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={`${arcLength} ${circumference}`}
          />
          <motion.circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={accentColor}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={`${arcLength} ${circumference}`}
            initial={{ strokeDashoffset: arcLength }}
            animate={{ strokeDashoffset: arcLength - filledLength }}
            transition={{ duration: 0.7, ease: SAAS_EASE }}
          />
        </g>
      </svg>
      <div className="-mt-12 text-center">
        <p className="font-mono text-2xl font-bold tabular-nums text-white">
          <AnimatedCounter value={clamped} suffix="%" />
        </p>
        <p className="mt-0.5 text-[11px] font-medium text-zinc-400">{label}</p>
        {sublabel && (
          <p className="mt-0.5 text-[11px] text-violet-400">{sublabel}</p>
        )}
      </div>
    </div>
  );
}

export function SkeletonCard({ className = '' }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`rounded-xl border border-white/[0.07] bg-[#0E0E13] p-6 ${className}`}
    >
      <div className="obsidian-shimmer h-3 w-24 rounded" />
      <div className="obsidian-shimmer mt-3 h-5 w-2/3 rounded" />
      <div className="obsidian-shimmer mt-4 h-3 w-full rounded" />
      <div className="obsidian-shimmer mt-2 h-3 w-4/5 rounded" />
    </div>
  );
}
