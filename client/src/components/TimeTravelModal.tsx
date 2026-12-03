import { useState } from 'react';
import { History, RotateCcw, X, Clock, Laptop } from 'lucide-react';
import { ModalDialog } from './ModalDialog';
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
    <ModalDialog
      labelledBy="time-travel-title"
      onClose={onClose}
      closeOnBackdrop
      maxWidthClass="max-w-2xl"
    >
      <div className="px-5 py-4 border-b border-line bg-surface flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-recessed border border-line text-accent-ink flex items-center justify-center shrink-0">
            <History className="w-4 h-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h3 id="time-travel-title" className="text-sm font-semibold text-ink">
              Time-Travel Scrubber
            </h3>
            <p className="font-mono text-[11px] text-ink-muted">
              Append-only event log ({events.length} recorded checkpoints)
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Time-Travel Scrubber"
          className="min-w-[32px] min-h-[32px] flex items-center justify-center rounded-lg text-ink-muted hover:text-ink hover:bg-subtle transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      <div className="p-5 space-y-4">
        {events.length === 0 ? (
          <div className="py-10 text-center text-xs text-ink-muted">
            No events recorded yet. Make edits on the canvas or workflow to build history.
          </div>
        ) : (
          <>
            <div className="space-y-2">
              <div className="flex items-center justify-between font-mono text-[11px] text-ink-muted">
                <label htmlFor="time-travel-range">CHECKPOINT #{index + 1}</label>
                <span className="tabular-nums">
                  {selected ? new Date(selected.createdAt).toLocaleTimeString() : ''}
                </span>
              </div>
              <input
                id="time-travel-range"
                type="range"
                min={0}
                max={events.length - 1}
                value={index}
                onChange={(e) => setIndex(Number(e.target.value))}
                className="w-full accent-[#8A6427] dark:accent-[#C49A5A] cursor-pointer"
              />
            </div>

            {selected && (
              <div className="p-4 rounded-lg bg-surface border border-line space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="px-2 py-0.5 rounded bg-recessed border border-line-strong text-accent-ink font-mono text-[11px] font-medium uppercase">
                    {selected.eventType}
                  </span>
                  <div className="flex items-center gap-3 font-mono text-[11px] text-ink-muted">
                    <span className="flex items-center gap-1.5">
                      <Laptop className="w-3.5 h-3.5 text-accent-ink" aria-hidden="true" />
                      <span>{selected.deviceName}</span>
                    </span>
                    <span className="tabular-nums text-ink">L={selected.lamportClock}</span>
                  </div>
                </div>

                <p className="text-sm text-ink">{selected.summary}</p>

                <div className="grid grid-cols-3 gap-2 pt-2.5 border-t border-line text-xs">
                  <div className="p-2.5 rounded-lg bg-recessed border border-line">
                    <div className="font-mono text-[10px] uppercase tracking-[0.06em] text-ink-subtle">
                      Workflow Step
                    </div>
                    <div className="font-mono font-medium text-ink capitalize mt-1">
                      {selected.stateSnapshot.workflowStep}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-recessed border border-line">
                    <div className="font-mono text-[10px] uppercase tracking-[0.06em] text-ink-subtle">
                      Widgets
                    </div>
                    <div className="font-mono font-medium tabular-nums text-ink mt-1">
                      {selected.stateSnapshot.widgets.length} items
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-recessed border border-line">
                    <div className="font-mono text-[10px] uppercase tracking-[0.06em] text-ink-subtle">
                      Target Margin
                    </div>
                    <div className="font-mono font-medium tabular-nums text-ink mt-1">
                      {selected.stateSnapshot.draftCalculations?.targetMarginPct ?? 28}%
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="max-h-36 overflow-auto thin-scrollbar space-y-1">
              {events.map((ev, i) => (
                <button
                  key={ev.id}
                  type="button"
                  aria-current={i === index ? 'true' : undefined}
                  onClick={() => setIndex(i)}
                  className={`w-full text-left px-3 py-1.5 rounded-md text-xs flex items-center justify-between transition-colors duration-150 ${
                    i === index
                      ? 'bg-surface border border-copper/75 border-l-2 border-l-copper text-ink font-medium'
                      : 'border border-transparent text-ink-muted hover:bg-subtle hover:text-ink'
                  }`}
                >
                  <span className="truncate flex items-center gap-2">
                    <Clock className="w-3 h-3 shrink-0" aria-hidden="true" />
                    <span className="truncate">{ev.summary}</span>
                  </span>
                  <span className="text-[11px] font-mono tabular-nums text-ink-subtle shrink-0 ml-2">
                    L={ev.lamportClock}
                  </span>
                </button>
              ))}
            </div>
          </>
        )}
      </div>

      <div className="px-5 py-3.5 border-t border-line bg-surface flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={onClose}
          className="min-h-[36px] px-3.5 py-1.5 rounded-lg bg-elevated hover:bg-subtle border border-line text-xs font-medium text-ink transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        >
          Close
        </button>
        {selected && (
          <button
            type="button"
            onClick={() => onRestore(selected)}
            className="min-h-[36px] px-4 py-1.5 rounded-lg bg-accent hover:bg-accent-hover text-xs font-semibold text-on-accent flex items-center gap-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Restore this point</span>
          </button>
        )}
      </div>
    </ModalDialog>
  );
}
