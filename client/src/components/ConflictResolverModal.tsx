import { useState } from 'react';
import { GitMerge, AlertTriangle, Laptop, Tablet, Check } from 'lucide-react';
import { ModalDialog } from './ModalDialog';
import type { RemoteSnapshotRecord, SessionSnapshotData } from '../store/snapshotStore';

type Choice = 'mine' | 'theirs';

interface Props {
  localSnapshot: SessionSnapshotData;
  localLamport: number;
  localDeviceName: string;
  remoteRecord: RemoteSnapshotRecord;
  onResolve: (
    resolved: SessionSnapshotData,
    strategy: 'keep_mine' | 'take_theirs' | 'merge'
  ) => void;
}

export function ConflictResolverModal({
  localSnapshot,
  localLamport,
  localDeviceName,
  remoteRecord,
  onResolve,
}: Props) {
  const theirs = remoteRecord.snapshot;

  const [choices, setChoices] = useState<{
    workflowStep: Choice;
    selectedWidgetIds: Choice;
    zoom: Choice;
    targetMarginPct: Choice;
    taxRatePct: Choice;
    notes: Choice;
  }>({
    workflowStep: 'mine',
    selectedWidgetIds: 'mine',
    zoom: 'mine',
    targetMarginPct: 'theirs',
    taxRatePct: 'theirs',
    notes: 'theirs',
  });

  const handleMerge = () => {
    const merged: SessionSnapshotData = {
      ...localSnapshot,
      workflowStep:
        choices.workflowStep === 'mine' ? localSnapshot.workflowStep : theirs.workflowStep,
      selectedWidgetIds:
        choices.selectedWidgetIds === 'mine'
          ? localSnapshot.selectedWidgetIds
          : theirs.selectedWidgetIds,
      zoom: choices.zoom === 'mine' ? localSnapshot.zoom : theirs.zoom,
      draftCalculations: {
        targetMarginPct:
          choices.targetMarginPct === 'mine'
            ? localSnapshot.draftCalculations.targetMarginPct
            : theirs.draftCalculations.targetMarginPct,
        taxRatePct:
          choices.taxRatePct === 'mine'
            ? localSnapshot.draftCalculations.taxRatePct
            : theirs.draftCalculations.taxRatePct,
        notes:
          choices.notes === 'mine'
            ? localSnapshot.draftCalculations.notes
            : theirs.draftCalculations.notes,
      },
    };
    onResolve(merged, 'merge');
  };

  const fields: Array<{
    key: keyof typeof choices;
    label: string;
    mineVal: string;
    theirsVal: string;
  }> = [
    {
      key: 'workflowStep',
      label: 'Workflow Step',
      mineVal: localSnapshot.workflowStep,
      theirsVal: theirs.workflowStep,
    },
    {
      key: 'selectedWidgetIds',
      label: 'Selected Widget',
      mineVal: localSnapshot.selectedWidgetIds.join(', ') || 'None',
      theirsVal: theirs.selectedWidgetIds.join(', ') || 'None',
    },
    {
      key: 'zoom',
      label: 'Canvas Zoom',
      mineVal: `${Math.round(localSnapshot.zoom * 100)}%`,
      theirsVal: `${Math.round(theirs.zoom * 100)}%`,
    },
    {
      key: 'targetMarginPct',
      label: 'Target Margin %',
      mineVal: `${localSnapshot.draftCalculations.targetMarginPct}%`,
      theirsVal: `${theirs.draftCalculations.targetMarginPct}%`,
    },
    {
      key: 'taxRatePct',
      label: 'Tax Rate %',
      mineVal: `${localSnapshot.draftCalculations.taxRatePct}%`,
      theirsVal: `${theirs.draftCalculations.taxRatePct}%`,
    },
    {
      key: 'notes',
      label: 'Draft Notes',
      mineVal: localSnapshot.draftCalculations.notes,
      theirsVal: theirs.draftCalculations.notes,
    },
  ];

  return (
    <ModalDialog
      labelledBy="conflict-resolver-title"
      maxWidthClass="max-w-2xl"
      panelClassName="border-copper/55"
    >
      <div className="px-5 py-4 bg-copper/10 border-b border-line flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-recessed border border-copper/40 text-copper-ink flex items-center justify-center shrink-0">
            <AlertTriangle className="w-4 h-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h3 id="conflict-resolver-title" className="text-sm font-semibold text-ink">
              Workflow / UI State Conflict Detected
            </h3>
            <p className="font-mono text-[11px] text-ink-muted truncate">
              Detected via Version + Lamport Clock (Local L={localLamport} vs Remote L=
              {remoteRecord.lamportClock})
            </p>
          </div>
        </div>
        <GitMerge className="w-4 h-4 text-copper-ink shrink-0" aria-hidden="true" />
      </div>

      <div className="p-4 sm:p-5 space-y-2.5 max-h-[60vh] overflow-auto thin-scrollbar">
        <div className="hidden sm:grid grid-cols-12 font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-ink-muted px-2">
          <div className="col-span-3">Field</div>
          <div className="col-span-4 flex items-center gap-1.5 text-accent-ink">
            <Laptop className="w-3.5 h-3.5" aria-hidden="true" />
            <span>This device ({localDeviceName})</span>
          </div>
          <div className="col-span-5 flex items-center gap-1.5 text-copper-ink">
            <Tablet className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Other device ({remoteRecord.deviceName})</span>
          </div>
        </div>

        {fields.map((f) => {
          const pick = choices[f.key];
          const differs = f.mineVal !== f.theirsVal;
          return (
            <div
              key={f.key}
              className={`grid grid-cols-1 sm:grid-cols-12 gap-2 items-stretch p-2.5 rounded-lg bg-surface border text-xs ${
                differs ? 'border-copper/45' : 'border-line opacity-85'
              }`}
            >
              <div className="sm:col-span-3 font-medium text-ink flex items-center justify-between gap-1.5">
                <span>{f.label}</span>
                {differs && (
                  <span className="px-1.5 py-0.5 rounded bg-copper/15 border border-copper/35 text-copper-ink font-mono text-[10px] font-semibold uppercase">
                    Diff
                  </span>
                )}
              </div>
              <button
                type="button"
                aria-pressed={pick === 'mine'}
                onClick={() => setChoices((c) => ({ ...c, [f.key]: 'mine' }))}
                className={`sm:col-span-4 text-left p-2 rounded-md border font-mono text-xs transition-colors duration-150 flex items-center justify-between gap-1.5 ${
                  pick === 'mine'
                    ? 'bg-accent/12 border-accent-ink text-ink font-medium'
                    : 'bg-recessed border-line text-ink-muted hover:border-line-strong'
                }`}
              >
                <span className="truncate">{f.mineVal}</span>
                {pick === 'mine' && (
                  <Check className="w-3.5 h-3.5 text-accent-ink shrink-0" aria-hidden="true" />
                )}
              </button>
              <button
                type="button"
                aria-pressed={pick === 'theirs'}
                onClick={() => setChoices((c) => ({ ...c, [f.key]: 'theirs' }))}
                className={`sm:col-span-5 text-left p-2 rounded-md border font-mono text-xs transition-colors duration-150 flex items-center justify-between gap-1.5 ${
                  pick === 'theirs'
                    ? 'bg-copper/12 border-copper text-ink font-medium'
                    : 'bg-recessed border-line text-ink-muted hover:border-line-strong'
                }`}
              >
                <span className="truncate">{f.theirsVal}</span>
                {pick === 'theirs' && (
                  <Check className="w-3.5 h-3.5 text-copper-ink shrink-0" aria-hidden="true" />
                )}
              </button>
            </div>
          );
        })}
      </div>

      <div className="px-5 py-3.5 border-t border-line bg-surface flex flex-col-reverse sm:flex-row flex-wrap items-stretch sm:items-center justify-end gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onResolve(localSnapshot, 'keep_mine')}
            className="flex-1 sm:flex-none min-h-[36px] px-3.5 py-1.5 rounded-lg bg-elevated hover:bg-subtle border border-line text-xs font-medium text-ink transition-colors duration-150"
          >
            Keep mine
          </button>
          <button
            type="button"
            onClick={() => onResolve(theirs, 'take_theirs')}
            className="flex-1 sm:flex-none min-h-[36px] px-3.5 py-1.5 rounded-lg bg-copper/15 hover:bg-copper/25 border border-copper/40 text-xs font-medium text-copper-ink transition-colors duration-150"
          >
            Take theirs
          </button>
        </div>
        <button
          type="button"
          onClick={handleMerge}
          className="w-full sm:w-auto min-h-[36px] px-4 py-1.5 rounded-lg bg-accent hover:bg-accent-hover active:scale-[0.98] text-xs font-semibold text-on-accent flex items-center justify-center gap-1.5 transition-all duration-150"
        >
          <GitMerge className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Merge selected fields</span>
        </button>
      </div>
    </ModalDialog>
  );
}
