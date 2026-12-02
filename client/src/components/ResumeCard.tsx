import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Laptop, ArrowRight, RotateCcw, Eye, Sparkles } from 'lucide-react';
import type { RemoteSnapshotRecord } from '../store/snapshotStore';
import type { WidgetItem } from '../types';

const STEP_LABELS: Record<string, string> = {
  template: 'Step 1 (Template)',
  widgets: 'Step 2 (Add Widgets)',
  configure: 'Step 3 (Configure)',
  publish: 'Step 4 (Publish)',
};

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
  const stepLabel = STEP_LABELS[candidate.snapshot.workflowStep] ?? candidate.snapshot.workflowStep;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4"
      >
        <motion.div
          initial={{ scale: 0.95, y: 12 }}
          animate={{ scale: 1, y: 0 }}
          className="w-full max-w-lg rounded-2xl bg-slate-900 border border-indigo-500/40 shadow-2xl overflow-hidden"
        >
          <div className="p-5 bg-gradient-to-r from-indigo-600/20 via-slate-900 to-cyan-600/15 border-b border-slate-800 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center text-indigo-300">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-white">Exact Session Found</h3>
              <p className="text-xs text-slate-400 flex items-center gap-1.5 mt-0.5">
                <Laptop className="w-3.5 h-3.5 text-cyan-400" />
                Synced from <strong className="text-slate-200">{candidate.deviceName}</strong> •{' '}
                {formatTimeAgo(candidate.updatedAt)}
              </p>
            </div>
          </div>

          <div className="p-5 space-y-4">
            <p className="text-sm text-slate-200 leading-relaxed">
              You were editing <strong className="text-white">'{dashboardTitle}'</strong> on{' '}
              <strong className="text-cyan-300">{candidate.deviceName}</strong> at{' '}
              <strong className="text-indigo-300">{stepLabel}</strong> with{' '}
              <strong className="text-amber-300">
                {candidate.snapshot.unsavedCount} unsaved changes
              </strong>
              , {formatTimeAgo(candidate.updatedAt)}.
            </p>

            {/* Live mini-thumbnail of widget layout */}
            <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800">
              <div className="text-[10px] uppercase tracking-wider text-slate-500 mb-2">
                Live Dashboard Thumbnail ({widgets.length} widgets)
              </div>
              <div className="grid grid-cols-12 gap-1.5 h-24">
                {widgets.slice(0, 6).map((w) => {
                  const selected = candidate.snapshot.selectedWidgetIds.includes(w.id);
                  return (
                    <div
                      key={w.id}
                      style={{
                        gridColumn: `span ${Math.min(12, Math.max(2, w.layout.w))} / span ${Math.min(12, Math.max(2, w.layout.w))}`,
                      }}
                      className={`rounded-lg p-1.5 text-[9px] truncate border ${
                        selected
                          ? 'bg-indigo-600/25 border-indigo-400 text-indigo-200'
                          : 'bg-slate-900 border-slate-800 text-slate-400'
                      }`}
                    >
                      {w.title}
                    </div>
                  );
                })}
              </div>
            </div>

            {previewOpen && (
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-[11px] font-mono text-slate-300 max-h-36 overflow-auto">
                <pre>{JSON.stringify(candidate.snapshot, null, 2)}</pre>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={onResumeExact}
                className="flex-1 py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white flex items-center justify-center gap-1.5 transition-colors"
              >
                Resume exactly
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={onStartFresh}
                className="py-2.5 px-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 flex items-center gap-1.5 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Start fresh
              </button>
              <button
                type="button"
                onClick={() => setPreviewOpen((v) => !v)}
                className="py-2.5 px-3.5 rounded-xl bg-slate-950 border border-slate-800 hover:border-slate-700 text-xs font-medium text-slate-300 flex items-center gap-1.5 transition-colors"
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
