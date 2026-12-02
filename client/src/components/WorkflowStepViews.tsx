import { Check, Rocket, Clock, AlertCircle, Sparkles } from 'lucide-react';
import type { DraftCalculations } from '../store/snapshotStore';
import type { QueuedAction } from '../store/pendingActionsStore';
import type { UserRole } from '../types';

const TEMPLATES = [
  {
    id: 'sales-analytics',
    name: 'Sales & Revenue Analytics',
    desc: 'MRR KPIs, 6-month revenue trend, regional breakdown, and enterprise deals table.',
    badge: 'Recommended',
  },
  {
    id: 'saas-growth',
    name: 'SaaS Product & Retention',
    desc: 'Activation funnel, DAU/MAU stickiness, cohort churn, and expansion ARR.',
    badge: 'Growth',
  },
  {
    id: 'exec-board',
    name: 'Executive Board Pack',
    desc: 'High-level burn rate, runway, net dollar retention, and quarterly targets.',
    badge: 'Minimal',
  },
];

export function TemplateStepView({
  selectedTemplateId,
  onSelectTemplate,
  onNext,
  disabled,
}: {
  selectedTemplateId: string;
  onSelectTemplate: (id: string) => void;
  onNext: () => void;
  disabled: boolean;
}) {
  return (
    <div className="max-w-3xl mx-auto py-8 px-4 space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-slate-100">Choose a Dashboard Template</h2>
        <p className="text-xs text-slate-400 mt-1">
          Your template choice is synced across devices in your XState workflow snapshot.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {TEMPLATES.map((t) => {
          const selected = selectedTemplateId === t.id;
          return (
            <button
              key={t.id}
              type="button"
              disabled={disabled}
              onClick={() => onSelectTemplate(t.id)}
              className={`text-left p-5 rounded-2xl border transition-all flex flex-col justify-between gap-4 ${
                selected
                  ? 'bg-indigo-600/15 border-indigo-500 ring-2 ring-indigo-500/25'
                  : 'bg-slate-900/70 border-slate-800 hover:border-slate-700'
              } disabled:opacity-60`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300">
                    {t.badge}
                  </span>
                  {selected && <Check className="w-4 h-4 text-indigo-400" />}
                </div>
                <h3 className="text-sm font-semibold text-slate-100">{t.name}</h3>
                <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">{t.desc}</p>
              </div>
            </button>
          );
        })}
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={onNext}
          className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white"
        >
          Continue to Add Widgets →
        </button>
      </div>
    </div>
  );
}

export function ConfigureStepView({
  draft,
  onChangeDraft,
  onNext,
  disabled,
}: {
  draft: DraftCalculations;
  onChangeDraft: (patch: Partial<DraftCalculations>) => void;
  onNext: () => void;
  disabled: boolean;
}) {
  const projectedNet = (142850 * (draft.targetMarginPct / 100) * (1 - draft.taxRatePct / 100)).toFixed(0);

  return (
    <div className="max-w-2xl mx-auto py-8 px-4 space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-slate-100">Configure Financial Assumptions</h2>
        <p className="text-xs text-slate-400 mt-1">
          Unsaved draft calculations and notes are captured every ~500ms into IndexedDB & synced via
          Lamport clock.
        </p>
      </div>

      <div className="p-6 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">
              Target Gross Margin (%)
            </label>
            <input
              type="number"
              disabled={disabled}
              value={draft.targetMarginPct}
              onChange={(e) => onChangeDraft({ targetMarginPct: Number(e.target.value) })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950/80 border border-slate-800 text-sm focus:outline-none focus:border-indigo-500 disabled:opacity-50"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">
              Effective Tax Rate (%)
            </label>
            <input
              type="number"
              step="0.5"
              disabled={disabled}
              value={draft.taxRatePct}
              onChange={(e) => onChangeDraft({ taxRatePct: Number(e.target.value) })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950/80 border border-slate-800 text-sm focus:outline-none focus:border-indigo-500 disabled:opacity-50"
            />
          </div>
        </div>

        <div className="p-4 rounded-xl bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs text-indigo-200">
            <Sparkles className="w-4 h-4 text-indigo-400" />
            <span>Live Draft Calculation (Projected Net MRR)</span>
          </div>
          <span className="text-lg font-bold font-mono text-white">
            ${Number(projectedNet).toLocaleString()}
          </span>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-400 mb-1.5">
            Analyst Scratchpad / Notes
          </label>
          <textarea
            rows={4}
            disabled={disabled}
            value={draft.notes}
            onChange={(e) => onChangeDraft({ notes: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950/80 border border-slate-800 text-sm focus:outline-none focus:border-indigo-500 disabled:opacity-50"
          />
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={onNext}
          className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white"
        >
          Continue to Publish →
        </button>
      </div>
    </div>
  );
}

export function PublishStepView({
  dashboardTitle,
  widgetCount,
  published,
  publishedAt,
  role,
  queue,
  onPublish,
}: {
  dashboardTitle: string;
  widgetCount: number;
  published: boolean;
  publishedAt?: string;
  role: UserRole;
  queue: QueuedAction[];
  onPublish: () => void;
}) {
  const isViewer = role === 'viewer';

  return (
    <div className="max-w-xl mx-auto py-8 px-4 space-y-6">
      <div className="p-6 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-500/15 text-indigo-400 flex items-center justify-center">
            <Rocket className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-100">Publish "{dashboardTitle}"</h2>
            <p className="text-xs text-slate-400">
              {widgetCount} widgets ready • Protected by idempotency key
            </p>
          </div>
        </div>

        {published && (
          <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2">
            <Check className="w-4 h-4 shrink-0" />
            <span>
              Published {publishedAt ? `at ${new Date(publishedAt).toLocaleTimeString()}` : 'successfully'}
            </span>
          </div>
        )}

        {isViewer && (
          <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>Viewer role is read-only. Switch to Editor or Owner to publish.</span>
          </div>
        )}

        <button
          type="button"
          disabled={isViewer}
          onClick={onPublish}
          className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-600 hover:from-indigo-500 hover:to-cyan-500 disabled:opacity-40 text-sm font-semibold text-white flex items-center justify-center gap-2 transition-all"
        >
          <Rocket className="w-4 h-4" />
          Publish Dashboard (Offline-Safe)
        </button>

        {queue.length > 0 && (
          <div className="pt-4 border-t border-slate-800 space-y-2">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Pending Action Queue (Idempotent)
            </div>
            {queue.slice(-4).reverse().map((q) => (
              <div
                key={q.idempotencyKey}
                className="flex items-center justify-between text-xs p-2.5 rounded-xl bg-slate-950/60 border border-slate-800/80"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <Clock className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                  <span className="font-medium text-slate-200 uppercase">{q.actionType}</span>
                  <span className="font-mono text-[10px] text-slate-500 truncate">
                    {q.idempotencyKey.slice(0, 8)}
                  </span>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                    q.status === 'completed'
                      ? 'bg-emerald-500/15 text-emerald-300'
                      : q.status === 'queued'
                        ? 'bg-amber-500/15 text-amber-300'
                        : 'bg-rose-500/15 text-rose-300'
                  }`}
                >
                  {q.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
