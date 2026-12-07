import { useEffect, useRef, useState } from 'react';
import { motion, useMotionValue, useSpring } from 'motion/react';
import { CURSOR_RING_SPRING } from '../utils/motionTokens.ts';

type CursorVariant = 'default' | 'interactive' | 'magnetic' | 'card' | 'text';

function detectInteractiveVariant(target: EventTarget | null): CursorVariant {
  if (!(target instanceof Element)) return 'default';
  if (
    target.closest(
      'input[type="text"], input[type="email"], input[type="password"], input[type="search"], textarea',
    )
  ) {
    return 'text';
  }
  if (target.closest('[data-cursor="magnetic"]')) return 'magnetic';
  if (
    target.closest(
      'a, button, [role="button"], [role="tab"], [role="menuitem"], [role="switch"], [role="radio"], select, label',
    )
  ) {
    return 'interactive';
  }
  if (target.closest('[data-cursor="card"]')) return 'card';
  return 'default';
}

/**
 * Fast, zero-rerender pointer-tracking cursor using MotionValues and springs.
 * Hides automatically over text inputs, touch devices, and reduced-motion.
 */
export function InteractiveCursor() {
  const [enabled, setEnabled] = useState(false);

  const mouseX = useMotionValue(-100);
  const mouseY = useMotionValue(-100);
  const ringX = useSpring(mouseX, CURSOR_RING_SPRING);
  const ringY = useSpring(mouseY, CURSOR_RING_SPRING);

  const overlayOpacity = useMotionValue(0);
  const ringScale = useSpring(1, { stiffness: 520, damping: 32 });
  const dotScale = useSpring(1, { stiffness: 560, damping: 32 });

  const ringRef = useRef<HTMLDivElement | null>(null);
  const dotRef = useRef<HTMLDivElement | null>(null);
  const currentVariantRef = useRef<CursorVariant>('default');
  const pressedRef = useRef(false);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }

    const finePointer = window.matchMedia('(pointer: fine)');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    const evaluate = () => {
      setEnabled(finePointer.matches && !reducedMotion.matches);
    };

    evaluate();
    finePointer.addEventListener('change', evaluate);
    reducedMotion.addEventListener('change', evaluate);

    return () => {
      finePointer.removeEventListener('change', evaluate);
      reducedMotion.removeEventListener('change', evaluate);
    };
  }, []);

  useEffect(() => {
    if (!enabled) return;

    const applyVisualState = (variant: CursorVariant, pressed: boolean) => {
      if (variant === 'text') {
        overlayOpacity.set(0);
        return;
      }
      overlayOpacity.set(1);

      const targetRingScale = pressed
        ? 0.8
        : variant === 'magnetic'
          ? 1.6
          : variant === 'interactive'
            ? 1.38
            : variant === 'card'
              ? 1.22
              : 1;

      const targetDotScale = pressed
        ? 0.72
        : variant === 'magnetic'
          ? 1.35
          : variant === 'interactive'
            ? 1.15
            : 1;

      ringScale.set(targetRingScale);
      dotScale.set(targetDotScale);

      if (ringRef.current) {
        ringRef.current.style.borderColor =
          variant === 'magnetic' || variant === 'interactive'
            ? 'rgba(139, 92, 246, 0.7)'
            : variant === 'card'
              ? 'rgba(255, 255, 255, 0.35)'
              : 'rgba(255, 255, 255, 0.22)';
        ringRef.current.style.backgroundColor =
          variant === 'magnetic'
            ? 'rgba(139, 92, 246, 0.12)'
            : variant === 'interactive'
              ? 'rgba(139, 92, 246, 0.06)'
              : 'transparent';
      }

      if (dotRef.current) {
        dotRef.current.style.backgroundColor =
          variant === 'magnetic' || variant === 'interactive'
            ? '#A78BFA'
            : '#FFFFFF';
      }
    };

    const handleMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      mouseX.set(e.clientX);
      mouseY.set(e.clientY);
      if (currentVariantRef.current !== 'text') {
        overlayOpacity.set(1);
      }

      const nextVariant = detectInteractiveVariant(e.target);
      if (nextVariant !== currentVariantRef.current) {
        currentVariantRef.current = nextVariant;
        applyVisualState(nextVariant, pressedRef.current);
      }
    };

    const handleDown = () => {
      pressedRef.current = true;
      applyVisualState(currentVariantRef.current, true);
    };

    const handleUp = () => {
      pressedRef.current = false;
      applyVisualState(currentVariantRef.current, false);
    };

    const handleLeave = () => {
      overlayOpacity.set(0);
    };

    window.addEventListener('pointermove', handleMove, { passive: true });
    window.addEventListener('pointerdown', handleDown, { passive: true });
    window.addEventListener('pointerup', handleUp, { passive: true });
    document.addEventListener('mouseleave', handleLeave);

    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerdown', handleDown);
      window.removeEventListener('pointerup', handleUp);
      document.removeEventListener('mouseleave', handleLeave);
    };
  }, [enabled, mouseX, mouseY, overlayOpacity, ringScale, dotScale]);

  if (!enabled) return null;

  return (
    <motion.div
      aria-hidden="true"
      style={{ opacity: overlayOpacity }}
      className="pointer-events-none fixed inset-0 z-[9999] hidden md:block"
    >
      <motion.div
        ref={ringRef}
        style={{
          x: ringX,
          y: ringY,
          scale: ringScale,
          translateX: '-50%',
          translateY: '-50%',
        }}
        className="fixed left-0 top-0 h-6 w-6 rounded-full border border-white/25 transition-[border-color,background-color] duration-150"
      />
      <motion.div
        ref={dotRef}
        style={{
          x: mouseX,
          y: mouseY,
          scale: dotScale,
          translateX: '-50%',
          translateY: '-50%',
        }}
        className="fixed left-0 top-0 h-1.5 w-1.5 rounded-full bg-white transition-colors duration-150"
      />
    </motion.div>
  );
}
