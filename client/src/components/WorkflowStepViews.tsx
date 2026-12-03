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
    widgets: ['2 KPIs', 'Line', 'Bar', 'Table'],
  },
  {
    id: 'saas-growth',
    name: 'SaaS Product & Retention',
    desc: 'Activation funnel, DAU/MAU stickiness, cohort churn, and expansion ARR.',
    badge: 'Growth',
    widgets: ['3 KPIs', 'Funnel Line', 'Cohort Bar'],
  },
  {
    id: 'exec-board',
    name: 'Executive Board Pack',
    desc: 'High-level burn rate, runway, net dollar retention, and quarterly targets.',
    badge: 'Minimal',
    widgets: ['Runway KPI', 'Burn Line', 'Targets'],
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
        <div className="font-mono text-[11px] uppercase tracking-[0.08em] text-accent-ink mb-1">
          Stage 01 / Template
        </div>
        <h2 className="font-sans text-lg font-semibold text-ink">Choose a Dashboard Template</h2>
        <p className="text-sm text-ink-muted mt-1">
          Your template choice is synced across devices in your XState workflow snapshot.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        {TEMPLATES.map((t) => {
          const selected = selectedTemplateId === t.id;
          return (
            <button
              key={t.id}
              type="button"
              disabled={disabled}
              aria-pressed={selected}
              onClick={() => onSelectTemplate(t.id)}
              className={`text-left p-5 rounded-[10px] border transition-all duration-150 flex flex-col justify-between gap-4 ${
                selected
                  ? 'bg-elevated border-copper/80 border-l-2 border-l-copper surface-selected'
                  : 'bg-surface border-line hover:border-line-strong hover:bg-elevated hover:-translate-y-[1px] surface-card'
              } disabled:opacity-60`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span
                    className={`font-mono text-[10px] uppercase tracking-[0.06em] font-medium px-2 py-0.5 rounded border ${
                      selected
                        ? 'bg-copper/15 border-copper/40 text-copper-ink'
                        : 'bg-recessed border-line text-ink-muted'
                    }`}
                  >
                    {t.badge}
                  </span>
                  {selected && (
                    <Check
                      className="w-4 h-4 text-copper-ink shrink-0"
                      aria-hidden="true"
                    />
                  )}
                </div>
                <h3 className="text-sm font-semibold text-ink">{t.name}</h3>
                <p className="text-xs text-ink-muted mt-1.5 leading-relaxed">{t.desc}</p>
              </div>
              <div className="flex flex-wrap gap-1.5 pt-2.5 border-t border-line">
                {t.widgets.map((chip) => (
                  <span
                    key={chip}
                    className="px-2 py-0.5 rounded bg-recessed border border-line font-mono text-[11px] text-ink-muted"
                  >
                    {chip}
                  </span>
                ))}
              </div>
            </button>
          );
        })}
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={onNext}
          className="min-h-[38px] px-4 py-2 rounded-lg bg-accent hover:bg-accent-hover active:scale-[0.98] text-xs font-semibold text-on-accent transition-all duration-150"
        >
          Continue to Add Widgets →
        </button>
      </div>
    </div>
  );
}

