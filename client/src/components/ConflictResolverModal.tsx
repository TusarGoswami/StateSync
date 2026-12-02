import { useState } from 'react';
import { motion } from 'framer-motion';
import { GitMerge, AlertTriangle, Laptop, Tablet, Check } from 'lucide-react';
import type { RemoteSnapshotRecord, SessionSnapshotData } from '../store/snapshotStore';

type Choice = 'mine' | 'theirs';

interface Props {
  localSnapshot: SessionSnapshotData;
  localLamport: number;
  localDeviceName: string;
  remoteRecord: RemoteSnapshotRecord;
  onResolve: (resolved: SessionSnapshotData, strategy: 'keep_mine' | 'take_theirs' | 'merge') => void;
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
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="w-full max-w-2xl rounded-2xl bg-slate-900 border border-amber-500/40 shadow-2xl overflow-hidden"
      >
        <div className="p-5 bg-amber-500/10 border-b border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-300 flex items-center justify-center">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-white">
                Workflow / UI State Conflict Detected
              </h3>
              <p className="text-xs text-slate-400">
                Detected via Version + Lamport Clock (Local L={localLamport} vs Remote L=
                {remoteRecord.lamportClock})
              </p>
            </div>
          </div>
          <GitMerge className="w-5 h-5 text-amber-400" />
        </div>

        <div className="p-5 space-y-3 max-h-[60vh] overflow-auto">
          <div className="grid grid-cols-12 text-[11px] font-semibold uppercase tracking-wider text-slate-400 px-2">
            <div className="col-span-3">Field</div>
            <div className="col-span-4 flex items-center gap-1.5 text-indigo-300">
              <Laptop className="w-3.5 h-3.5" /> This device ({localDeviceName})
            </div>
            <div className="col-span-5 flex items-center gap-1.5 text-cyan-300">
              <Tablet className="w-3.5 h-3.5" /> Other device ({remoteRecord.deviceName})
            </div>
          </div>

          {fields.map((f) => {
            const pick = choices[f.key];
            return (
              <div
                key={f.key}
                className="grid grid-cols-12 gap-2 items-stretch p-2 rounded-xl bg-slate-950/60 border border-slate-800/80 text-xs"
              >
                <div className="col-span-3 font-medium text-slate-300 flex items-center">
                  {f.label}
                </div>
                <button
                  type="button"
                  onClick={() => setChoices((c) => ({ ...c, [f.key]: 'mine' }))}
                  className={`col-span-4 text-left p-2 rounded-lg border transition-colors flex items-center justify-between gap-1 ${
                    pick === 'mine'
                      ? 'bg-indigo-600/20 border-indigo-500 text-indigo-100'
                      : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <span className="truncate">{f.mineVal}</span>
                  {pick === 'mine' && <Check className="w-3.5 h-3.5 text-indigo-400 shrink-0" />}
                </button>
                <button
                  type="button"
                  onClick={() => setChoices((c) => ({ ...c, [f.key]: 'theirs' }))}
                  className={`col-span-5 text-left p-2 rounded-lg border transition-colors flex items-center justify-between gap-1 ${
                    pick === 'theirs'
                      ? 'bg-cyan-600/20 border-cyan-500 text-cyan-100'
                      : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <span className="truncate">{f.theirsVal}</span>
                  {pick === 'theirs' && <Check className="w-3.5 h-3.5 text-cyan-400 shrink-0" />}
                </button>
              </div>
            );
          })}
        </div>

        <div className="p-4 border-t border-slate-800 bg-slate-900/80 flex flex-wrap items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={() => onResolve(localSnapshot, 'keep_mine')}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200"
          >
            Keep mine
          </button>
          <button
            type="button"
            onClick={() => onResolve(theirs, 'take_theirs')}
            className="px-4 py-2 rounded-xl bg-cyan-600/20 hover:bg-cyan-600/30 border border-cyan-500/40 text-xs font-medium text-cyan-200"
          >
            Take theirs
          </button>
          <button
            type="button"
            onClick={handleMerge}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white flex items-center gap-1.5"
          >
            <GitMerge className="w-3.5 h-3.5" />
            Merge selected fields
          </button>
        </div>
      </motion.div>
    </div>
  );
}
