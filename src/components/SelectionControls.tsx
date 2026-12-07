import { useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, ChevronDown, X } from 'lucide-react';
import { APPLE_SPRING, SAAS_EASE } from '../utils/motionTokens.ts';

export function SegmentedTabs<T extends string>({
  options,
  value,
  onChange,
  layoutId,
  ariaLabel,
  className = '',
}: {
  options: { value: T; label: string; badge?: string | number }[];
  value: T;
  onChange: (next: T) => void;
  layoutId: string;
  ariaLabel: string;
  className?: string;
}) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={`inline-flex flex-wrap items-center gap-1 rounded-xl border border-white/[0.08] bg-[#0B0B10] p-1 ${className}`}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.value)}
            className={`relative rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              active ? 'text-white' : 'text-zinc-400 hover:text-white'
            }`}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                transition={APPLE_SPRING}
                className="absolute inset-0 rounded-lg border border-violet-500/35 bg-violet-500/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
                aria-hidden="true"
              />
            )}
            <span className="relative z-10 inline-flex items-center gap-1.5">
              <span>{opt.label}</span>
              {opt.badge !== undefined && (
                <span className="font-mono text-[10px] text-violet-300/90">
                  {opt.badge}
                </span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function SpringToggle({
  id,
  checked,
  onChange,
  label,
  description,
}: {
  id: string;
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  description?: string;
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <label htmlFor={id} className="cursor-pointer select-none">
        <span className="block text-sm font-medium text-white">{label}</span>
        {description && (
          <span className="mt-0.5 block text-xs text-zinc-400">{description}</span>
        )}
      </label>

      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border p-0.5 transition-colors duration-200 ${
          checked
            ? 'border-violet-400/50 bg-violet-600'
            : 'border-white/[0.12] bg-[#191922]'
        }`}
      >
        <motion.span
          layout
          transition={APPLE_SPRING}
          className={`block h-4.5 w-4.5 rounded-full bg-white shadow-sm ${
            checked ? 'translate-x-5' : 'translate-x-0'
          }`}
        />
      </button>
    </div>
  );
}

export function SelectableChip({
  label,
  selected = false,
  removable = false,
  onClick,
  onRemove,
  badge,
}: {
  label: string;
  selected?: boolean;
  removable?: boolean;
  onClick?: () => void;
  onRemove?: () => void;
  badge?: string;
}) {
  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.88 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.85 }}
      transition={{ duration: 0.16, ease: SAAS_EASE }}
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
        selected
          ? 'border-violet-500/45 bg-violet-500/15 text-violet-100'
          : 'border-white/[0.08] bg-[#13131A] text-zinc-400 hover:border-white/[0.18] hover:text-white'
      }`}
    >
      {onClick ? (
        <motion.button
          type="button"
          whileTap={{ scale: 0.95 }}
          onClick={onClick}
          aria-pressed={selected}
          className="inline-flex items-center gap-1.5"
        >
          <AnimatePresence initial={false}>
            {selected && (
              <motion.span
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0, opacity: 0 }}
                transition={APPLE_SPRING}
                className="inline-flex text-violet-400"
              >
                <Check className="h-3 w-3" aria-hidden="true" />
              </motion.span>
            )}
          </AnimatePresence>
          <span>{label}</span>
          {badge && (
            <span className="font-mono text-[10px] text-zinc-500">{badge}</span>
          )}
        </motion.button>
      ) : (
        <span className="inline-flex items-center gap-1.5">
          <span>{label}</span>
          {badge && (
            <span className="font-mono text-[10px] text-zinc-500">{badge}</span>
          )}
        </span>
      )}

      {removable && onRemove && (
        <motion.button
          type="button"
          whileTap={{ scale: 0.85 }}
          onClick={onRemove}
          aria-label={`Remove ${label}`}
          className="ml-0.5 rounded-full p-0.5 text-zinc-400 transition-colors hover:bg-white/[0.1] hover:text-white"
        >
          <X className="h-3 w-3" aria-hidden="true" />
        </motion.button>
      )}
    </motion.div>
  );
}

export function SelectionCard({
  selected,
  title,
  description,
  onSelect,
}: {
  selected: boolean;
  title: string;
  description?: string;
  onSelect: () => void;
}) {
  return (
    <motion.button
      type="button"
      role="radio"
      aria-checked={selected}
      whileHover={{ y: -1 }}
      whileTap={{ scale: 0.985 }}
      transition={{ duration: 0.15, ease: SAAS_EASE }}
      onClick={onSelect}
      className={`flex w-full items-start gap-3 rounded-xl border p-3.5 text-left transition-colors ${
        selected
          ? 'border-violet-500/45 bg-violet-500/12 text-white'
          : 'border-white/[0.08] bg-[#0B0B10] text-zinc-400 hover:border-white/[0.18] hover:text-white'
      }`}
    >
      <span
        aria-hidden="true"
        className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition-colors ${
          selected ? 'border-violet-400 bg-violet-500/20' : 'border-white/25'
        }`}
      >
        <motion.span
          initial={false}
          animate={{ scale: selected ? 1 : 0, opacity: selected ? 1 : 0 }}
          transition={APPLE_SPRING}
          className="h-2 w-2 rounded-full bg-violet-400"
        />
      </span>
      <span className="min-w-0">
        <span className="block text-xs font-semibold">{title}</span>
        {description && (
          <span className="mt-0.5 block text-[11px] text-zinc-500">{description}</span>
        )}
      </span>
    </motion.button>
  );
}

export function ExpandableSection({
  title,
  badge,
  defaultOpen = false,
  children,
}: {
  title: string;
  badge?: string;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="rounded-xl border border-white/[0.08] bg-[#13131A]">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left transition-colors hover:bg-white/[0.02]"
      >
        <span className="flex items-center gap-2.5">
          <span className="font-display text-sm font-semibold text-white">{title}</span>
          {badge && (
            <span className="rounded-full border border-white/[0.08] bg-[#0B0B10] px-2 py-0.5 font-mono text-[10px] text-zinc-400">
              {badge}
            </span>
          )}
        </span>
        <motion.span
          animate={{ rotate: open ? 180 : 0 }}
          transition={{ duration: 0.2, ease: SAAS_EASE }}
          className="text-zinc-400"
        >
          <ChevronDown className="h-4 w-4" aria-hidden="true" />
        </motion.span>
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: SAAS_EASE }}
            className="overflow-hidden border-t border-white/[0.07]"
          >
            <div className="p-5">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