function validatePercent(value: number): string | null {
  if (!Number.isFinite(value)) return 'Enter a numeric percentage.';
  if (value < 0 || value > 100) return 'Must be between 0% and 100%.';
  return null;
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
  const marginError = validatePercent(draft.targetMarginPct);
  const taxError = validatePercent(draft.taxRatePct);

  const safeMargin = Number.isFinite(draft.targetMarginPct)
    ? Math.min(100, Math.max(0, draft.targetMarginPct))
    : 0;
  const safeTax = Number.isFinite(draft.taxRatePct)
    ? Math.min(100, Math.max(0, draft.taxRatePct))
    : 0;
  const projectedNet = Math.round(142850 * (safeMargin / 100) * (1 - safeTax / 100));

  return (
    <div className="max-w-2xl mx-auto py-8 px-4 space-y-6">
      <div>
        <div className="font-mono text-[11px] uppercase tracking-[0.08em] text-accent-ink mb-1">
          Stage 03 / Assumptions
        </div>
        <h2 className="font-sans text-lg font-semibold text-ink">
          Configure Financial Assumptions
        </h2>
        <p className="text-sm text-ink-muted mt-1">
          Unsaved draft calculations and notes are captured every ~500ms into IndexedDB &amp;
          synced via Lamport clock.
        </p>
      </div>

      <div className="p-5 sm:p-6 rounded-[10px] bg-elevated border border-line-strong border-t-2 border-t-accent surface-card space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="cfg-margin"
              className="block font-mono text-[11px] uppercase tracking-[0.06em] text-ink-muted mb-1.5"
            >
              Target Gross Margin (%)
            </label>
            <input
              id="cfg-margin"
              type="number"
              min={0}
              max={100}
              step="0.5"
              disabled={disabled}
              aria-invalid={Boolean(marginError)}
              aria-describedby={marginError ? 'cfg-margin-error' : undefined}
              value={Number.isFinite(draft.targetMarginPct) ? draft.targetMarginPct : ''}
              onChange={(e) => onChangeDraft({ targetMarginPct: Number(e.target.value) })}
              className={`w-full px-3 py-2 rounded-lg bg-recessed border font-mono text-sm text-ink tabular-nums disabled:opacity-50 focus:outline-none transition-colors duration-150 ${
                marginError ? 'border-danger' : 'border-line focus:border-accent-ink'
              }`}
            />
            {marginError && (
              <p
                id="cfg-margin-error"
                role="alert"
                className="mt-1.5 text-xs text-danger"
              >
                {marginError}
              </p>
            )}
          </div>
          <div>
            <label
              htmlFor="cfg-tax"
              className="block font-mono text-[11px] uppercase tracking-[0.06em] text-ink-muted mb-1.5"
            >
              Effective Tax Rate (%)
            </label>
            <input
              id="cfg-tax"
              type="number"
              min={0}
              max={100}
              step="0.5"
              disabled={disabled}
              aria-invalid={Boolean(taxError)}
              aria-describedby={taxError ? 'cfg-tax-error' : undefined}
              value={Number.isFinite(draft.taxRatePct) ? draft.taxRatePct : ''}
              onChange={(e) => onChangeDraft({ taxRatePct: Number(e.target.value) })}
              className={`w-full px-3 py-2 rounded-lg bg-recessed border font-mono text-sm text-ink tabular-nums disabled:opacity-50 focus:outline-none transition-colors duration-150 ${
                taxError ? 'border-danger' : 'border-line focus:border-accent-ink'
              }`}
            />
            {taxError && (
              <p
                id="cfg-tax-error"
                role="alert"
                className="mt-1.5 text-xs text-danger"
              >
                {taxError}
              </p>
            )}
          </div>
        </div>

        <div className="p-4 rounded-lg bg-recessed border border-line border-l-2 border-l-accent flex flex-wrap items-center justify-between gap-2">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-medium text-ink">
              <Sparkles
                className="w-3.5 h-3.5 text-accent-ink shrink-0"
                aria-hidden="true"
              />
              <span>Live Draft Calculation (Projected Net MRR)</span>
            </div>
            <div className="text-xs font-mono tabular-nums text-ink-muted">
              $142,850 × {safeMargin}% × (1 − {safeTax}%)
            </div>
          </div>
          <span className="text-lg font-semibold font-mono text-accent-ink tabular-nums">
            ${projectedNet.toLocaleString()}
          </span>
        </div>

        <div>
          <label
            htmlFor="cfg-notes"
            className="block font-mono text-[11px] uppercase tracking-[0.06em] text-ink-muted mb-1.5"
          >
            Analyst Scratchpad / Notes
          </label>
          <textarea
            id="cfg-notes"
            rows={4}
            disabled={disabled}
            value={draft.notes}
            onChange={(e) => onChangeDraft({ notes: e.target.value })}
            className="w-full px-3 py-2 rounded-lg bg-recessed border border-line text-sm text-ink focus:outline-none focus:border-accent-ink disabled:opacity-50 transition-colors duration-150"
          />
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={onNext}
          className="min-h-[38px] px-4 py-2 rounded-lg bg-accent hover:bg-accent-hover active:scale-[0.98] text-xs font-semibold text-on-accent transition-all duration-150"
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
      <div className="p-5 sm:p-6 rounded-[10px] bg-elevated border border-line-strong border-t-2 border-t-accent surface-card space-y-5">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-recessed border border-line text-accent-ink flex items-center justify-center shrink-0">
            <Rocket className="w-4 h-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-ink-subtle">
              Stage 04 / Deployment
            </div>
            <h2 className="font-sans text-base font-semibold text-ink truncate">
              Publish &ldquo;{dashboardTitle}&rdquo;
            </h2>
            <p className="text-xs font-mono text-ink-muted mt-0.5">
              {widgetCount} widgets ready · Protected by idempotency key
            </p>
          </div>
        </div>

        {published && (
          <div
            role="status"
            className="p-3 rounded-lg bg-ok/12 border border-ok/35 text-ok text-xs font-mono flex items-center gap-2"
          >
            <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              Published {publishedAt ? `at ${new Date(publishedAt).toLocaleTimeString()}` : 'successfully'}
            </span>
          </div>
        )}

        {isViewer && (
          <div
            role="note"
            className="p-3 rounded-lg bg-warn/12 border border-warn/35 text-warn text-xs flex items-center gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Viewer role is read-only. Switch to Editor or Owner to publish.</span>
          </div>
        )}

        <button
          type="button"
          disabled={isViewer}
          onClick={onPublish}
          className="w-full min-h-[42px] py-2.5 px-4 rounded-lg bg-accent hover:bg-accent-hover active:scale-[0.98] disabled:opacity-40 text-xs sm:text-sm font-semibold text-on-accent flex items-center justify-center gap-2 transition-all duration-150"
        >
          <Rocket className="w-4 h-4" aria-hidden="true" />
          <span>Publish Dashboard (Offline-Safe)</span>
        </button>

        {queue.length > 0 && (
          <div className="pt-4 border-t border-line space-y-2">
            <div className="font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-ink-subtle">
              Pending Action Queue (Idempotent)
            </div>
            {queue
              .slice(-4)
              .reverse()
              .map((q) => (
                <div
                  key={q.idempotencyKey}
                  className="flex items-center justify-between text-xs p-2.5 rounded-lg bg-recessed border border-line"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <Clock
                      className="w-3.5 h-3.5 text-accent-ink shrink-0"
                      aria-hidden="true"
                    />
                    <span className="font-mono font-medium text-ink uppercase">{q.actionType}</span>
                    <span className="font-mono text-[11px] text-ink-muted truncate">
                      {q.idempotencyKey.slice(0, 8)}
                    </span>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded border font-mono text-[11px] font-medium whitespace-nowrap ${
                      q.status === 'completed'
                        ? 'bg-ok/12 border-ok/35 text-ok'
                        : q.status === 'queued'
                          ? 'bg-warn/12 border-warn/35 text-warn'
                          : 'bg-danger/12 border-danger/35 text-danger'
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
