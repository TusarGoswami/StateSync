import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Info, AlertTriangle, X } from 'lucide-react';
import { useSyncStore } from '../store/syncStore';

export function ToastContainer() {
  const { toasts, dismissToast } = useSyncStore();

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 pointer-events-none max-w-sm">
      <AnimatePresence>
        {toasts.map((t) => {
          const Icon =
            t.tone === 'success'
              ? CheckCircle2
              : t.tone === 'warning' || t.tone === 'error'
                ? AlertTriangle
                : Info;
          const border =
            t.tone === 'success'
              ? 'border-emerald-500/40 text-emerald-200'
              : t.tone === 'warning'
                ? 'border-amber-500/40 text-amber-200'
                : t.tone === 'error'
                  ? 'border-rose-500/40 text-rose-200'
                  : 'border-indigo-500/40 text-slate-200';

          return (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: 16, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.95 }}
              className={`pointer-events-auto flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-slate-900/90 backdrop-blur-xl border shadow-xl text-xs font-medium ${border}`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="flex-1">{t.message}</span>
              <button
                type="button"
                onClick={() => dismissToast(t.id)}
                className="text-slate-400 hover:text-slate-200"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
