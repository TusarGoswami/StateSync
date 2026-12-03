import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Activity,
  MousePointer,
  GitBranch,
  Shield,
  Clock,
  X,
  ChevronDown,
  Copy,
  Check,
} from 'lucide-react';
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
  const [copiedAll, setCopiedAll] = useState(false);

  const handleCopyAll = async () => {
    await navigator.clipboard.writeText(
      JSON.stringify({ version, lamportClock, isSynced, snapshot, queue }, null, 2)
    );
    setCopiedAll(true);
    setTimeout(() => setCopiedAll(false), 1800);
  };

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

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
          role="dialog"
          aria-label="State X-Ray Inspector"
          initial={{ x: 360, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: 360, opacity: 0 }}
          transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
          className="fixed top-12 right-0 bottom-0 w-full sm:w-96 z-40 bg-elevated border-l border-line-strong flex flex-col modal-shadow"
        >
          <div className="px-4 py-3.5 border-b border-line bg-surface flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-ink">State X-Ray</h3>
              <p className="text-[11px] font-mono tabular-nums text-ink-muted">
                v{version} · Lamport <span className="text-accent-ink">L={lamportClock}</span> ·{' '}
                {snapshot.unsavedCount} unsaved
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleCopyAll}
                className="min-h-[30px] px-2.5 py-1 rounded-lg bg-elevated hover:bg-subtle active:translate-y-px border border-line hover:border-line-strong font-mono text-[11px] font-medium text-ink flex items-center gap-1.5 transition-all duration-150"
              >
                {copiedAll ? (
                  <Check className="w-3.5 h-3.5 text-ok" aria-hidden="true" />
                ) : (
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>{copiedAll ? 'Copied' : 'Copy JSON'}</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close State X-Ray Panel"
                className="min-w-[30px] min-h-[30px] flex items-center justify-center rounded-lg text-ink-muted hover:text-ink hover:bg-subtle transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-auto thin-scrollbar p-3 space-y-2">
            {cards.map((card) => {
              const Icon = card.icon;
              const isOpen = expanded === card.id;
              return (
                <div
                  key={card.id}
                  className="rounded-lg bg-surface border border-line surface-card overflow-hidden"
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setExpanded(isOpen ? null : card.id)}
                    className="w-full p-3 flex items-center justify-between text-left hover:bg-subtle/60 transition-colors duration-150"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Icon className="w-3.5 h-3.5 text-accent-ink shrink-0" aria-hidden="true" />
                      <span className="text-xs font-semibold text-ink truncate">{card.title}</span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono text-[11px] px-2 py-0.5 rounded border border-ok/35 bg-ok/12 text-ok font-medium whitespace-nowrap">
                        {card.status}
                      </span>
                      <ChevronDown
                        aria-hidden="true"
                        className={`w-3.5 h-3.5 text-ink-muted transition-transform duration-150 ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </div>
                  </button>
                  {isOpen && (
                    <div className="px-3 pb-3 pt-2 border-t border-line bg-recessed">
                      <pre className="text-[11px] font-mono text-accent-ink overflow-auto thin-scrollbar max-h-44 leading-relaxed">
                        {JSON.stringify(card.payload, null, 2)}
                      </pre>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
