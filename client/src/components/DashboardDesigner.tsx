import { useEffect, useMemo, useRef, useState } from 'react';
import { Responsive, WidthProvider, type Layout } from 'react-grid-layout';
import { useMachine } from '@xstate/react';
import {
  BarChart3,
  LineChart as LineIcon,
  Hash,
  Table2,
  Trash2,
  Save,
  LogOut,
  Layers,
  Laptop,
  GripVertical,
  Lock,
  History,
  Zap,
  ScanEye,
  QrCode,
  Columns2,
  Sun,
  Moon,
  MoreHorizontal,
  Copy,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Plus,
  Gamepad2,
  Code2,
  LayoutGrid,
} from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { useDashboardStore } from '../store/dashboardStore';
import {
  useSnapshotStore,
  type RemoteSnapshotRecord,
  type SessionSnapshotData,
  type WorkspaceApp,
} from '../store/snapshotStore';
import { usePendingActionsStore } from '../store/pendingActionsStore';
import { useEventLogStore, type EventLogEntry } from '../store/eventLogStore';
import { useSyncStore } from '../store/syncStore';
import { apiRequest } from '../lib/api';
import { idbClearNamespace } from '../lib/idb';
import { workflowMachine } from '../machines/workflowMachine';
import { WidgetRenderer } from './WidgetRenderer';
import { SnakeApp } from './SnakeApp';
import { CodeEditorApp } from './CodeEditorApp';
import { StatusPill } from './StatusPill';
import { WorkflowStepper } from './WorkflowStepper';
import { TemplateStepView, ConfigureStepView, PublishStepView } from './WorkflowStepViews';
import { ResumeCard } from './ResumeCard';
import { ConflictResolverModal } from './ConflictResolverModal';
import { TimeTravelModal } from './TimeTravelModal';
import { ChaosPanel } from './ChaosPanel';
import { StateXRayPanel } from './StateXRayPanel';
import { QrHandoffModal } from './QrHandoffModal';
import { SplitScreenDemo } from './SplitScreenDemo';
import type { UserRole, WidgetType, WorkflowStep } from '../types';

const ResponsiveGridLayout = WidthProvider(Responsive);

const PALETTE: Array<{
  type: WidgetType;
  code: string;
  label: string;
  desc: string;
  icon: typeof LineIcon;
}> = [
  { type: 'kpi', code: 'KPI', label: 'KPI Metric', desc: 'Single figure + delta', icon: Hash },
  { type: 'line', code: 'LINE', label: 'Line Chart', desc: 'Time-series curve', icon: LineIcon },
  { type: 'bar', code: 'BAR', label: 'Bar Chart', desc: 'Category comparison', icon: BarChart3 },
  { type: 'table', code: 'TBL', label: 'Data Table', desc: 'Structured ledger', icon: Table2 },
];

const WIDGET_CODE: Record<WidgetType, string> = {
  kpi: 'KPI',
  line: 'LINE',
  bar: 'BAR',
  table: 'TBL',
};

const WIDGET_COLORS = [
  { label: 'Brass', value: '#C49A5A' },
  { label: 'Copper', value: '#CB7955' },
  { label: 'Sage', value: '#929875' },
  { label: 'Ivory', value: '#E9E1D1' },
  { label: 'Taupe', value: '#B7A990' },
];

