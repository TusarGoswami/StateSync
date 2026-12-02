import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Activity, MousePointer, GitBranch, Shield, Clock, X, ChevronDown } from 'lucide-react';
import type { SessionSnapshotData } from '../store/snapshotStore';
import type { QueuedAction } from '../store/pendingActionsStore';

interface Props {
  open: boolean;
  onClose: () => void;
  snapshot: SessionSnapshotData;
  version: number;
  lamportClock: number;
  queue: QueuedAction[];
  isSynced: boolean;
}

export function StateXRayPanel({
  open,
  onClose,
  snapshot,
  version,
  lamportClock,
  queue,
  isSynced,
}: Props) {
  const [expanded, setExpanded] = useState<string | null>('workflow');

  const cards = [
    {
      id: 'ui',
      title: 'UI & Viewport',
      icon: Activity,
      status: isSynced ? 'Synced' : 'Local IDB',
      payload: {
        route: snapshot.route,
        scrollOffset: snapshot.scrollOffset,
        zoom: snapshot.zoom,
        openPanels: snapshot.openPanels,
      },
    },
    {
      id: 'selection',
      title: 'Selection',
      icon: MousePointer,
      status: isSynced ? 'Synced' : 'Local IDB',
      payload: {
        selectedWidgetIds: snapshot.selectedWidgetIds,
      },
    },
    {
      id: 'workflow',
      title: 'Workflow (XState)',
      icon: GitBranch,
      status: isSynced ? 'Synced' : 'Local IDB',
      payload: {
        workflowStep: snapshot.workflowStep,
        draftCalculations: snapshot.draftCalculations,
        version,
        lamportClock,
      },
    },
    {
      id: 'permissions',
      title: 'Permissions (RBAC)',
      icon: Shield,
      status: 'Enforced',
      payload: {
        role: snapshot.role,
        canEdit: snapshot.role !== 'viewer',
        canDelete: snapshot.role === 'owner',
      },
    },
    {
      id: 'pending',
      title: `Pending Actions (${queue.filter((q) => q.status === 'queued').length} queued)`,
      icon: Clock,
      status: queue.some((q) => q.status === 'queued') ? 'Queued' : 'Idle',
      payload: queue.slice(-3),
    },
  ];

  return (
    <AnimatePresence>
      {open && (
        <motion.aside
          initial={{ x: 360, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: 360, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 320, damping: 30 }}
          className="fixed top-14 right-0 bottom-0 w-80 sm:w-96 z-40 bg-slate-900/95 backdrop-blur-xl border-l border-slate-800 flex flex-col shadow-2xl"
        >
          <div className="p-4 border-b border-slate-800 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-white">State X-Ray</h3>
              <p className="text-[11px] text-slate-400">
                v{version} • Lamport L={lamportClock} • {snapshot.unsavedCount} unsaved
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 overflow-auto p-3 space-y-2.5">
            {cards.map((card) => {
              const Icon = card.icon;
              const isOpen = expanded === card.id;
              return (
                <motion.div
                  key={card.id}
                  layout
                  className="rounded-xl bg-slate-950/80 border border-slate-800/90 overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setExpanded(isOpen ? null : card.id)}
                    className="w-full p-3 flex items-center justify-between text-left hover:bg-slate-900/60"
                  >
                    <div className="flex items-center gap-2.5">
                      <Icon className="w-4 h-4 text-indigo-400" />
                      <span className="text-xs font-semibold text-slate-200">{card.title}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 font-medium">
                        {card.status}
                      </span>
                      <ChevronDown
                        className={`w-3.5 h-3.5 text-slate-400 transition-transform ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </div>
                  </button>
                  {isOpen && (
                    <div className="px-3 pb-3 pt-1 border-t border-slate-800/60">
                      <pre className="text-[10px] font-mono text-cyan-300/90 overflow-auto max-h-40">
                        {JSON.stringify(card.payload, null, 2)}
                      </pre>
                    </div>
                  )}
                </motion.div>
              );
            })}
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
