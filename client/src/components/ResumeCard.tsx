import { useState } from 'react';
import { Laptop, ArrowRight, RotateCcw, Eye, Sparkles } from 'lucide-react';
import { ModalDialog } from './ModalDialog';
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
    <ModalDialog
      labelledBy="resume-card-title"
      onClose={onStartFresh}
      maxWidthClass="max-w-lg"
      panelClassName="border-line-strong border-t-2 border-t-accent"
    >
      <div className="px-5 py-4 bg-surface border-b border-line flex items-center gap-3">
        <div className="w-9 h-9 rounded-lg bg-recessed border border-line text-accent-ink flex items-center justify-center shrink-0">
          <Sparkles className="w-4 h-4" aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <h3 id="resume-card-title" className="text-sm font-semibold text-ink">
            Exact Session Found
          </h3>
          <p className="font-mono text-[11px] text-ink-muted flex items-center gap-1.5 mt-0.5 truncate">
            <Laptop className="w-3.5 h-3.5 text-accent-ink shrink-0" aria-hidden="true" />
            <span>
              Synced from <strong className="text-ink">{candidate.deviceName}</strong> ·{' '}
              {formatTimeAgo(candidate.updatedAt)}
            </span>
          </p>
        </div>
      </div>

      <div className="p-5 space-y-4">
        <p className="text-sm text-ink leading-relaxed">
          You were editing <strong className="font-semibold">&apos;{dashboardTitle}&apos;</strong> on{' '}
          <strong className="font-mono text-accent-ink">{candidate.deviceName}</strong> at{' '}
          <strong className="font-mono text-ink">{stepLabel}</strong> with{' '}
          <strong className="font-mono text-copper-ink">
            {candidate.snapshot.unsavedCount} unsaved changes
          </strong>
          , {formatTimeAgo(candidate.updatedAt)}.
        </p>

        {/* Live mini-thumbnail of widget layout */}
        <div className="p-3 rounded-lg bg-recessed border border-line">
          <div className="font-mono text-[11px] uppercase tracking-[0.06em] text-ink-subtle mb-2">
            Live Dashboard Thumbnail ({widgets.length} widgets)
          </div>
          <div className="grid grid-cols-12 gap-1.5 min-h-[84px]">
            {widgets.slice(0, 6).map((w) => {
              const selected = candidate.snapshot.selectedWidgetIds.includes(w.id);
              return (
                <div
                  key={w.id}
                  style={{
                    gridColumn: `span ${Math.min(12, Math.max(2, w.layout.w))} / span ${Math.min(12, Math.max(2, w.layout.w))}`,
                  }}
                  className={`rounded-md p-1.5 text-[11px] font-mono truncate border ${
                    selected
                      ? 'bg-elevated border-copper/80 border-l-2 border-l-copper text-ink font-medium'
                      : 'bg-surface border-line text-ink-muted'
                  }`}
                >
                  {w.title}
                </div>
              );
            })}
          </div>
        </div>

        {previewOpen && (
          <div className="p-3 rounded-lg bg-recessed border border-line text-[11px] font-mono text-accent-ink max-h-40 overflow-auto thin-scrollbar">
            <pre>{JSON.stringify(candidate.snapshot, null, 2)}</pre>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <button
            type="button"
            onClick={onResumeExact}
            className="flex-1 min-h-[40px] py-2 px-4 rounded-lg bg-accent hover:bg-accent-hover text-xs font-semibold text-on-accent flex items-center justify-center gap-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            <span>Resume exactly</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onStartFresh}
            className="min-h-[40px] py-2 px-3.5 rounded-lg bg-surface hover:bg-subtle border border-line text-xs font-medium text-ink flex items-center gap-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Start fresh</span>
          </button>
          <button
            type="button"
            aria-expanded={previewOpen}
            onClick={() => setPreviewOpen((v) => !v)}
            className="min-h-[40px] py-2 px-3.5 rounded-lg bg-app border border-line hover:border-line-strong text-xs font-mono font-medium text-ink-muted hover:text-ink flex items-center gap-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            <Eye className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{previewOpen ? 'Hide' : 'Preview'}</span>
          </button>
        </div>
      </div>
    </ModalDialog>
  );
}
