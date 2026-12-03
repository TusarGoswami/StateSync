import { motion } from 'framer-motion';
import { GitMerge, AlertTriangle, Laptop, Tablet } from 'lucide-react';
import type { RemoteSnapshotRecord, SessionSnapshotData } from '../store/snapshotStore';

interface Props {
  localSnapshot: SessionSnapshotData;
  localLamport: number;
  localDeviceName: string;
  remoteRecord: RemoteSnapshotRecord;
  onResolve: (resolved: SessionSnapshotData, strategy: 'keep_mine' | 'take_theirs' | 'merge') => void;
}

export function ConflictResolverModal({
  localSnapshot,
  localDeviceName,
  remoteRecord,
  onResolve,
}: Props) {
  const theirs = remoteRecord.snapshot;
  const isSnake = localSnapshot.activeApp === 'snake';

  const handleSmartMerge = () => {
    const merged: SessionSnapshotData = {
      ...localSnapshot,
      // For Snake, pick higher score if merging; for Dashboard, combine draft notes & step
      snakeState: isSnake
        ? (localSnapshot.snakeState.score >= (theirs.snakeState?.score ?? 0)
            ? { ...localSnapshot.snakeState, paused: true }
            : { ...(theirs.snakeState ?? localSnapshot.snakeState), paused: true })
        : localSnapshot.snakeState,
      draftCalculations: {
        targetMarginPct:
          theirs.draftCalculations?.targetMarginPct ??
          localSnapshot.draftCalculations.targetMarginPct,
        taxRatePct:
          theirs.draftCalculations?.taxRatePct ?? localSnapshot.draftCalculations.taxRatePct,
        notes: localSnapshot.draftCalculations.notes,
      },
    };
    onResolve(merged, 'merge');
  };

  return (
    <div className="fixed inset-0 z-50 bg-app/80 backdrop-blur-sm flex items-center justify-center p-4">
      <motion.div
        initial={{ scale: 0.96, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="w-full max-w-xl rounded-2xl bg-surface border border-warn/40 shadow-2xl overflow-hidden"
      >
        <div className="p-5 bg-warn/10 border-b border-line flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-warn/20 text-warn flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-ink">
              Two devices made different changes
            </h3>
            <p className="text-xs text-ink-muted">
              Which version do you want to keep? Pick a device below.
            </p>
          </div>
        </div>

        <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Card 1: This Device */}
          <div className="p-4 rounded-xl bg-app border border-accent/40 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-accent">
                <Laptop className="w-4 h-4" />
                This Device ({localDeviceName})
              </div>
              <div className="text-xs text-ink-muted space-y-1">
                {isSnake ? (
                  <>
                    <div>🐍 Snake Score: <strong className="text-ink">{localSnapshot.snakeState.score}</strong></div>
                    <div>Moves: <strong className="text-ink">{localSnapshot.snakeState.tickCount}</strong></div>
                  </>
                ) : (
                  <>
                    <div>Step: <strong className="text-ink capitalize">{localSnapshot.workflowStep}</strong></div>
                    <div>Margin: <strong className="text-ink">{localSnapshot.draftCalculations.targetMarginPct}%</strong></div>
                  </>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => onResolve(localSnapshot, 'keep_mine')}
              className="w-full py-2 rounded-xl bg-accent hover:bg-accent-hover text-xs font-semibold text-ink-inv"
            >
              Keep This Device
            </button>
          </div>

          {/* Card 2: Other Device */}
          <div className="p-4 rounded-xl bg-app border border-line flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-ok">
                <Tablet className="w-4 h-4" />
                Other Device ({remoteRecord.deviceName})
              </div>
              <div className="text-xs text-ink-muted space-y-1">
                {isSnake ? (
                  <>
                    <div>🐍 Snake Score: <strong className="text-ink">{theirs.snakeState?.score ?? 0}</strong></div>
                    <div>Moves: <strong className="text-ink">{theirs.snakeState?.tickCount ?? 0}</strong></div>
                  </>
                ) : (
                  <>
                    <div>Step: <strong className="text-ink capitalize">{theirs.workflowStep}</strong></div>
                    <div>Margin: <strong className="text-ink">{theirs.draftCalculations?.targetMarginPct ?? 28}%</strong></div>
                  </>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                onResolve(
                  {
                    ...theirs,
                    snakeState: { ...(theirs.snakeState ?? localSnapshot.snakeState), paused: true },
                  },
                  'take_theirs'
                )
              }
              className="w-full py-2 rounded-xl bg-ok/15 hover:bg-ok/25 border border-ok/40 text-xs font-semibold text-ok"
            >
              Use Other Device
            </button>
          </div>
        </div>

        <div className="px-5 pb-4 flex justify-end">
          <button
            type="button"
            onClick={handleSmartMerge}
            className="px-4 py-2 rounded-xl bg-elevated border border-line hover:border-line-strong text-xs font-medium text-ink flex items-center gap-1.5"
          >
            <GitMerge className="w-3.5 h-3.5 text-accent" />
            Smart Merge Both
          </button>
        </div>
      </motion.div>
    </div>
  );
}
