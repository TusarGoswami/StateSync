import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Info, AlertTriangle, X } from 'lucide-react';
import { useSyncStore } from '../store/syncStore';

export function ToastContainer() {
  const { toasts, dismissToast } = useSyncStore();

  return (
    <div
      aria-live="polite"
      aria-relevant="additions text"
      className="fixed bottom-4 left-4 right-4 sm:right-auto z-50 flex flex-col gap-2 pointer-events-none sm:max-w-sm"
    >
      <AnimatePresence>
        {toasts.map((t) => {
          const Icon =
            t.tone === 'success'
              ? CheckCircle2
              : t.tone === 'warning' || t.tone === 'error'
                ? AlertTriangle
                : Info;
          const toneStyle =
            t.tone === 'success'
              ? { border: 'border-line-strong border-l-ok', icon: 'text-ok' }
              : t.tone === 'warning'
                ? { border: 'border-line-strong border-l-warn', icon: 'text-warn' }
                : t.tone === 'error'
                  ? { border: 'border-line-strong border-l-danger', icon: 'text-danger' }
                  : { border: 'border-line-strong border-l-accent', icon: 'text-accent-ink' };

          return (
            <motion.div
              key={t.id}
              role="status"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
              className={`pointer-events-auto flex items-center gap-2.5 px-3 py-2.5 rounded-lg bg-elevated border border-l-2 modal-shadow text-xs font-medium text-ink ${toneStyle.border}`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${toneStyle.icon}`} aria-hidden="true" />
              <span className="flex-1 min-w-0 leading-snug">{t.message}</span>
              <button
                type="button"
                aria-label="Dismiss notification"
                onClick={() => dismissToast(t.id)}
                className="min-w-[28px] min-h-[28px] flex items-center justify-center rounded-md text-ink-muted hover:text-ink hover:bg-subtle transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
