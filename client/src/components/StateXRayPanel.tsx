import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShieldCheck, Check, X, Code2 } from 'lucide-react';
import type { SessionSnapshotData } from '../store/snapshotStore';
import type { QueuedAction } from '../store/pendingActionsStore';

interface Props {
  open: boolean;
  onClose: () => void;
  snapshot: SessionSnapshotData;
  version: number;
  lamportClock: number;
  queue: QueuedAction[];
  isSynced: boolean;
}

export function StateXRayPanel({
  open,
  onClose,
  snapshot,
  version,
  lamportClock,
  queue,
  isSynced,
}: Props) {
  const [showRaw, setShowRaw] = useState(false);

  const queuedCount = queue.filter((q) => q.status === 'queued').length;

  const ticks = [
    {
      label: 'Active Workspace',
      value:
        snapshot.activeApp === 'snake'
          ? 'Snake Game'
          : snapshot.activeApp === 'code'
            ? 'Code Editor'
            : 'Dashboard Designer',
      ok: true,
    },
    {
      label: 'Snake Progress',
      value: `Score ${snapshot.snakeState.score} • ${snapshot.snakeState.tickCount} moves`,
      ok: true,
    },
    {
      label: 'Code Cursor & File',
      value: `${snapshot.codeState.activeFile} • Line ${snapshot.codeState.cursorLine}`,
      ok: true,
    },
    {
      label: 'Dashboard Step & Role',
      value: `${snapshot.workflowStep} (${snapshot.role})`,
      ok: true,
    },
    {
      label: 'Local IndexedDB Backup',
      value: 'Saved automatically',
      ok: true,
    },
    {
      label: 'Cloud Sync',
      value: isSynced ? 'Up to date' : 'Waiting for connection',
      ok: isSynced,
    },
    {
      label: 'Queued Actions',
      value: queuedCount > 0 ? `${queuedCount} waiting to run` : 'None pending',
      ok: queuedCount === 0,
    },
  ];

  return (
    <AnimatePresence>
      {open && (
        <motion.aside
          initial={{ x: 360, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: 360, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 320, damping: 30 }}
          className="fixed top-14 right-0 bottom-0 w-80 sm:w-96 z-40 bg-surface/95 backdrop-blur-xl border-l border-line flex flex-col shadow-2xl"
        >
          <div className="p-4 border-b border-line flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-ok" />
              <div>
                <h3 className="text-sm font-semibold text-ink">What&apos;s Saved</h3>
                <p className="text-[11px] text-ink-muted">
                  Auto-saved every 0.5s • {snapshot.unsavedCount} unsaved
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setShowRaw((v) => !v)}
                className="px-2 py-1 rounded-md text-[11px] font-mono text-ink-muted hover:text-ink hover:bg-elevated flex items-center gap-1"
                title="Toggle raw state JSON"
              >
                <Code2 className="w-3.5 h-3.5" />
                {showRaw ? 'Simple' : 'JSON'}
              </button>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-lg text-ink-muted hover:text-ink hover:bg-elevated"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-auto p-3.5 space-y-2.5">
            {showRaw ? (
              <pre className="p-3 rounded-xl bg-app border border-line text-[10px] font-mono text-ink-muted overflow-auto">
                {JSON.stringify({ version, lamportClock, snapshot, queue: queue.slice(-3) }, null, 2)}
              </pre>
            ) : (
              ticks.map((item) => (
                <div
                  key={item.label}
                  className="p-3 rounded-xl bg-app border border-line flex items-center justify-between gap-2"
                >
                  <div>
                    <div className="text-xs font-semibold text-ink">{item.label}</div>
                    <div className="text-[11px] text-ink-muted mt-0.5">{item.value}</div>
                  </div>
                  <span
                    className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${
                      item.ok ? 'bg-ok/15 text-ok' : 'bg-warn/15 text-warn'
                    }`}
                  >
                    <Check className="w-3.5 h-3.5" />
                  </span>
                </div>
              ))
            )}
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
