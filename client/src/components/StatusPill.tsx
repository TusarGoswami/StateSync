import { motion, AnimatePresence } from 'framer-motion';
import { Wifi, WifiOff, RefreshCw, CheckCircle2 } from 'lucide-react';
import { useSyncStore } from '../store/syncStore';

export function StatusPill() {
  const { status, pendingCount, simulatedOffline } = useSyncStore();

  const effectiveStatus = simulatedOffline ? 'offline' : status;

  const config = {
    online: {
      label: 'Online',
      color: 'bg-ok/10 text-ok border-ok/30',
      dot: 'bg-ok',
      icon: Wifi,
    },
    synced: {
      label: 'Synced',
      color: 'bg-ok/10 text-ok border-ok/30',
      dot: 'bg-ok',
      icon: CheckCircle2,
    },
    syncing: {
      label: 'Syncing...',
      color: 'bg-warn/10 text-warn border-warn/30',
      dot: 'bg-warn',
      icon: RefreshCw,
    },
    offline: {
      label: simulatedOffline ? 'Offline (Sim)' : 'Offline',
      color: 'bg-danger/10 text-danger border-danger/30',
      dot: 'bg-danger',
      icon: WifiOff,
    },
  }[effectiveStatus];

  const Icon = config.icon;

  return (
    <motion.div
      layout
      role="status"
      aria-live="polite"
      aria-atomic="true"
      className={`inline-flex items-center gap-2 px-2.5 py-1 rounded-lg border text-xs font-mono font-medium whitespace-nowrap shrink-0 surface-card ${config.color}`}
    >
      <span className="relative flex h-1.5 w-1.5 shrink-0" aria-hidden="true">
        {effectiveStatus === 'syncing' && (
          <span
            className={`animate-ping motion-reduce:animate-none absolute inline-flex h-full w-full rounded-full opacity-75 ${config.dot}`}
          />
        )}
        <span className={`relative inline-flex rounded-full h-1.5 w-1.5 ${config.dot}`} />
      </span>

      <Icon
        aria-hidden="true"
        className={`w-3.5 h-3.5 shrink-0 ${
          effectiveStatus === 'syncing' ? 'animate-spin motion-reduce:animate-none' : ''
        }`}
      />
      <span>{config.label}</span>

      <AnimatePresence>
        {pendingCount > 0 && (
          <motion.span
            initial={{ scale: 0.85, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.85, opacity: 0 }}
            transition={{ duration: 0.16 }}
            className="ml-0.5 px-1.5 py-0.5 rounded bg-warn/20 border border-warn/30 text-warn text-[11px] font-mono font-semibold tabular-nums whitespace-nowrap"
          >
            {pendingCount} pending
          </motion.span>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
