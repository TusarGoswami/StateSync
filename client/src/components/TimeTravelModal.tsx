import { useState } from 'react';
import { motion } from 'framer-motion';
import { History, RotateCcw, X, Clock, Laptop } from 'lucide-react';
import type { EventLogEntry } from '../store/eventLogStore';

interface Props {
  events: EventLogEntry[];
  onRestore: (entry: EventLogEntry) => void;
  onClose: () => void;
}

export function TimeTravelModal({ events, onRestore, onClose }: Props) {
  const [index, setIndex] = useState(Math.max(0, events.length - 1));
  const selected = events[index] ?? null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4">
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="w-full max-w-2xl rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl overflow-hidden"
      >
        <div className="p-5 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-500/15 text-indigo-400 flex items-center justify-center">
              <History className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-white">Time-Travel Scrubber</h3>
              <p className="text-xs text-slate-400">
                Append-only event log ({events.length} recorded checkpoints)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {events.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-500">
              No events recorded yet. Make edits on the canvas or workflow to build history.
            </div>
          ) : (
            <>
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>Checkpoint #{index + 1}</span>
                  <span>
                    {selected ? new Date(selected.createdAt).toLocaleTimeString() : ''}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={events.length - 1}
                  value={index}
                  onChange={(e) => setIndex(Number(e.target.value))}
                  className="w-full accent-indigo-500 cursor-pointer"
                />
              </div>

              {selected && (
                <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-indigo-500/15 text-indigo-300 text-[11px] font-semibold uppercase">
                      {selected.eventType}
                    </span>
                    <div className="flex items-center gap-3 text-xs text-slate-400">
                      <span className="flex items-center gap-1">
                        <Laptop className="w-3.5 h-3.5 text-cyan-400" />
                        {selected.deviceName}
                      </span>
                      <span className="font-mono text-[11px]">L={selected.lamportClock}</span>
                    </div>
                  </div>

                  <p className="text-sm text-slate-200">{selected.summary}</p>

                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-800/80 text-xs">
                    <div className="p-2 rounded-lg bg-slate-900">
                      <div className="text-[10px] text-slate-500 uppercase">Workflow Step</div>
                      <div className="font-medium text-slate-200 capitalize">
                        {selected.stateSnapshot.workflowStep}
                      </div>
                    </div>
                    <div className="p-2 rounded-lg bg-slate-900">
                      <div className="text-[10px] text-slate-500 uppercase">Widgets</div>
                      <div className="font-medium text-slate-200">
                        {selected.stateSnapshot.widgets.length} items
                      </div>
                    </div>
                    <div className="p-2 rounded-lg bg-slate-900">
                      <div className="text-[10px] text-slate-500 uppercase">Target Margin</div>
                      <div className="font-medium text-slate-200">
                        {selected.stateSnapshot.draftCalculations?.targetMarginPct ?? 28}%
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <div className="max-h-36 overflow-auto space-y-1">
                {events.map((ev, i) => (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() => setIndex(i)}
                    className={`w-full text-left px-3 py-1.5 rounded-lg text-xs flex items-center justify-between transition-colors ${
                      i === index
                        ? 'bg-indigo-600/20 text-indigo-200 border border-indigo-500/40'
                        : 'text-slate-400 hover:bg-slate-800/60'
                    }`}
                  >
                    <span className="truncate flex items-center gap-2">
                      <Clock className="w-3 h-3 shrink-0" />
                      {ev.summary}
                    </span>
                    <span className="text-[10px] font-mono text-slate-500 shrink-0 ml-2">
                      L={ev.lamportClock}
                    </span>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>

        <div className="p-4 border-t border-slate-800 bg-slate-900/80 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200"
          >
            Close
          </button>
          {selected && (
            <button
              type="button"
              onClick={() => onRestore(selected)}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Restore this point
            </button>
          )}
        </div>
      </motion.div>
    </div>
  );
}
