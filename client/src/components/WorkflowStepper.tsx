import { motion } from 'framer-motion';
import { LayoutTemplate, Boxes, SlidersHorizontal, Rocket, Shield, ZoomIn, ZoomOut } from 'lucide-react';
import type { UserRole, WorkflowStep } from '../types';

const STEPS: Array<{ id: WorkflowStep; label: string; icon: typeof LayoutTemplate }> = [
  { id: 'template', label: '1. Template', icon: LayoutTemplate },
  { id: 'widgets', label: '2. Add Widgets', icon: Boxes },
  { id: 'configure', label: '3. Configure', icon: SlidersHorizontal },
  { id: 'publish', label: '4. Publish', icon: Rocket },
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
  return (
    <div className="h-12 border-b border-slate-800/80 bg-slate-900/40 px-4 flex items-center justify-between gap-4 overflow-x-auto">
      <div className="flex items-center gap-1.5">
        {STEPS.map((step) => {
          const Icon = step.icon;
          const active = currentStep === step.id;
          return (
            <button
              key={step.id}
              type="button"
              onClick={() => onSelectStep(step.id)}
              className={`relative px-3 py-1.5 rounded-xl text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                active ? 'text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {active && (
                <motion.div
                  layoutId="workflow-active-pill"
                  className="absolute inset-0 rounded-xl bg-indigo-600/90 border border-indigo-400/40 shadow-sm"
                  transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                />
              )}
              <Icon className="w-3.5 h-3.5 relative z-10" />
              <span className="relative z-10">{step.label}</span>
            </button>
          );
        })}
      </div>

      <div className="flex items-center gap-3 shrink-0">
        {/* Zoom controls (captured in Session Snapshot) */}
        <div className="hidden sm:flex items-center gap-1 bg-slate-950/60 border border-slate-800 rounded-xl px-2 py-1 text-xs text-slate-300">
          <button
            type="button"
            onClick={() => onChangeZoom(Math.max(0.7, Number((zoom - 0.1).toFixed(1))))}
            className="p-0.5 hover:text-white"
            title="Zoom out"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <span className="w-10 text-center font-mono text-[11px]">{Math.round(zoom * 100)}%</span>
          <button
            type="button"
            onClick={() => onChangeZoom(Math.min(1.3, Number((zoom + 0.1).toFixed(1))))}
            className="p-0.5 hover:text-white"
            title="Zoom in"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Role selector (enforced on client AND server) */}
        <div className="flex items-center gap-1.5 bg-slate-950/60 border border-slate-800 rounded-xl px-2.5 py-1">
          <Shield className="w-3.5 h-3.5 text-cyan-400" />
          <select
            value={role}
            onChange={(e) => onChangeRole(e.target.value as UserRole)}
            className="bg-transparent text-xs font-medium text-slate-200 focus:outline-none cursor-pointer"
            title="Active RBAC Role"
          >
            <option value="owner" className="bg-slate-900">
              Owner
            </option>
            <option value="editor" className="bg-slate-900">
              Editor
            </option>
            <option value="viewer" className="bg-slate-900">
              Viewer (Read-Only)
            </option>
          </select>
        </div>
      </div>
    </div>
  );
}
