import { useEffect, useRef, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { POPOVER_VARIANTS } from '../utils/motionTokens.ts';

interface GlassPopoverProps {
  open: boolean;
  onClose: () => void;
  anchorRef?: React.RefObject<HTMLElement | null>;
  align?: 'left' | 'right';
  className?: string;
  ariaLabel: string;
  children: ReactNode;
}

export function GlassPopover({
  open,
  onClose,
  anchorRef,
  align = 'right',
  className = '',
  ariaLabel,
  children,
}: GlassPopoverProps) {
  const panelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        anchorRef?.current?.focus();
      }
    };

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (panelRef.current?.contains(target)) return;
      if (anchorRef?.current?.contains(target)) return;
      onClose();
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('pointerdown', handlePointerDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [open, onClose, anchorRef]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          ref={panelRef}
          role="menu"
          aria-label={ariaLabel}
          variants={POPOVER_VARIANTS}
          initial="initial"
          animate="animate"
          exit="exit"
          className={`absolute top-full mt-2 z-50 min-w-[220px] rounded-xl border border-white/[0.12] bg-[#13131A]/92 p-1.5 backdrop-blur-xl shadow-[0_20px_50px_rgba(0,0,0,0.8),inset_0_1px_0_rgba(255,255,255,0.08)] ${
            align === 'right' ? 'right-0 origin-top-right' : 'left-0 origin-top-left'
          } ${className}`}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export interface AnimatedMenuItem {
  id: string;
  label: string;
  hint?: string;
  icon?: ReactNode;
  danger?: boolean;
  onSelect: () => void;
}

export function AnimatedMenu({
  items,
  onAfterSelect,
}: {
  items: AnimatedMenuItem[];
  onAfterSelect?: () => void;
}) {
  return (
    <div className="space-y-0.5">
      {items.map((item) => (
        <motion.button
          key={item.id}
          type="button"
          role="menuitem"
          whileHover={{ x: 2 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => {
            item.onSelect();
            onAfterSelect?.();
          }}
          className={`group flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-xs font-medium transition-colors ${
            item.danger
              ? 'text-red-300 hover:bg-red-500/12 hover:text-red-200'
              : 'text-zinc-300 hover:bg-white/[0.06] hover:text-white'
          }`}
        >
          <span className="flex items-center gap-2.5">
            {item.icon && (
              <span className="transition-transform duration-150 group-hover:scale-110">
                {item.icon}
              </span>
            )}
            <span>{item.label}</span>
          </span>
          {item.hint && (
            <span className="font-mono text-[10px] text-zinc-500">{item.hint}</span>
          )}
        </motion.button>
      ))}
    </div>
  );
}
