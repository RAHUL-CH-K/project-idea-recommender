import { AnimatePresence, motion } from 'motion/react';
import { AlertCircle, AlertTriangle, Check, Info, X } from 'lucide-react';
import { SAAS_EASE } from '../utils/motionTokens.ts';

export interface ToastMessage {
  id: string;
  text: string;
  tone?: 'success' | 'info' | 'warning' | 'error';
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
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.18, ease: SAAS_EASE }}
            className="pointer-events-auto flex items-center gap-3 rounded-xl border border-white/[0.12] bg-[#13131A]/95 px-4 py-3 text-sm text-slate-100 shadow-2xl backdrop-blur-xl"
          >
            {toast.tone === 'error' ? (
              <AlertCircle className="h-4 w-4 shrink-0 text-red-400" aria-hidden="true" />
            ) : toast.tone === 'warning' ? (
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
            ) : toast.tone === 'info' ? (
              <Info className="h-4 w-4 shrink-0 text-violet-400" aria-hidden="true" />
            ) : (
              <Check className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
            )}
            <span className="leading-snug">{toast.text}</span>
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Dismiss notification"
              className="ml-1 rounded p-1 text-zinc-400 transition-colors hover:bg-white/[0.08] hover:text-white"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