export function DashboardDesigner() {
  const { user, token, deviceId, deviceName, switchRole, logout } = useAuthStore();
  const {
    activeDashboard,
    selectedWidgetId,
    selectWidget,
    addWidget,
    duplicateWidget,
    renameDashboard,
    updateLayouts,
    updateWidget,
    deleteWidget,
    saveActiveDashboard,
    saving,
  } = useDashboardStore();
  const {
    snapshot,
    version,
    lamportClock,
    lastSavedLocalAt,
    lastSyncedServerAt,
    remoteResumeCandidate,
    conflictCandidate,
    hydrateLocalSnapshot,
    patchSnapshot,
    persistToIdb,
    syncToServer,
    checkRemoteResume,
    dismissResumeCandidate,
    clearConflict,
    applyRemoteSnapshot,
  } = useSnapshotStore();
  const { queue, hydrateQueue, enqueueAndExecute } = usePendingActionsStore();
  const { events, fetchEvents, appendEvent } = useEventLogStore();
  const {
    status,
    simulatedOffline,
    slowNetwork,
    theme,
    peerDevices,
    setSimulatedOffline,
    setSlowNetwork,
    toggleTheme,
    setStatus,
    pushToast,
  } = useSyncStore();

  const [wfState, wfSend] = useMachine(workflowMachine);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [chaosOpen, setChaosOpen] = useState(false);
  const [xrayOpen, setXrayOpen] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const [splitDemoOpen, setSplitDemoOpen] = useState(false);
  const [mobileInspectorOpen, setMobileInspectorOpen] = useState(false);
  const [toolsMenuOpen, setToolsMenuOpen] = useState(false);
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const toolsMenuRef = useRef<HTMLDivElement | null>(null);
  const currentBreakpointRef = useRef<string>('lg');
  const hasHydratedSnapshot = useRef(false);

  const role: UserRole = user?.role ?? snapshot.role ?? 'owner';
  const isViewer = role === 'viewer';
  const currentStep = (wfState.value as WorkflowStep) || snapshot.workflowStep;

  useEffect(() => {
    let mounted = true;
    (async () => {
      const local = await hydrateLocalSnapshot('default');
      await hydrateQueue('default');
      if (!mounted) return;

      if (local) {
        wfSend({ type: 'GO_TO_STEP', step: local.workflowStep });
        wfSend({ type: 'UPDATE_DRAFT', patch: local.draftCalculations });
        if (local.selectedWidgetIds[0]) {
          selectWidget(local.selectedWidgetIds[0]);
        }
        requestAnimationFrame(() => {
          canvasRef.current?.scrollTo(local.scrollOffset.x, local.scrollOffset.y);
        });
      }
      hasHydratedSnapshot.current = true;

      if (token && activeDashboard?.id && deviceId) {
        await checkRemoteResume(token, activeDashboard.id, deviceId);
        await fetchEvents(token, activeDashboard.id, 'default');
      }
    })();
    return () => {
      mounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeDashboard?.id]);

  // Sync selectedWidgetId into snapshot + Yjs Awareness
  useEffect(() => {
    if (!hasHydratedSnapshot.current) return;
    patchSnapshot({
      selectedWidgetIds: selectedWidgetId ? [selectedWidgetId] : [],
    });
    useDashboardStore.getState().yjsSession?.setAwarenessField('device', {
      deviceId,
      deviceName,
      color: '#C49A5A',
      selectedWidgetId,
    });
  }, [selectedWidgetId, patchSnapshot, deviceId, deviceName]);

  // Close mobile Tools menu on outside click or Escape
  useEffect(() => {
    if (!toolsMenuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (toolsMenuRef.current && !toolsMenuRef.current.contains(e.target as Node)) {
        setToolsMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setToolsMenuOpen(false);
    };
    window.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [toolsMenuOpen]);

  // Ctrl+K shortcut for Chaos Panel
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setChaosOpen((o) => !o);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Debounced capture (~500ms) -> IndexedDB immediately + Server sync when online
  useEffect(() => {
    if (!hasHydratedSnapshot.current) return;
    const timer = setTimeout(() => {
      void persistToIdb('default');
      if (token && activeDashboard?.id && deviceId && !simulatedOffline && navigator.onLine) {
        void syncToServer(token, activeDashboard.id, deviceId, deviceName);
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [
    snapshot,
    token,
    activeDashboard?.id,
    deviceId,
    deviceName,
    simulatedOffline,
    persistToIdb,
    syncToServer,
  ]);

  useEffect(() => {
    const flushNow = () => {
      void persistToIdb('default');
    };
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') flushNow();
    };
    window.addEventListener('beforeunload', flushNow);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('beforeunload', flushNow);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [persistToIdb]);

  const selectedWidget = useMemo(
    () => activeDashboard?.widgets.find((w) => w.id === selectedWidgetId) ?? null,
    [activeDashboard, selectedWidgetId]
  );

  const layouts: Layout[] = useMemo(
    () =>
      (activeDashboard?.widgets ?? []).map((w) => ({
        i: w.id,
        x: w.layout.x,
        y: w.layout.y,
        w: w.layout.w,
        h: w.layout.h,
        minW: 2,
        minH: 2,
      })),
    [activeDashboard]
  );

  const responsiveLayouts = useMemo(() => {
    const buildStacked = (colsCount: number): Layout[] => {
      let x = 0;
      let y = 0;
      let rowMaxH = 0;
      return layouts.map((l) => {
        const w =
          colsCount === 1
            ? 1
            : l.w <= 3
              ? colsCount >= 6
                ? 3
                : 1
              : colsCount;
        if (x + w > colsCount) {
          x = 0;
          y += rowMaxH;
          rowMaxH = 0;
        }
        const placed: Layout = {
          ...l,
          x,
          y,
          w,
          minW: 1,
        };
        x += w;
        rowMaxH = Math.max(rowMaxH, l.h);
        return placed;
      });
    };

    return {
      lg: layouts,
      md: layouts,
      sm: buildStacked(6),
      xs: buildStacked(2),
      xxs: buildStacked(1),
    };
  }, [layouts]);

  const recordEvent = (eventType: string, summary: string, stepOverride?: WorkflowStep) => {
    if (!activeDashboard) return;
    const isOnlineNow = !simulatedOffline && navigator.onLine && status !== 'offline';
    void appendEvent(
      {
        dashboardId: activeDashboard.id,
        deviceId,
        deviceName,
        eventType,
        summary,
        lamportClock,
        stateSnapshot: {
          widgets: activeDashboard.widgets,
          workflowStep: stepOverride ?? currentStep,
          draftCalculations: snapshot.draftCalculations,
        },
      },
      token,
      isOnlineNow,
      'default'
    );
  };

  const handleLayoutChange = (next: Layout[]) => {
    if (isViewer) return;
    if (currentBreakpointRef.current !== 'lg' && currentBreakpointRef.current !== 'md') return;
    const changed = next.some((l) => {
      const prev = layouts.find((p) => p.i === l.i);
      return !prev || prev.x !== l.x || prev.y !== l.y || prev.w !== l.w || prev.h !== l.h;
    });
    if (!changed) return;
    updateLayouts(
      next.map((l) => ({
        i: l.i,
        x: l.x,
        y: l.y,
        w: l.w,
        h: l.h,
      }))
    );
    patchSnapshot({}, { bumpUnsaved: true });
  };

  const handleAddWidget = (type: WidgetType, label: string) => {
    addWidget(type);
    patchSnapshot({}, { bumpUnsaved: true });
    recordEvent('widget_added', `Added ${label} widget`);
  };

  const handleStepSelect = (step: WorkflowStep) => {
    wfSend({ type: 'GO_TO_STEP', step });
    patchSnapshot({ workflowStep: step });
    recordEvent('step_changed', `Moved to workflow step: ${step}`, step);
  };

  const handleRoleChange = async (nextRole: UserRole) => {
    try {
      await switchRole(nextRole);
      patchSnapshot({ role: nextRole });
      pushToast(`Role switched to ${nextRole.toUpperCase()}`, 'info');
    } catch (err) {
      pushToast((err as Error).message, 'error');
    }
  };

  const handlePublish = async () => {
    if (!token || !activeDashboard) return;
    const isOnlineNow = !simulatedOffline && navigator.onLine && status !== 'offline';
    const res = await enqueueAndExecute(
      {
        dashboardId: activeDashboard.id,
        actionType: 'publish',
        payload: { title: activeDashboard.title, draft: snapshot.draftCalculations },
      },
      token,
      isOnlineNow,
      'default'
    );
    if (res.executed) {
      const nowIso = new Date().toISOString();
      wfSend({ type: 'MARK_PUBLISHED', publishedAt: nowIso });
      patchSnapshot({ workflowStep: 'publish', unsavedCount: 0 });
      recordEvent('published', `Published "${activeDashboard.title}"`, 'publish');
      pushToast(
        res.idempotentReplay ? 'Publish already completed (idempotent)' : 'Dashboard published!',
        'success'
      );
    } else if (res.error) {
      pushToast(res.error, 'error');
    } else {
      pushToast('Offline: Publish queued with idempotency key', 'warning');
    }
  };

  const handleResumeExact = async () => {
    if (!remoteResumeCandidate) return;
    await applyRemoteSnapshot(remoteResumeCandidate, 'default');
    const restored = remoteResumeCandidate.snapshot;
    wfSend({ type: 'GO_TO_STEP', step: restored.workflowStep });
    wfSend({ type: 'UPDATE_DRAFT', patch: restored.draftCalculations });
    selectWidget(restored.selectedWidgetIds[0] ?? null);
    requestAnimationFrame(() => {
      canvasRef.current?.scrollTo(restored.scrollOffset.x, restored.scrollOffset.y);
    });
    const appLabel =
      restored.activeApp === 'snake'
        ? 'Snake (Paused)'
        : restored.activeApp === 'code'
          ? 'Code Editor'
          : 'Dashboard';
    pushToast(`Resumed ${appLabel} from ${remoteResumeCandidate.deviceName}`, 'success');
  };

  if (splitDemoOpen && activeDashboard) {
    return (
      <SplitScreenDemo
        dashboardId={activeDashboard.id}
        dashboardTitle={activeDashboard.title}
        initialWidgets={activeDashboard.widgets}
        onExit={() => setSplitDemoOpen(false)}
      />
    );
  }

  const handleNudgeWidget = (dx: number, dy: number, dw = 0, dh = 0) => {
    if (!selectedWidget || isViewer) return;
    const nextW = Math.min(12, Math.max(2, selectedWidget.layout.w + dw));
    const nextH = Math.min(12, Math.max(2, selectedWidget.layout.h + dh));
    const nextX = Math.min(12 - nextW, Math.max(0, selectedWidget.layout.x + dx));
    const nextY = Math.max(0, selectedWidget.layout.y + dy);
    updateWidget(selectedWidget.id, {
      layout: {
        ...selectedWidget.layout,
        x: nextX,
        y: nextY,
        w: nextW,
        h: nextH,
      },
    });
    patchSnapshot({}, { bumpUnsaved: true });
  };

  const renderInspectorBody = (idPrefix: string) =>
    selectedWidget ? (
      <div className="space-y-3.5">
        <div className="px-3 py-2 rounded-lg bg-recessed border border-line border-l-2 border-l-copper flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-copper-ink font-semibold">
              SELECTED · {WIDGET_CODE[selectedWidget.type]}
            </div>
            <div className="font-mono text-[11px] text-ink-muted truncate mt-0.5">
              {selectedWidget.id}
            </div>
          </div>
          <span className="w-2 h-2 rounded-full bg-copper shrink-0" aria-hidden="true" />
        </div>

        {/* Group 1: Identity & Values */}
        <div className="p-3 rounded-lg bg-recessed/70 border border-line space-y-3">
          <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-ink-subtle">
            Identity &amp; Copy
          </div>

          <div>
            <label htmlFor={`${idPrefix}-title`} className="block text-xs font-medium text-ink-muted mb-1">
              Title
            </label>
            <input
              id={`${idPrefix}-title`}
              type="text"
              disabled={isViewer}
              value={selectedWidget.title}
              onChange={(e) => {
                updateWidget(selectedWidget.id, { title: e.target.value });
                patchSnapshot({}, { bumpUnsaved: true });
              }}
              className="w-full px-3 py-1.5 rounded-lg bg-recessed border border-line text-sm text-ink focus:border-accent-ink disabled:opacity-50 transition-colors duration-150"
            />
          </div>

          {selectedWidget.type === 'kpi' && (
            <div className="space-y-2.5 pt-1 border-t border-line/70">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label
                    htmlFor={`${idPrefix}-kpi-value`}
                    className="block text-xs font-medium text-ink-muted mb-1"
                  >
                    Value
                  </label>
                  <input
                    id={`${idPrefix}-kpi-value`}
                    type="text"
                    disabled={isViewer}
                    value={String(selectedWidget.config.value ?? '')}
                    onChange={(e) => {
                      updateWidget(selectedWidget.id, {
                        config: { ...selectedWidget.config, value: e.target.value },
                      });
                      patchSnapshot({}, { bumpUnsaved: true });
                    }}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-recessed border border-line font-mono text-xs text-ink focus:border-accent-ink disabled:opacity-50 transition-colors duration-150"
                  />
                </div>
                <div>
                  <label
                    htmlFor={`${idPrefix}-kpi-delta`}
                    className="block text-xs font-medium text-ink-muted mb-1"
                  >
                    Delta
                  </label>
                  <input
                    id={`${idPrefix}-kpi-delta`}
                    type="text"
                    disabled={isViewer}
                    value={String(selectedWidget.config.delta ?? '')}
                    onChange={(e) => {
                      updateWidget(selectedWidget.id, {
                        config: { ...selectedWidget.config, delta: e.target.value },
                      });
                      patchSnapshot({}, { bumpUnsaved: true });
                    }}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-recessed border border-line font-mono text-xs text-ink focus:border-accent-ink disabled:opacity-50 transition-colors duration-150"
                  />
                </div>
              </div>
              <div>
                <label
                  htmlFor={`${idPrefix}-kpi-subtitle`}
                  className="block text-xs font-medium text-ink-muted mb-1"
                >
                  Subtitle
                </label>
                <input
                  id={`${idPrefix}-kpi-subtitle`}
                  type="text"
                  disabled={isViewer}
                  value={String(selectedWidget.config.subtitle ?? '')}
                  onChange={(e) => {
                    updateWidget(selectedWidget.id, {
                      config: { ...selectedWidget.config, subtitle: e.target.value },
                    });
                    patchSnapshot({}, { bumpUnsaved: true });
                  }}
                  className="w-full px-3 py-1.5 rounded-lg bg-recessed border border-line text-xs text-ink focus:border-accent-ink disabled:opacity-50 transition-colors duration-150"
                />
              </div>
            </div>
          )}
        </div>

        {/* Group 2: Visualization / Ledger Settings */}
        {(selectedWidget.type === 'line' || selectedWidget.type === 'bar') && (
          <div className="p-3 rounded-lg bg-recessed/70 border border-line space-y-3">
            <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-ink-subtle">
              Series Styling
            </div>
            <div>
              <span className="block text-xs font-medium text-ink-muted mb-2">
                Palette Finish
              </span>
              <div className="flex items-center gap-2 flex-wrap">
                {WIDGET_COLORS.map((swatch) => {
                  const activeColor =
                    String(selectedWidget.config.color ?? '#C49A5A').toLowerCase() ===
                    swatch.value.toLowerCase();
                  return (
                    <button
                      key={swatch.value}
                      type="button"
                      disabled={isViewer}
                      title={swatch.label}
                      aria-label={`Set chart color to ${swatch.label}`}
                      aria-pressed={activeColor}
                      onClick={() => {
                        updateWidget(selectedWidget.id, {
                          config: { ...selectedWidget.config, color: swatch.value },
                        });
                        patchSnapshot({}, { bumpUnsaved: true });
                      }}
                      style={{ backgroundColor: swatch.value }}
                      className={`w-6 h-6 rounded-md border transition-transform duration-150 disabled:opacity-50 ${
                        activeColor
                          ? 'border-ink ring-2 ring-focus-ring scale-105'
                          : 'border-line-strong hover:scale-105'
                      }`}
                    />
                  );
                })}
              </div>
            </div>
            <label className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-recessed border border-line text-xs text-ink cursor-pointer">
              <span>Show Gridlines</span>
              <input
                type="checkbox"
                disabled={isViewer}
                checked={selectedWidget.config.showGrid !== false}
                onChange={(e) => {
                  updateWidget(selectedWidget.id, {
                    config: { ...selectedWidget.config, showGrid: e.target.checked },
                  });
                  patchSnapshot({}, { bumpUnsaved: true });
                }}
                className="w-4 h-4 accent-[#8A6427] dark:accent-[#C49A5A] rounded"
              />
            </label>
          </div>
        )}

        {selectedWidget.type === 'table' && (
          <div className="p-3 rounded-lg bg-recessed/70 border border-line space-y-2">
            <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-ink-subtle">
              Ledger Density
            </div>
            <label
              htmlFor={`${idPrefix}-table-limit`}
              className="block text-xs font-medium text-ink-muted"
            >
              Visible Rows
            </label>
            <select
              id={`${idPrefix}-table-limit`}
              disabled={isViewer}
              value={Number(selectedWidget.config.limit ?? 4)}
              onChange={(e) => {
                updateWidget(selectedWidget.id, {
                  config: { ...selectedWidget.config, limit: Number(e.target.value) },
                });
                patchSnapshot({}, { bumpUnsaved: true });
              }}
              className="w-full px-3 py-1.5 rounded-lg bg-recessed border border-line font-mono text-xs text-ink focus:border-accent-ink disabled:opacity-50"
            >
              <option value={2}>2 rows</option>
              <option value={3}>3 rows</option>
              <option value={4}>4 rows</option>
            </select>
          </div>
        )}

        {/* Group 3: Keyboard-accessible Position & Size controls */}
        <div className="p-3 rounded-lg bg-recessed/70 border border-line space-y-2.5 text-xs">
          <div className="flex items-center justify-between text-ink-muted">
            <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-ink-subtle">
              Grid Matrix
            </span>
            <span className="font-mono text-[11px] tabular-nums text-accent-ink font-medium">
              ({selectedWidget.layout.x},{selectedWidget.layout.y}) · {selectedWidget.layout.w}×
              {selectedWidget.layout.h}
            </span>
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            <button
              type="button"
              disabled={isViewer}
              aria-label="Move widget left"
              onClick={() => handleNudgeWidget(-1, 0)}
              className="min-h-[28px] rounded-md bg-elevated hover:bg-subtle active:translate-y-px border border-line flex items-center justify-center disabled:opacity-40 transition-all duration-150"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              disabled={isViewer}
              aria-label="Move widget up"
              onClick={() => handleNudgeWidget(0, -1)}
              className="min-h-[28px] rounded-md bg-elevated hover:bg-subtle active:translate-y-px border border-line flex items-center justify-center disabled:opacity-40 transition-all duration-150"
            >
              <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              disabled={isViewer}
              aria-label="Move widget down"
              onClick={() => handleNudgeWidget(0, 1)}
              className="min-h-[28px] rounded-md bg-elevated hover:bg-subtle active:translate-y-px border border-line flex items-center justify-center disabled:opacity-40 transition-all duration-150"
            >
              <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              disabled={isViewer}
              aria-label="Move widget right"
              onClick={() => handleNudgeWidget(1, 0)}
              className="min-h-[28px] rounded-md bg-elevated hover:bg-subtle active:translate-y-px border border-line flex items-center justify-center disabled:opacity-40 transition-all duration-150"
            >
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              disabled={isViewer}
              aria-label="Decrease widget width"
              onClick={() => handleNudgeWidget(0, 0, -1, 0)}
              className="min-h-[28px] rounded-md bg-elevated hover:bg-subtle active:translate-y-px border border-line font-mono text-xs disabled:opacity-40 transition-all duration-150"
            >
              W−
            </button>
            <button
              type="button"
              disabled={isViewer}
              aria-label="Increase widget width"
              onClick={() => handleNudgeWidget(0, 0, 1, 0)}
              className="min-h-[28px] rounded-md bg-elevated hover:bg-subtle active:translate-y-px border border-line font-mono text-xs disabled:opacity-40 transition-all duration-150"
            >
              W+
            </button>
            <button
              type="button"
              disabled={isViewer}
              aria-label="Decrease widget height"
              onClick={() => handleNudgeWidget(0, 0, 0, -1)}
              className="min-h-[28px] rounded-md bg-elevated hover:bg-subtle active:translate-y-px border border-line font-mono text-xs disabled:opacity-40 transition-all duration-150"
            >
              H−
            </button>
            <button
              type="button"
              disabled={isViewer}
              aria-label="Increase widget height"
              onClick={() => handleNudgeWidget(0, 0, 0, 1)}
              className="min-h-[28px] rounded-md bg-elevated hover:bg-subtle active:translate-y-px border border-line font-mono text-xs disabled:opacity-40 transition-all duration-150"
            >
              H+
            </button>
          </div>
        </div>

        <div className="flex gap-2 pt-1">
          <button
            type="button"
            disabled={isViewer}
            onClick={() => {
              duplicateWidget(selectedWidget.id);
              patchSnapshot({}, { bumpUnsaved: true });
              recordEvent('widget_added', `Duplicated "${selectedWidget.title}"`);
            }}
            className="flex-1 min-h-[34px] px-3 py-1.5 rounded-lg bg-elevated hover:bg-subtle active:translate-y-px border border-line text-xs font-medium text-ink flex items-center justify-center gap-1.5 disabled:opacity-45 transition-all duration-150"
          >
            <Copy className="w-3.5 h-3.5 text-accent-ink" aria-hidden="true" />
            <span>Duplicate</span>
          </button>
          <button
            type="button"
            disabled={isViewer}
            onClick={() => {
              deleteWidget(selectedWidget.id);
              patchSnapshot({}, { bumpUnsaved: true });
              recordEvent('widget_deleted', `Deleted "${selectedWidget.title}"`);
            }}
            className="min-h-[34px] px-3 py-1.5 rounded-lg bg-danger/10 hover:bg-danger/20 active:translate-y-px border border-danger/35 text-xs font-medium text-danger flex items-center justify-center gap-1.5 disabled:opacity-45 transition-all duration-150"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Delete</span>
          </button>
        </div>
      </div>
    ) : (
      <div className="p-3.5 rounded-lg bg-recessed border border-line text-xs text-ink-muted leading-relaxed space-y-1.5">
        <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-ink-subtle">
          No Selection
        </div>
        <p>
          Select a widget on the canvas to inspect parameters, adjust grid coordinates, or edit
          series finishes.
        </p>
      </div>
    );

  return (
    <div className="min-h-screen bg-app text-ink flex flex-col transition-colors duration-150">
      {/* Top Engineering Navbar */}
      <header className="min-h-[48px] py-1.5 border-b border-line bg-surface px-3 sm:px-4 flex flex-wrap items-center justify-between gap-2 sticky top-0 z-30">
        <div className="flex items-center justify-between w-full sm:w-auto gap-2.5 min-w-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-7 h-7 rounded-lg bg-accent text-on-accent flex items-center justify-center shrink-0">
              <Layers className="w-4 h-4" aria-hidden="true" />
            </div>
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="font-semibold text-sm tracking-tight text-ink">StateSync</span>
              <span className="text-ink-subtle font-mono text-xs" aria-hidden="true">
                /
              </span>
              {activeDashboard ? (
                <input
                  type="text"
                  aria-label="Dashboard title"
                  disabled={isViewer}
                  value={activeDashboard.title}
                  onChange={(e) => {
                    renameDashboard(e.target.value);
                    patchSnapshot({}, { bumpUnsaved: true });
                  }}
                  className="text-sm text-ink font-medium bg-transparent border border-transparent hover:border-line focus:border-accent-ink rounded-md px-1.5 py-0.5 truncate max-w-[140px] sm:max-w-[200px] disabled:opacity-70 transition-colors duration-150"
                />
              ) : (
                <span className="text-xs font-mono text-ink-muted">LOADING...</span>
              )}
            </div>
          </div>

          <div className="flex sm:hidden items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              title="Toggle light/dark theme"
              className="min-w-[32px] min-h-[32px] flex items-center justify-center rounded-lg text-ink-muted hover:text-ink hover:bg-elevated transition-colors duration-150"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Moon className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              onClick={() => logout()}
              aria-label="Sign out"
              title="Sign out"
              className="min-w-[32px] min-h-[32px] flex items-center justify-center rounded-lg text-ink-muted hover:text-ink hover:bg-elevated transition-colors duration-150"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap justify-between sm:justify-end w-full sm:w-auto">
          {peerDevices.length > 0 && (
            <div className="hidden md:flex items-center -space-x-1.5 mr-1">
              {peerDevices.map((peer) => (
                <div
                  key={peer.deviceId}
                  title={`${peer.deviceName} is active`}
                  aria-label={`${peer.deviceName} is active`}
                  style={{ borderColor: peer.color }}
                  className="w-6 h-6 rounded-md bg-elevated border-2 flex items-center justify-center font-mono text-[11px] font-bold text-ink"
                >
                  {peer.deviceName.slice(0, 1).toUpperCase()}
                </div>
              ))}
            </div>
          )}

          <StatusPill />

          <div className="hidden 2xl:flex items-center gap-1.5 px-2.5 h-8 rounded-lg bg-elevated border border-line font-mono text-xs text-ink-muted">
            <Laptop className="w-3.5 h-3.5 text-accent-ink" aria-hidden="true" />
            <span>{deviceName}</span>
          </div>

          <button
            type="button"
            onClick={() => setSplitDemoOpen(true)}
            aria-label="Open Split Screen Dual-Device Demo"
            title="Split Screen Dual-Device Demo"
            className="min-h-[32px] px-2.5 py-1 rounded-lg bg-elevated hover:bg-subtle border border-line text-xs font-medium text-ink flex items-center gap-1.5 transition-colors duration-150"
          >
            <Columns2 className="w-3.5 h-3.5 text-accent-ink" aria-hidden="true" />
            <span className="hidden sm:inline">Split</span>
          </button>

          {/* Desktop inline tools */}
          <div className="hidden xl:flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setQrOpen(true)}
              aria-label="QR Device Handoff"
              title="QR Device Handoff"
              className="min-h-[32px] px-2.5 py-1 rounded-lg bg-elevated hover:bg-subtle border border-line text-xs font-medium text-ink flex items-center gap-1.5 transition-colors duration-150"
            >
              <QrCode className="w-3.5 h-3.5 text-ink-muted" aria-hidden="true" />
              <span>QR</span>
            </button>

            <button
              type="button"
              aria-expanded={xrayOpen}
              onClick={() => setXrayOpen((v) => !v)}
              aria-label="Toggle State X-Ray Inspector"
              title="State X-Ray"
              className={`min-h-[32px] px-2.5 py-1 rounded-lg border text-xs font-medium flex items-center gap-1.5 transition-colors duration-150 ${
                xrayOpen
                  ? 'bg-copper/15 border-copper/50 text-copper-ink'
                  : 'bg-elevated hover:bg-subtle border-line text-ink'
              }`}
            >
              <ScanEye className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{xrayOpen ? "Hide What's Saved" : "What's Saved"}</span>
            </button>

            <button
              type="button"
              onClick={() => setHistoryOpen(true)}
              aria-label="Open Time Travel"
              title="Go Back in Time"
              className="min-h-[32px] px-2.5 py-1 rounded-lg bg-elevated hover:bg-subtle border border-line text-xs font-medium text-ink flex items-center gap-1.5 transition-colors duration-150"
            >
              <History className="w-3.5 h-3.5 text-ink-muted" aria-hidden="true" />
              <span>Time Travel</span>
            </button>

            <button
              type="button"
              onClick={() => setChaosOpen(true)}
              aria-label="Open Demo Controls (Ctrl+K)"
              title="Demo Controls (Ctrl+K)"
              className="min-h-[32px] px-2.5 py-1 rounded-lg bg-warn/10 hover:bg-warn/20 border border-warn/40 text-xs font-medium text-warn flex items-center gap-1.5 transition-colors duration-150"
            >
              <Zap className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Demo Controls</span>
            </button>
          </div>

          {/* Mobile & Tablet labeled Tools dropdown */}
          <div ref={toolsMenuRef} className="relative xl:hidden">
            <button
              type="button"
              aria-expanded={toolsMenuOpen}
              aria-haspopup="menu"
              onClick={() => setToolsMenuOpen((o) => !o)}
              className="min-h-[32px] px-2.5 py-1 rounded-lg bg-elevated hover:bg-subtle border border-line text-xs font-medium text-ink flex items-center gap-1.5 transition-colors duration-150"
            >
              <MoreHorizontal className="w-4 h-4" aria-hidden="true" />
              <span>Tools</span>
            </button>
            {toolsMenuOpen && (
              <div
                role="menu"
                aria-label="Workspace tools"
                className="absolute right-0 mt-1.5 w-52 rounded-xl bg-elevated border border-line-strong modal-shadow p-1.5 space-y-1 z-40"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setToolsMenuOpen(false);
                    setQrOpen(true);
                  }}
                  className="w-full min-h-[34px] px-3 py-1.5 rounded-lg text-left text-xs font-medium text-ink hover:bg-subtle flex items-center gap-2"
                >
                  <QrCode className="w-4 h-4 text-ink-muted" aria-hidden="true" />
                  <span>QR Handoff</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setToolsMenuOpen(false);
                    setXrayOpen((v) => !v);
                  }}
                  className="w-full min-h-[34px] px-3 py-1.5 rounded-lg text-left text-xs font-medium text-ink hover:bg-subtle flex items-center gap-2"
                >
                  <ScanEye className="w-4 h-4 text-accent-ink" aria-hidden="true" />
                  <span>{xrayOpen ? 'Hide State X-Ray' : 'State X-Ray'}</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setToolsMenuOpen(false);
                    setHistoryOpen(true);
                  }}
                  className="w-full min-h-[34px] px-3 py-1.5 rounded-lg text-left text-xs font-medium text-ink hover:bg-subtle flex items-center gap-2"
                >
                  <History className="w-4 h-4 text-ink-muted" aria-hidden="true" />
                  <span>Time-Travel History</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setToolsMenuOpen(false);
                    setChaosOpen(true);
                  }}
                  className="w-full min-h-[34px] px-3 py-1.5 rounded-lg text-left text-xs font-medium text-warn hover:bg-warn/10 flex items-center gap-2"
                >
                  <Zap className="w-4 h-4" aria-hidden="true" />
                  <span>Chaos Drawer (Ctrl+K)</span>
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            disabled={!token || saving || isViewer}
            onClick={() => token && saveActiveDashboard(token)}
            aria-label={saving ? 'Saving dashboard' : 'Save dashboard'}
            className="min-h-[32px] px-3 py-1 rounded-lg bg-accent hover:bg-accent-hover active:scale-[0.98] disabled:opacity-40 text-xs font-semibold text-on-accent flex items-center gap-1.5 transition-all duration-150"
          >
            <Save className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{saving ? 'Saving...' : 'Save'}</span>
          </button>

          <div className="hidden sm:flex items-center gap-1 pl-1.5 border-l border-line">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              title="Toggle light/dark theme"
              className="min-w-[32px] min-h-[32px] flex items-center justify-center rounded-lg text-ink-muted hover:text-ink hover:bg-elevated transition-colors duration-150"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Moon className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
            <span className="font-mono text-xs text-ink-muted hidden 2xl:inline px-1">
              {user?.email}
            </span>
            <button
              type="button"
              onClick={() => logout()}
              aria-label="Sign out"
              title="Sign out"
              className="min-w-[32px] min-h-[32px] flex items-center justify-center rounded-lg text-ink-muted hover:text-ink hover:bg-elevated transition-colors duration-150"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {/* 3-App Workspace Switcher */}
      <div className="px-3 sm:px-4 py-1.5 border-b border-line bg-elevated/60 flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-1.5">
          {(
            [
              { id: 'snake' as WorkspaceApp, label: 'Snake Game', icon: Gamepad2 },
              { id: 'code' as WorkspaceApp, label: 'Code Editor', icon: Code2 },
              { id: 'dashboard' as WorkspaceApp, label: 'Dashboard', icon: LayoutGrid },
            ] as const
          ).map((tab) => {
            const TabIcon = tab.icon;
            const active = (snapshot.activeApp ?? 'snake') === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => patchSnapshot({ activeApp: tab.id })}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                  active
                    ? 'bg-accent text-on-accent shadow-sm'
                    : 'text-ink-muted hover:text-ink hover:bg-surface'
                }`}
              >
                <TabIcon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              const next = !simulatedOffline;
              setSimulatedOffline(next);
              useDashboardStore.getState().yjsSession?.setSimulatedOffline(next);
              setStatus(next ? 'offline' : 'syncing');
              pushToast(
                next ? 'Offline — your work is safe locally' : 'Reconnected — syncing changes',
                next ? 'warning' : 'success'
              );
            }}
            className={`px-3 py-1 rounded-lg text-xs font-semibold border transition-colors ${
              simulatedOffline
                ? 'bg-ok/15 border-ok/40 text-ok hover:bg-ok/25'
                : 'bg-danger/10 border-danger/30 text-danger hover:bg-danger/20'
            }`}
          >
            {simulatedOffline ? 'Reconnect' : 'Go Offline'}
          </button>
        </div>
      </div>

      {snapshot.activeApp === 'snake' && (
        <SnakeApp
          state={snapshot.snakeState}
          onChangeState={(nextSnake) => {
            patchSnapshot({ snakeState: nextSnake }, { bumpUnsaved: true });
          }}
        />
      )}

      {snapshot.activeApp === 'code' && activeDashboard && (
        <CodeEditorApp
          roomId={activeDashboard.id}
          namespace="default"
          deviceName={deviceName}
          simulatedOffline={simulatedOffline}
          codeState={snapshot.codeState}
          onChangeCodeState={(patch) => {
            patchSnapshot({ codeState: { ...snapshot.codeState, ...patch } }, { bumpUnsaved: true });
          }}
          onSyncStatusChange={(s) => setStatus(s)}
        />
      )}

      {(snapshot.activeApp ?? 'snake') === 'dashboard' && (
        <>
          {/* 4-Step XState Workflow Bar */}
          <WorkflowStepper
            currentStep={currentStep}
            onSelectStep={handleStepSelect}
            role={role}
            onChangeRole={handleRoleChange}
            zoom={snapshot.zoom}
            onChangeZoom={(zoom) => patchSnapshot({ zoom })}
          />

      {isViewer && (
        <div
          role="status"
          className="bg-warn/10 border-b border-warn/30 px-4 py-1.5 text-xs text-warn flex items-center justify-center gap-2 font-medium"
        >
          <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>
            VIEWER MODE — editing, dragging, and publishing are disabled on client &amp; server.
          </span>
        </div>
      )}

      {/* Main Workspace */}
      {currentStep === 'template' && (
        <div className="flex-1 overflow-auto">
          <TemplateStepView
            selectedTemplateId={wfState.context.templateId}
            disabled={isViewer}
            onSelectTemplate={(templateId) => {
              wfSend({ type: 'SELECT_TEMPLATE', templateId });
              patchSnapshot({}, { bumpUnsaved: true });
            }}
            onNext={() => handleStepSelect('widgets')}
          />
        </div>
      )}

      {currentStep === 'configure' && (
        <div className="flex-1 overflow-auto">
          <ConfigureStepView
            draft={snapshot.draftCalculations}
            disabled={isViewer}
            onChangeDraft={(patch) => {
              const nextDraft = { ...snapshot.draftCalculations, ...patch };
              wfSend({ type: 'UPDATE_DRAFT', patch: nextDraft });
              patchSnapshot({ draftCalculations: nextDraft }, { bumpUnsaved: true });
            }}
            onNext={() => handleStepSelect('publish')}
          />
        </div>
      )}

      {currentStep === 'publish' && activeDashboard && (
        <div className="flex-1 overflow-auto">
          <PublishStepView
            dashboardTitle={activeDashboard.title}
            widgetCount={activeDashboard.widgets.length}
            published={activeDashboard.published || Boolean(wfState.context.publishedAt)}
            publishedAt={wfState.context.publishedAt ?? activeDashboard.publishedAt}
            role={role}
            queue={queue}
            onPublish={handlePublish}
          />
        </div>
      )}

      {currentStep === 'widgets' && (
        <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
          <div className="flex-1 flex overflow-hidden">
            <aside
              aria-label="Widget Palette"
              className="w-56 border-r border-line bg-surface p-3 flex-col gap-3 shrink-0 hidden lg:flex"
            >
              <div className="flex items-center justify-between px-1">
                <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-muted">
                  Widgets
                </span>
                <span className="font-mono text-[11px] text-ink-subtle">0{PALETTE.length}</span>
              </div>
              <div className="space-y-1.5">
                {PALETTE.map((item) => {
                  const Icon = item.icon;
                  return (
            <button
              key={item.type}
              type="button"
              disabled={isViewer}
              onClick={() => handleAddWidget(item.type, item.label)}
              className="group relative w-full text-left p-2.5 pl-3 rounded-lg bg-elevated hover:bg-subtle active:translate-y-px border border-line hover:border-line-strong surface-card disabled:opacity-45 transition-all duration-150 overflow-hidden"
            >
              <span
                aria-hidden="true"
                className="absolute inset-y-2 left-0 w-0.5 rounded-r bg-accent opacity-0 group-hover:opacity-100 transition-opacity duration-150"
              />
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-md bg-recessed border border-line text-accent-ink flex items-center justify-center shrink-0">
                  <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-semibold text-ink truncate">
                      {item.label}
                    </span>
                    <span className="font-mono text-[10px] text-ink-subtle">
                      {item.code}
                    </span>
                  </div>
                  <div className="text-xs text-ink-muted truncate">{item.desc}</div>
                </div>
              </div>
            </button>
                  );
                })}
              </div>
            </aside>

            <div className="flex-1 flex flex-col overflow-hidden">
              {/* Mobile & Tablet quick-add + inspector toggle bar */}
              <div className="lg:hidden border-b border-line bg-surface px-3 py-2 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 flex-wrap">
                  {PALETTE.map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.type}
                        type="button"
                        disabled={isViewer}
                        onClick={() => handleAddWidget(item.type, item.label)}
                        className="min-h-[30px] px-2.5 py-1 rounded-lg bg-elevated hover:bg-subtle border border-line text-xs font-medium text-ink flex items-center gap-1 disabled:opacity-45"
                      >
                        <Icon className="w-3.5 h-3.5 text-accent-ink" aria-hidden="true" />
                        <span>+ {item.code}</span>
                      </button>
                    );
                  })}
                </div>
                {selectedWidget && (
                  <button
                    type="button"
                    aria-expanded={mobileInspectorOpen}
                    onClick={() => setMobileInspectorOpen((v) => !v)}
                    className="ml-auto min-h-[30px] px-2.5 py-1 rounded-lg bg-elevated border border-copper/60 text-xs font-medium text-copper-ink transition-colors duration-150"
                  >
                    {mobileInspectorOpen ? 'Close Inspector' : `Inspect: ${selectedWidget.title}`}
                  </button>
                )}
              </div>

              {mobileInspectorOpen && selectedWidget && (
                <div className="lg:hidden border-b border-line bg-surface p-4">
                  {renderInspectorBody('mobile-inspector')}
                </div>
              )}

              <main
                ref={canvasRef}
                onScroll={(e) => {
                  const target = e.currentTarget;
                  patchSnapshot({
                    scrollOffset: { x: target.scrollLeft, y: target.scrollTop },
                  });
                }}
                className="flex-1 overflow-auto p-4 canvas-grid-bg"
                onClick={() => selectWidget(null)}
              >
                {activeDashboard ? (
                  activeDashboard.widgets.length === 0 ? (
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="max-w-md mx-auto mt-10 p-6 rounded-xl bg-elevated border border-line text-center space-y-4 surface-card"
                    >
                      <div className="w-10 h-10 rounded-lg bg-app border border-line text-accent-ink flex items-center justify-center mx-auto">
                        <Plus className="w-5 h-5" aria-hidden="true" />
                      </div>
                      <div>
                        <h3 className="text-sm font-semibold text-ink">
                          Dashboard canvas is empty
                        </h3>
                        <p className="text-xs text-ink-muted mt-1">
                          Insert a KPI, chart, or table to begin live CRDT synchronization.
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center justify-center gap-2">
                        {PALETTE.map((item) => {
                          const Icon = item.icon;
                          return (
                            <button
                              key={item.type}
                              type="button"
                              disabled={isViewer}
                              onClick={() => handleAddWidget(item.type, item.label)}
                              className="min-h-[34px] px-3 py-1.5 rounded-lg bg-app hover:bg-subtle border border-line text-xs font-medium text-ink flex items-center gap-1.5 disabled:opacity-45 transition-colors duration-150"
                            >
                              <Icon className="w-3.5 h-3.5 text-accent-ink" aria-hidden="true" />
                              <span>Add {item.code}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <div
                      style={{
                        width: `${100 / snapshot.zoom}%`,
                        transform: `scale(${snapshot.zoom})`,
                        transformOrigin: 'top left',
                      }}
                    >
                      <ResponsiveGridLayout
                        className="layout"
                        layouts={responsiveLayouts}
                        breakpoints={{ lg: 860, md: 680, sm: 440, xs: 360, xxs: 0 }}
                        cols={{ lg: 12, md: 12, sm: 6, xs: 2, xxs: 1 }}
                        rowHeight={74}
                        margin={[14, 14]}
                        isDraggable={!isViewer}
                        isResizable={!isViewer}
                        draggableHandle=".drag-handle"
                        draggableCancel=".no-drag"
                        onBreakpointChange={(bp) => {
                          currentBreakpointRef.current = bp;
                        }}
                        onLayoutChange={(currentLayout) => handleLayoutChange(currentLayout)}
                      >
                        {activeDashboard.widgets.map((widget) => {
                          const isSelected = widget.id === selectedWidgetId;
                          const peer = peerDevices.find((p) => p.selectedWidgetId === widget.id);
                          const typeAccentTop =
                            widget.type === 'kpi'
                              ? 'border-t-2 border-t-accent/70'
                              : widget.type === 'table'
                                ? 'border-t border-t-line-strong'
                                : '';
                          return (
                            <div
                              key={widget.id}
                              tabIndex={0}
                              aria-label={`${widget.title} widget`}
                              aria-selected={isSelected}
                              onClick={(e) => {
                                e.stopPropagation();
                                selectWidget(widget.id);
                              }}
                              onKeyDown={(e) => {
                                if (e.target !== e.currentTarget) return;
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  selectWidget(widget.id);
                                } else if (e.key === 'Escape' && isSelected) {
                                  selectWidget(null);
                                }
                              }}
                              style={peer && !isSelected ? { borderColor: peer.color } : undefined}
                              className={`rounded-[10px] bg-elevated border transition-all duration-150 flex flex-col overflow-hidden relative ${typeAccentTop} ${
                                isSelected
                                  ? 'border-copper/85 border-l-2 border-l-copper surface-selected'
                                  : 'border-line hover:border-line-strong surface-card hover:-translate-y-[1px]'
                              }`}
                            >
                              <div
                                className={`drag-handle cursor-grab active:cursor-grabbing px-3 border-b flex items-center justify-between gap-2 shrink-0 ${
                                  widget.type === 'kpi'
                                    ? 'h-8 border-line/70 bg-surface/45'
                                    : widget.type === 'table'
                                      ? 'h-9 border-line bg-surface/90'
                                      : 'h-9 border-line bg-surface/70'
                                }`}
                              >
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <GripVertical
                                    className="w-3.5 h-3.5 text-ink-subtle shrink-0"
                                    aria-hidden="true"
                                  />
                                  {isSelected && (
                                    <span
                                      aria-hidden="true"
                                      className="w-1.5 h-1.5 rounded-full bg-copper shrink-0"
                                    />
                                  )}
                                  <span className="text-xs font-medium text-ink truncate">
                                    {widget.title}
                                  </span>
                                </div>
                                <div className="flex items-center gap-1 shrink-0">
                                  {peer && (
                                    <span
                                      style={{ backgroundColor: peer.color }}
                                      className="px-1.5 py-0.5 rounded font-mono text-[10px] font-semibold text-[#171814] max-w-[84px] truncate"
                                    >
                                      {peer.deviceName}
                                    </span>
                                  )}
                                  {isSelected && widget.layout.w >= 6 && (
                                    <span className="hidden sm:inline-flex px-1.5 py-0.5 rounded bg-copper/15 border border-copper/35 font-mono text-[9px] font-semibold tracking-[0.06em] text-copper-ink">
                                      SEL
                                    </span>
                                  )}
                                  <span className="font-mono text-[10px] tracking-[0.04em] text-ink-subtle">
                                    {WIDGET_CODE[widget.type]}
                                  </span>
                                  {!isViewer && (
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        deleteWidget(widget.id);
                                        patchSnapshot({}, { bumpUnsaved: true });
                                        recordEvent('widget_deleted', `Deleted "${widget.title}"`);
                                      }}
                                      aria-label={`Delete ${widget.title}`}
                                      title="Delete widget"
                                      className="no-drag min-w-[28px] min-h-[28px] flex items-center justify-center rounded-md text-ink-subtle hover:text-danger hover:bg-subtle transition-colors duration-150"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                    </button>
                                  )}
                                </div>
                              </div>
                              <div className={`flex-1 overflow-hidden ${widget.type === 'table' ? 'p-2.5' : 'p-3.5'}`}>
                                <WidgetRenderer widget={widget} />
                              </div>
                            </div>
                          );
                        })}
                      </ResponsiveGridLayout>
                    </div>
                  )
                ) : (
                  <div
                    role="status"
                    aria-busy="true"
                    aria-label="Loading dashboard widgets"
                    className="grid grid-cols-1 md:grid-cols-2 gap-3"
                  >
                    <div className="h-44 rounded-[10px] bg-elevated border border-line animate-pulse motion-reduce:animate-none" />
                    <div className="h-44 rounded-[10px] bg-elevated border border-line animate-pulse motion-reduce:animate-none" />
                    <div className="h-56 rounded-[10px] bg-elevated border border-line animate-pulse motion-reduce:animate-none" />
                    <div className="h-56 rounded-[10px] bg-elevated border border-line animate-pulse motion-reduce:animate-none" />
                  </div>
                )}
              </main>
            </div>
          </div>

          <aside
            aria-label="Widget Inspector"
            className="w-72 border-l border-line bg-surface p-3.5 shrink-0 hidden lg:flex flex-col gap-3 overflow-y-auto"
          >
            <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-muted">
              Inspector
            </div>
            {renderInspectorBody('desktop-inspector')}
          </aside>
        </div>
      )}
      </>
      )}

      {/* Live Session Telemetry Footer */}
      <footer className="hidden sm:flex items-center justify-between gap-4 px-4 h-7 border-t border-line bg-surface font-mono text-[11px] tabular-nums text-ink-muted">
        <div className="flex items-center gap-4 min-w-0">
          <span>
            SNAP <strong className="text-ink">v{version}</strong>
          </span>
          <span>
            LAMPORT <strong className="text-accent-ink">L={lamportClock}</strong>
          </span>
          <span>
            IDB {lastSavedLocalAt ? new Date(lastSavedLocalAt).toLocaleTimeString() : 'READY'}
          </span>
          <span>
            SERVER{' '}
            {lastSyncedServerAt
              ? `SYNCED ${new Date(lastSyncedServerAt).toLocaleTimeString()}`
              : 'PENDING'}
          </span>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <span className={snapshot.unsavedCount > 0 ? 'text-warn font-semibold' : ''}>
            UNSAVED {snapshot.unsavedCount}
          </span>
          <button
            type="button"
            onClick={() => setChaosOpen(true)}
            className="min-h-[24px] px-1.5 rounded text-ink-muted hover:text-ink hover:bg-subtle underline decoration-dotted underline-offset-2 transition-colors duration-150"
          >
            CTRL+K CHAOS
          </button>
        </div>
      </footer>

      {/* Cross-Device Resume Card */}
      {remoteResumeCandidate && activeDashboard && (
        <ResumeCard
          candidate={remoteResumeCandidate}
          dashboardTitle={activeDashboard.title}
          widgets={activeDashboard.widgets}
          onResumeExact={handleResumeExact}
          onStartFresh={dismissResumeCandidate}
        />
      )}

      {/* Visual Conflict Resolver */}
      {conflictCandidate && (
        <ConflictResolverModal
          localSnapshot={snapshot}
          localLamport={lamportClock}
          localDeviceName={deviceName}
          remoteRecord={conflictCandidate}
          onResolve={async (resolved: SessionSnapshotData, strategy) => {
            const nextLamport = Math.max(lamportClock, conflictCandidate.lamportClock) + 1;
            patchSnapshot(resolved);
            wfSend({ type: 'GO_TO_STEP', step: resolved.workflowStep });
            wfSend({ type: 'UPDATE_DRAFT', patch: resolved.draftCalculations });
            clearConflict();
            if (token && activeDashboard) {
              await syncToServer(token, activeDashboard.id, deviceId, deviceName, true);
            }
            recordEvent(
              'conflict_resolved',
              `Resolved conflict via ${strategy} (L=${nextLamport})`,
              resolved.workflowStep
            );
            pushToast(`Conflict resolved (${strategy.replace('_', ' ')})`, 'success');
          }}
        />
      )}

      {/* Time-Travel Scrubber */}
      {historyOpen && (
        <TimeTravelModal
          events={events}
          onClose={() => setHistoryOpen(false)}
          onRestore={(entry: EventLogEntry) => {
            useDashboardStore.getState().applyRemoteYjsPatch({
              widgets: entry.stateSnapshot.widgets,
              workflowStep: entry.stateSnapshot.workflowStep,
            });
            useDashboardStore.getState().yjsSession?.writeWidgets(entry.stateSnapshot.widgets);
            wfSend({ type: 'GO_TO_STEP', step: entry.stateSnapshot.workflowStep });
            wfSend({ type: 'UPDATE_DRAFT', patch: entry.stateSnapshot.draftCalculations });
            patchSnapshot({
              workflowStep: entry.stateSnapshot.workflowStep,
              draftCalculations: entry.stateSnapshot.draftCalculations,
            });
            recordEvent(
              'snapshot_restored',
              `Restored checkpoint: ${entry.summary}`,
              entry.stateSnapshot.workflowStep
            );
            setHistoryOpen(false);
            pushToast(`Restored state to "${entry.summary}"`, 'success');
          }}
        />
      )}

      {/* Chaos Panel (Ctrl+K) */}
      <ChaosPanel
        open={chaosOpen}
        onClose={() => setChaosOpen(false)}
        simulatedOffline={simulatedOffline}
        slowNetwork={slowNetwork}
        onToggleOffline={() => {
          const next = !simulatedOffline;
          setSimulatedOffline(next);
          useDashboardStore.getState().yjsSession?.setSimulatedOffline(next);
          setStatus(next ? 'offline' : 'syncing');
          pushToast(
            next ? 'Chaos: Simulated Offline enabled' : 'Chaos: Reconnected to WebSocket',
            next ? 'warning' : 'success'
          );
        }}
        onToggleSlowNetwork={() => {
          const next = !slowNetwork;
          setSlowNetwork(next);
          pushToast(
            next ? 'Chaos: Slow 3G network enabled' : 'Chaos: Normal network restored',
            'info'
          );
        }}
        onSimulateCrash={() => {
          // Condition 5: Hard crash with NO graceful persistToIdb() save
          window.location.reload();
        }}
        onCreateConflict={async () => {
          if (!token || !activeDashboard) return;
          setChaosOpen(false);
          try {
            const res = await apiRequest<{ conflictSnapshot: RemoteSnapshotRecord }>(
              '/api/snapshots/simulate-conflict',
              {
                method: 'POST',
                token,
                body: JSON.stringify({
                  dashboardId: activeDashboard.id,
                  currentLamport: lamportClock,
                  currentStep,
                }),
              }
            );
            useSnapshotStore.setState({ conflictCandidate: res.conflictSnapshot });
          } catch (err) {
            pushToast((err as Error).message, 'error');
          }
        }}
        onClearLocalCache={async () => {
          await idbClearNamespace('default');
          pushToast('Cleared local IndexedDB cache', 'warning');
          setChaosOpen(false);
        }}
      />

      {/* State X-Ray Drawer */}
      <StateXRayPanel
        open={xrayOpen}
        onClose={() => setXrayOpen(false)}
        snapshot={snapshot}
        version={version}
        lamportClock={lamportClock}
        queue={queue}
        isSynced={!simulatedOffline && status === 'synced'}
      />

      {/* QR Handoff Modal */}
      {token && activeDashboard && (
        <QrHandoffModal
          open={qrOpen}
          onClose={() => setQrOpen(false)}
          token={token}
          dashboardId={activeDashboard.id}
          deviceName={deviceName}
          snapshot={snapshot}
        />
      )}
    </div>
  );
}
