import {
  LayoutTemplate,
  Boxes,
  SlidersHorizontal,
  Rocket,
  Shield,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { UserRole, WorkflowStep } from '../types';

const STEPS: Array<{
  id: WorkflowStep;
  index: string;
  label: string;
  icon: typeof LayoutTemplate;
}> = [
  { id: 'template', index: '01', label: 'Template', icon: LayoutTemplate },
  { id: 'widgets', index: '02', label: 'Widgets', icon: Boxes },
  { id: 'configure', index: '03', label: 'Configure', icon: SlidersHorizontal },
  { id: 'publish', index: '04', label: 'Publish', icon: Rocket },
];

interface Props {
  currentStep: WorkflowStep;
  onSelectStep: (step: WorkflowStep) => void;
  role: UserRole;
  onChangeRole: (role: UserRole) => void;
  zoom: number;
  onChangeZoom: (zoom: number) => void;
}

export function WorkflowStepper({
  currentStep,
  onSelectStep,
  role,
  onChangeRole,
  zoom,
  onChangeZoom,
}: Props) {
  const activeIdx = Math.max(
    0,
    STEPS.findIndex((s) => s.id === currentStep)
  );

  return (
    <nav
      aria-label="Dashboard workflow steps"
      className="min-h-[42px] border-b border-line bg-app px-3 sm:px-4 flex items-center justify-between gap-2 overflow-x-auto thin-scrollbar"
    >
      <div className="flex items-center gap-0.5 sm:gap-1">
        {STEPS.map((step, idx) => {
          const Icon = step.icon;
          const active = currentStep === step.id;
          const completed = idx < activeIdx;
          return (
            <button
              key={step.id}
              type="button"
              aria-current={active ? 'step' : undefined}
              onClick={() => onSelectStep(step.id)}
              className={`relative min-h-[32px] px-2 sm:px-2.5 py-1 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-all duration-150 whitespace-nowrap border ${
                active
                  ? 'bg-elevated border-line-strong text-ink surface-card'
                  : completed
                    ? 'border-transparent text-ink-muted hover:text-ink hover:bg-surface'
                    : 'border-transparent text-ink-subtle hover:text-ink hover:bg-surface'
              }`}
            >
              <span
                className={`font-mono text-[11px] tabular-nums ${
                  active
                    ? 'text-accent-ink font-semibold'
                    : completed
                      ? 'text-ok'
                      : 'text-ink-subtle'
                }`}
              >
                {step.index}
              </span>
              <Icon
                className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-accent-ink' : ''}`}
                aria-hidden="true"
              />
              <span>{step.label}</span>
              {active && (
                <span
                  aria-hidden="true"
                  className="ml-0.5 w-1.5 h-1.5 rounded-full bg-copper"
                />
              )}
            </button>
          );
        })}
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {/* Zoom controls (captured in Session Snapshot) */}
        <div className="hidden sm:flex items-center gap-0.5 bg-surface border border-line rounded-lg p-0.5 text-xs text-ink">
          <button
            type="button"
            onClick={() => onChangeZoom(Math.max(0.7, Number((zoom - 0.1).toFixed(1))))}
            aria-label="Zoom out canvas"
            title="Zoom out"
            className="min-w-[28px] min-h-[28px] flex items-center justify-center rounded-md text-ink-muted hover:text-ink hover:bg-elevated transition-colors duration-150"
          >
            <ZoomOut className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          <span
            aria-live="polite"
            className="w-11 text-center font-mono text-xs tabular-nums text-ink-muted"
          >
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => onChangeZoom(Math.min(1.3, Number((zoom + 0.1).toFixed(1))))}
            aria-label="Zoom in canvas"
            title="Zoom in"
            className="min-w-[28px] min-h-[28px] flex items-center justify-center rounded-md text-ink-muted hover:text-ink hover:bg-elevated transition-colors duration-150"
          >
            <ZoomIn className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        {/* Role selector (enforced on client AND server) */}
        <div className="flex items-center gap-1.5 bg-surface border border-line rounded-lg px-2 sm:px-2.5 min-h-[32px] focus-within:ring-2 focus-within:ring-focus-ring">
          <Shield className="w-3.5 h-3.5 text-accent-ink shrink-0" aria-hidden="true" />
          <select
            aria-label="Active RBAC Role"
            value={role}
            onChange={(e) => onChangeRole(e.target.value as UserRole)}
            className="bg-transparent font-mono text-[11px] sm:text-xs font-medium text-ink focus:outline-none cursor-pointer"
            title="Active RBAC Role"
          >
            <option value="owner" className="bg-elevated text-ink">
              ROLE: OWNER
            </option>
            <option value="editor" className="bg-elevated text-ink">
              ROLE: EDITOR
            </option>
            <option value="viewer" className="bg-elevated text-ink">
              ROLE: VIEWER
            </option>
          </select>
        </div>
      </div>
    </nav>
  );
}
