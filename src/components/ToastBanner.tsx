import { AnimatePresence, motion } from 'motion/react';
import { Check, Info, X } from 'lucide-react';

export interface ToastMessage {
  id: string;
  text: string;
  tone?: 'success' | 'info';
}

interface ToastBannerProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

export function ToastBanner({ toast, onDismiss }: ToastBannerProps) {
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed bottom-5 right-5 z-50 flex max-w-md justify-end px-4 sm:px-0"
    >
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-auto flex items-center gap-3 rounded-lg border border-[#2A3B5E] bg-[#11192B] px-4 py-3 text-sm text-slate-100 shadow-lg shadow-black/40"
          >
            {toast.tone === 'info' ? (
              <Info className="h-4 w-4 shrink-0 text-blue-400" aria-hidden="true" />
            ) : (
              <Check className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
            )}
            <span className="leading-snug">{toast.text}</span>
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Dismiss notification"
              className="ml-1 rounded p-1 text-slate-400 transition-colors hover:bg-[#1A2540] hover:text-slate-100"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
