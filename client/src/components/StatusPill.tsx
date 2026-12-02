import { motion, AnimatePresence } from 'framer-motion';
import { Wifi, WifiOff, RefreshCw, CheckCircle2 } from 'lucide-react';
import { useSyncStore } from '../store/syncStore';

export function StatusPill() {
  const { status, pendingCount, simulatedOffline } = useSyncStore();

  const effectiveStatus = simulatedOffline ? 'offline' : status;

  const config = {
    online: {
      label: 'Online',
      color: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
      dot: 'bg-emerald-400',
      icon: Wifi,
    },
    synced: {
      label: 'Synced',
      color: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
      dot: 'bg-emerald-400',
      icon: CheckCircle2,
    },
    syncing: {
      label: 'Syncing...',
      color: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
      dot: 'bg-amber-400',
      icon: RefreshCw,
    },
    offline: {
      label: simulatedOffline ? 'Offline (Sim)' : 'Offline',
      color: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
      dot: 'bg-rose-400',
      icon: WifiOff,
    },
  }[effectiveStatus];

  const Icon = config.icon;

  return (
    <motion.div
      layout
      className={`inline-flex items-center gap-2 px-3 py-1 rounded-full border text-xs font-medium ${config.color}`}
    >
      <span className="relative flex h-2 w-2">
        <span
          className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${config.dot}`}
        />
        <span className={`relative inline-flex rounded-full h-2 w-2 ${config.dot}`} />
      </span>

      <Icon className={`w-3.5 h-3.5 ${effectiveStatus === 'syncing' ? 'animate-spin' : ''}`} />
      <span>{config.label}</span>

      <AnimatePresence>
        {pendingCount > 0 && (
          <motion.span
            initial={{ scale: 0.7, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.7, opacity: 0 }}
            className="ml-0.5 px-1.5 py-0.2 rounded-full bg-amber-500/30 text-amber-200 text-[10px] font-bold"
          >
            {pendingCount} pending
          </motion.span>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
