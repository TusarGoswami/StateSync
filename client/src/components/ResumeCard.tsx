import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Laptop, ArrowRight, RotateCcw, Eye, Sparkles } from 'lucide-react';
import type { RemoteSnapshotRecord } from '../store/snapshotStore';
import type { WidgetItem } from '../types';

function formatTimeAgo(iso: string): string {
  const diffSec = Math.max(1, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return `${diffSec}s ago`;
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.floor(mins / 60);
  return `${hrs}h ago`;
}

interface Props {
  candidate: RemoteSnapshotRecord;
  dashboardTitle: string;
  widgets: WidgetItem[];
  onResumeExact: () => void;
  onStartFresh: () => void;
}

export function ResumeCard({
  candidate,
  dashboardTitle,
  widgets,
  onResumeExact,
  onStartFresh,
}: Props) {
  const [previewOpen, setPreviewOpen] = useState(false);
  const snap = candidate.snapshot;
  const activeApp = snap.activeApp ?? 'dashboard';

  const summaryLine =
    activeApp === 'snake'
      ? `You were playing Snake (Score ${snap.snakeState?.score ?? 0}, ${snap.snakeState?.tickCount ?? 0} moves) on ${candidate.deviceName}`
      : activeApp === 'code'
        ? `You were editing ${snap.codeState?.activeFile ?? 'app.ts'} at Line ${snap.codeState?.cursorLine ?? 1} on ${candidate.deviceName}`
        : `You were editing '${dashboardTitle}' at Step (${snap.workflowStep}) on ${candidate.deviceName}`;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 bg-app/80 backdrop-blur-sm flex items-center justify-center p-4"
      >
        <motion.div
          initial={{ scale: 0.96, y: 10 }}
          animate={{ scale: 1, y: 0 }}
          className="w-full max-w-lg rounded-2xl bg-surface border border-accent/40 shadow-2xl overflow-hidden"
        >
          <div className="p-5 bg-elevated border-b border-line flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-accent/15 border border-accent/30 flex items-center justify-center text-accent">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-ink">Welcome back! Pick up where you left off?</h3>
              <p className="text-xs text-ink-muted flex items-center gap-1.5 mt-0.5">
                <Laptop className="w-3.5 h-3.5 text-accent" />
                From <strong className="text-ink">{candidate.deviceName}</strong> •{' '}
                {formatTimeAgo(candidate.updatedAt)}
              </p>
            </div>
          </div>

          <div className="p-5 space-y-4">
            <p className="text-sm text-ink leading-relaxed">
              {summaryLine}, {formatTimeAgo(candidate.updatedAt)}.
            </p>

            {/* Live Thumbnail */}
            <div className="p-3 rounded-xl bg-app border border-line">
              {activeApp === 'snake' ? (
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-ink">🐍 Snake Game (Will open Paused)</span>
                  <span className="font-mono text-accent font-bold">
                    Score: {snap.snakeState?.score ?? 0}
                  </span>
                </div>
              ) : activeApp === 'code' ? (
                <div className="space-y-1 text-xs font-mono">
                  <div className="text-ink-muted">
                    💻 {snap.codeState?.activeFile ?? 'app.ts'} — Line {snap.codeState?.cursorLine ?? 1}
                  </div>
                  <div className="text-ink truncate">
                    {snap.codeState?.previewText || '// Unsaved code ready to restore'}
                  </div>
                </div>
              ) : (
                <div>
                  <div className="text-[10px] uppercase tracking-wider text-ink-subtle mb-2">
                    Dashboard Preview ({widgets.length} widgets)
                  </div>
                  <div className="grid grid-cols-12 gap-1.5 h-16">
                    {widgets.slice(0, 6).map((w) => (
                      <div
                        key={w.id}
                        style={{
                          gridColumn: `span ${Math.min(12, Math.max(2, w.layout.w))} / span ${Math.min(12, Math.max(2, w.layout.w))}`,
                        }}
                        className="rounded-lg p-1.5 text-[9px] truncate border bg-surface border-line text-ink-muted"
                      >
                        {w.title}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {previewOpen && (
              <div className="p-3 rounded-xl bg-app border border-line text-[11px] font-mono text-ink-muted max-h-36 overflow-auto">
                <pre>{JSON.stringify(candidate.snapshot, null, 2)}</pre>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={onResumeExact}
                className="flex-1 py-2.5 px-4 rounded-xl bg-accent hover:bg-accent-hover text-xs font-semibold text-ink-inv flex items-center justify-center gap-1.5 transition-colors"
              >
                Resume Exactly
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={onStartFresh}
                className="py-2.5 px-3.5 rounded-xl bg-elevated border border-line hover:border-line-strong text-xs font-medium text-ink flex items-center gap-1.5 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Start Fresh
              </button>
              <button
                type="button"
                onClick={() => setPreviewOpen((v) => !v)}
                className="py-2.5 px-3.5 rounded-xl bg-app border border-line hover:border-line-strong text-xs font-medium text-ink-muted flex items-center gap-1.5 transition-colors"
              >
                <Eye className="w-3.5 h-3.5" />
                {previewOpen ? 'Hide' : 'Preview'}
              </button>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
