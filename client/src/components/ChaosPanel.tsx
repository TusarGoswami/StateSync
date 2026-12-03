import { AnimatePresence } from 'framer-motion';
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
import { ModalDialog } from './ModalDialog';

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
        <ModalDialog
          open={open}
          onClose={onClose}
          closeOnBackdrop
          alignTop
          labelledBy="chaos-panel-title"
          maxWidthClass="max-w-lg"
        >
          <div className="px-4 py-3.5 border-b border-line bg-surface flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-recessed border border-danger/35 text-danger flex items-center justify-center shrink-0">
                <Zap className="w-4 h-4" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h3 id="chaos-panel-title" className="text-sm font-semibold text-ink">
                  Chaos Engineering Drawer
                </h3>
                <p className="font-mono text-[11px] text-ink-muted truncate">
                  Stress-test offline resilience, CRDT merge &amp; conflict recovery (Ctrl+K)
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Chaos Drawer"
              className="min-w-[32px] min-h-[32px] flex items-center justify-center rounded-lg text-ink-muted hover:text-ink hover:bg-subtle transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="p-4 space-y-2">
            <button
              type="button"
              aria-pressed={simulatedOffline}
              onClick={onToggleOffline}
              className={`w-full p-3 rounded-lg border text-left flex items-center justify-between gap-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${
                simulatedOffline
                  ? 'bg-ok/10 border-ok/40 text-ink'
                  : 'bg-surface border-line hover:border-danger/40 text-ink'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                {simulatedOffline ? (
                  <Wifi className="w-4 h-4 text-ok shrink-0" aria-hidden="true" />
                ) : (
                  <WifiOff className="w-4 h-4 text-danger shrink-0" aria-hidden="true" />
                )}
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-ink">
                    {simulatedOffline ? 'Reconnect Network' : 'Go Offline (Simulated)'}
                  </div>
                  <div className="text-xs text-ink-muted">
                    Disconnects WebSocket; edits continue locally in IndexedDB
                  </div>
                </div>
              </div>
              <span
                className={`text-[11px] font-mono px-2 py-0.5 rounded border whitespace-nowrap ${
                  simulatedOffline
                    ? 'bg-danger/10 border-danger/30 text-danger'
                    : 'bg-subtle border-line text-ink-muted'
                }`}
              >
                {simulatedOffline ? 'OFFLINE' : 'ONLINE'}
              </span>
            </button>

            <button
              type="button"
              aria-pressed={slowNetwork}
              onClick={onToggleSlowNetwork}
              className={`w-full p-3 rounded-lg border text-left flex items-center justify-between gap-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${
                slowNetwork
                  ? 'bg-warn/10 border-warn/40 text-ink'
                  : 'bg-surface border-line hover:border-warn/40 text-ink'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <Gauge className="w-4 h-4 text-warn shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-ink">
                    {slowNetwork ? 'Disable Slow Network (3G)' : 'Slow Network (1500ms Latency)'}
                  </div>
                  <div className="text-xs text-ink-muted">
                    Simulates high-latency sync bursts
                  </div>
                </div>
              </div>
              <span
                className={`text-[11px] font-mono px-2 py-0.5 rounded border whitespace-nowrap ${
                  slowNetwork
                    ? 'bg-warn/15 border-warn/35 text-warn'
                    : 'bg-subtle border-line text-ink-muted'
                }`}
              >
                {slowNetwork ? '3G' : 'FAST'}
              </span>
            </button>

            <button
              type="button"
              onClick={onCreateConflict}
              className="w-full p-3 rounded-lg bg-surface border border-line hover:border-copper/60 active:translate-y-px text-left flex items-center gap-3 transition-all duration-150"
            >
              <GitFork className="w-4 h-4 text-copper-ink shrink-0" aria-hidden="true" />
              <div>
                <div className="text-xs font-semibold text-ink">
                  Create Workflow/UI Conflict
                </div>
                <div className="text-xs text-ink-muted">
                  Injects a concurrent edit from simulated Tablet B with higher Lamport clock
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={onSimulateCrash}
              className="w-full p-3 rounded-lg bg-surface border border-line hover:border-danger/50 text-left flex items-center gap-3 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              <Skull className="w-4 h-4 text-danger shrink-0" aria-hidden="true" />
              <div>
                <div className="text-xs font-semibold text-ink">
                  Simulate Tab Crash (Hard Reload)
                </div>
                <div className="text-xs text-ink-muted">
                  Flushes IndexedDB &amp; reloads page to prove instant state reconstruction
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={onClearLocalCache}
              className="w-full p-3 rounded-lg bg-surface border border-line hover:border-line-strong text-left flex items-center gap-3 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              <Trash2 className="w-4 h-4 text-ink-muted shrink-0" aria-hidden="true" />
              <div>
                <div className="text-xs font-semibold text-ink">Clear Local Cache</div>
                <div className="text-xs text-ink-muted">
                  Wipes local IndexedDB namespace (server state remains intact)
                </div>
              </div>
            </button>
          </div>
        </ModalDialog>
      )}
    </AnimatePresence>
  );
}
