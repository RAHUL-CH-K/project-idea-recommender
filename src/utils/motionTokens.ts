export const SAAS_EASE = [0.22, 1, 0.36, 1] as const;

export const APPLE_SPRING = {
  type: 'spring' as const,
  stiffness: 420,
  damping: 32,
  mass: 0.7,
};

export const MAGNETIC_SPRING = {
  stiffness: 360,
  damping: 22,
  mass: 0.35,
};

export const CURSOR_RING_SPRING = {
  stiffness: 700,
  damping: 38,
  mass: 0.22,
};

export const TILT_SPRING = {
  stiffness: 260,
  damping: 24,
  mass: 0.5,
};

export const PAGE_VARIANTS = {
  initial: { opacity: 0, y: 10, scale: 0.994 },
  animate: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.24, ease: SAAS_EASE },
  },
  exit: {
    opacity: 0,
    y: -6,
    scale: 0.996,
    transition: { duration: 0.16, ease: SAAS_EASE },
  },
};

export const POPOVER_VARIANTS = {
  initial: { opacity: 0, scale: 0.95, y: -4 },
  animate: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: { type: 'spring' as const, stiffness: 460, damping: 32, mass: 0.6 },
  },
  exit: {
    opacity: 0,
    scale: 0.96,
    y: -4,
    transition: { duration: 0.14, ease: SAAS_EASE },
  },
};

export const STAGGER_CONTAINER = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.045,
    },
  },
};

export const STAGGER_ITEM = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.28, ease: SAAS_EASE },
  },
};
