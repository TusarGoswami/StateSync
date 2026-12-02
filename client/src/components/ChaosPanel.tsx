import { motion, AnimatePresence } from 'framer-motion';
import {
  Zap,
  WifiOff,
  Wifi,
  Gauge,
  Skull,
  GitFork,
  Trash2,
  X,
} from 'lucide-react';

interface Props {
  open: boolean;
  onClose: () => void;
  simulatedOffline: boolean;
  slowNetwork: boolean;
  onToggleOffline: () => void;
  onToggleSlowNetwork: () => void;
  onSimulateCrash: () => void;
  onCreateConflict: () => void;
  onClearLocalCache: () => void;
}

export function ChaosPanel({
  open,
  onClose,
  simulatedOffline,
  slowNetwork,
  onToggleOffline,
  onToggleSlowNetwork,
  onSimulateCrash,
  onCreateConflict,
  onClearLocalCache,
}: Props) {
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-start justify-center pt-20 p-4">
          <motion.div
            initial={{ opacity: 0, y: -16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.97 }}
            className="w-full max-w-lg rounded-2xl bg-slate-900 border border-slate-700/80 shadow-2xl overflow-hidden"
          >
            <div className="p-4 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-rose-500/15 text-rose-400 flex items-center justify-center">
                  <Zap className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-white">Chaos Engineering Drawer</h3>
                  <p className="text-[11px] text-slate-400">
                    Stress-test offline resilience, CRDT merge & conflict recovery (Ctrl+K)
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-2">
              <button
                type="button"
                onClick={onToggleOffline}
                className={`w-full p-3 rounded-xl border text-left flex items-center justify-between transition-colors ${
                  simulatedOffline
                    ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-200'
                    : 'bg-slate-950/70 border-slate-800 hover:border-rose-500/40 text-slate-200'
                }`}
              >
                <div className="flex items-center gap-3">
                  {simulatedOffline ? (
                    <Wifi className="w-4 h-4 text-emerald-400" />
                  ) : (
                    <WifiOff className="w-4 h-4 text-rose-400" />
                  )}
                  <div>
                    <div className="text-xs font-semibold">
                      {simulatedOffline ? 'Reconnect Network' : 'Go Offline (Simulated)'}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Disconnects WebSocket; edits continue locally in IndexedDB
                    </div>
                  </div>
                </div>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                  {simulatedOffline ? 'OFFLINE' : 'ONLINE'}
                </span>
              </button>

              <button
                type="button"
                onClick={onToggleSlowNetwork}
                className={`w-full p-3 rounded-xl border text-left flex items-center justify-between transition-colors ${
                  slowNetwork
                    ? 'bg-amber-500/10 border-amber-500/40 text-amber-200'
                    : 'bg-slate-950/70 border-slate-800 hover:border-amber-500/40 text-slate-200'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Gauge className="w-4 h-4 text-amber-400" />
                  <div>
                    <div className="text-xs font-semibold">
                      {slowNetwork ? 'Disable Slow Network (3G)' : 'Slow Network (1500ms Latency)'}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Simulates high-latency sync bursts
                    </div>
                  </div>
                </div>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                  {slowNetwork ? '3G' : 'FAST'}
                </span>
              </button>

              <button
                type="button"
                onClick={onCreateConflict}
                className="w-full p-3 rounded-xl bg-slate-950/70 border border-slate-800 hover:border-indigo-500/40 text-left flex items-center gap-3 transition-colors"
              >
                <GitFork className="w-4 h-4 text-indigo-400" />
                <div>
                  <div className="text-xs font-semibold text-slate-200">
                    Create Workflow/UI Conflict
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Injects a concurrent edit from simulated Tablet B with higher Lamport clock
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={onSimulateCrash}
                className="w-full p-3 rounded-xl bg-slate-950/70 border border-slate-800 hover:border-rose-500/40 text-left flex items-center gap-3 transition-colors"
              >
                <Skull className="w-4 h-4 text-rose-400" />
                <div>
                  <div className="text-xs font-semibold text-slate-200">
                    Simulate Tab Crash (Hard Reload)
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Flushes IndexedDB & reloads page to prove instant state reconstruction
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={onClearLocalCache}
                className="w-full p-3 rounded-xl bg-slate-950/70 border border-slate-800 hover:border-rose-500/40 text-left flex items-center gap-3 transition-colors"
              >
                <Trash2 className="w-4 h-4 text-slate-400" />
                <div>
                  <div className="text-xs font-semibold text-slate-200">Clear Local Cache</div>
                  <div className="text-[11px] text-slate-400">
                    Wipes local IndexedDB namespace (server state remains intact)
                  </div>
                </div>
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
