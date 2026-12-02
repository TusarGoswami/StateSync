import { useEffect, useMemo, useRef, useState } from 'react';
import RGL, { WidthProvider, type Layout } from 'react-grid-layout';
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
} from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { useDashboardStore } from '../store/dashboardStore';
import {
  useSnapshotStore,
  type RemoteSnapshotRecord,
  type SessionSnapshotData,
} from '../store/snapshotStore';
import { usePendingActionsStore } from '../store/pendingActionsStore';
import { useEventLogStore, type EventLogEntry } from '../store/eventLogStore';
import { useSyncStore } from '../store/syncStore';
import { apiRequest } from '../lib/api';
import { idbClearNamespace } from '../lib/idb';
import { workflowMachine } from '../machines/workflowMachine';
import { WidgetRenderer } from './WidgetRenderer';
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

const ReactGridLayout = WidthProvider(RGL);

const PALETTE: Array<{ type: WidgetType; label: string; desc: string; icon: typeof LineIcon }> = [
  { type: 'kpi', label: 'KPI Card', desc: 'Single metric + delta', icon: Hash },
  { type: 'line', label: 'Line Chart', desc: 'Time-series trend', icon: LineIcon },
  { type: 'bar', label: 'Bar Chart', desc: 'Categorical comparison', icon: BarChart3 },
  { type: 'table', label: 'Data Table', desc: 'Structured records', icon: Table2 },
];

export function DashboardDesigner() {
  const { user, token, deviceId, deviceName, switchRole, logout } = useAuthStore();
  const {
    activeDashboard,
    selectedWidgetId,
    selectWidget,
    addWidget,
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
  const canvasRef = useRef<HTMLDivElement | null>(null);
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
      color: '#22d3ee',
      selectedWidgetId,
    });
  }, [selectedWidgetId, patchSnapshot, deviceId, deviceName]);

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
    pushToast(`Resumed exact state from ${remoteResumeCandidate.deviceName}`, 'success');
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

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Top Navbar */}
      <header className="h-14 border-b border-slate-800/80 bg-slate-900/60 backdrop-blur-md px-4 flex items-center justify-between gap-4 sticky top-0 z-30">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-cyan-400 flex items-center justify-center">
            <Layers className="w-4 h-4 text-white" />
          </div>
          <div className="flex items-center gap-2">
            <span className="font-semibold text-sm tracking-tight">StateSync</span>
            <span className="text-slate-600">/</span>
            <span className="text-sm text-slate-200 font-medium truncate max-w-[160px]">
              {activeDashboard?.title ?? 'Loading...'}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {peerDevices.length > 0 && (
            <div className="hidden md:flex items-center -space-x-1.5 mr-1">
              {peerDevices.map((peer) => (
                <div
                  key={peer.deviceId}
                  title={`${peer.deviceName} is active`}
                  style={{ borderColor: peer.color }}
                  className="w-6 h-6 rounded-full bg-slate-800 border-2 flex items-center justify-center text-[10px] font-bold text-white"
                >
                  {peer.deviceName.slice(0, 1).toUpperCase()}
                </div>
              ))}
            </div>
          )}

          <StatusPill />

          <div className="hidden xl:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-800/70 border border-slate-700/60 text-xs text-slate-300">
            <Laptop className="w-3.5 h-3.5 text-cyan-400" />
            <span>{deviceName}</span>
          </div>

          <button
            type="button"
            onClick={() => setSplitDemoOpen(true)}
            className="px-2.5 py-1.5 rounded-xl bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 text-xs font-medium text-cyan-200 flex items-center gap-1.5 transition-colors"
            title="Split Screen Dual-Device Demo"
          >
            <Columns2 className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Split Demo</span>
          </button>

          <button
            type="button"
            onClick={() => setQrOpen(true)}
            className="px-2.5 py-1.5 rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700/60 text-xs font-medium text-slate-200 flex items-center gap-1.5 transition-colors"
            title="QR Device Handoff"
          >
            <QrCode className="w-3.5 h-3.5 text-cyan-400" />
            <span className="hidden lg:inline">QR</span>
          </button>

          <button
            type="button"
            onClick={() => setXrayOpen((v) => !v)}
            className={`px-2.5 py-1.5 rounded-xl border text-xs font-medium flex items-center gap-1.5 transition-colors ${
              xrayOpen
                ? 'bg-indigo-600/25 border-indigo-500 text-indigo-200'
                : 'bg-slate-800/80 hover:bg-slate-800 border-slate-700/60 text-slate-200'
            }`}
            title="State X-Ray"
          >
            <ScanEye className="w-3.5 h-3.5 text-indigo-400" />
            <span className="hidden lg:inline">X-Ray</span>
          </button>

          <button
            type="button"
            onClick={() => setHistoryOpen(true)}
            className="px-2.5 py-1.5 rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700/60 text-xs font-medium text-slate-200 flex items-center gap-1.5 transition-colors"
            title="Time-Travel History"
          >
            <History className="w-3.5 h-3.5 text-indigo-400" />
            <span className="hidden lg:inline">History</span>
          </button>

          <button
            type="button"
            onClick={() => setChaosOpen(true)}
            className="px-2.5 py-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-xs font-medium text-rose-200 flex items-center gap-1.5 transition-colors"
            title="Chaos Panel (Ctrl+K)"
          >
            <Zap className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">Chaos</span>
          </button>

          <button
            type="button"
            disabled={!token || saving || isViewer}
            onClick={() => token && saveActiveDashboard(token)}
            className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-xs font-semibold text-white flex items-center gap-1.5 transition-colors"
          >
            <Save className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{saving ? 'Saving...' : 'Save'}</span>
          </button>

          <div className="flex items-center gap-2 pl-2 border-l border-slate-800">
            <button
              type="button"
              onClick={toggleTheme}
              title="Toggle light/dark theme"
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <span className="text-xs text-slate-400 hidden 2xl:inline">{user?.email}</span>
            <button
              type="button"
              onClick={() => logout()}
              title="Sign out"
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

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
        <div className="bg-amber-500/10 border-b border-amber-500/25 px-4 py-1.5 text-xs text-amber-300 flex items-center justify-center gap-2">
          <Lock className="w-3.5 h-3.5" />
          <span>
            Read-only Viewer Mode — editing, dragging, and publishing are disabled on client & server.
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
        <div className="flex-1 flex overflow-hidden">
          <aside className="w-60 border-r border-slate-800/80 bg-slate-900/30 p-4 flex flex-col gap-3 shrink-0 hidden md:flex">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Widget Palette
            </div>
            <div className="space-y-2">
              {PALETTE.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.type}
                    type="button"
                    disabled={isViewer}
                    onClick={() => {
                      addWidget(item.type);
                      patchSnapshot({}, { bumpUnsaved: true });
                      recordEvent('widget_added', `Added ${item.label} widget`);
                    }}
                    className="w-full text-left p-3 rounded-xl bg-slate-900/80 hover:bg-slate-800/80 border border-slate-800 hover:border-indigo-500/40 disabled:opacity-45 transition-all group"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-indigo-500/10 text-indigo-400 flex items-center justify-center group-hover:bg-indigo-500/20">
                        <Icon className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="text-sm font-medium text-slate-200">{item.label}</div>
                        <div className="text-[11px] text-slate-400">{item.desc}</div>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </aside>

          <main
            ref={canvasRef}
            onScroll={(e) => {
              const target = e.currentTarget;
              patchSnapshot({
                scrollOffset: { x: target.scrollLeft, y: target.scrollTop },
              });
            }}
            className="flex-1 overflow-auto p-6 bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:20px_20px]"
            onClick={() => selectWidget(null)}
          >
            {activeDashboard ? (
              <div style={{ transform: `scale(${snapshot.zoom})`, transformOrigin: 'top left' }}>
                <ReactGridLayout
                  className="layout"
                  layout={layouts}
                  cols={12}
                  rowHeight={64}
                  margin={[16, 16]}
                  isDraggable={!isViewer}
                  isResizable={!isViewer}
                  draggableHandle=".drag-handle"
                  draggableCancel=".no-drag"
                  onLayoutChange={handleLayoutChange}
                >
                  {activeDashboard.widgets.map((widget) => {
                    const isSelected = widget.id === selectedWidgetId;
                    const peer = peerDevices.find((p) => p.selectedWidgetId === widget.id);
                    return (
                      <div
                        key={widget.id}
                        onClick={(e) => {
                          e.stopPropagation();
                          selectWidget(widget.id);
                        }}
                        style={peer && !isSelected ? { borderColor: peer.color } : undefined}
                        className={`rounded-2xl bg-slate-900/85 backdrop-blur-md border transition-colors flex flex-col overflow-hidden relative ${
                          isSelected
                            ? 'border-indigo-500 ring-2 ring-indigo-500/25'
                            : 'border-slate-800/90 hover:border-slate-700'
                        }`}
                      >
                        {peer && (
                          <span
                            style={{ backgroundColor: peer.color }}
                            className="absolute top-1.5 right-9 z-20 px-1.5 py-0.5 rounded text-[9px] font-bold text-slate-950"
                          >
                            {peer.deviceName}
                          </span>
                        )}
                        <div className="drag-handle cursor-grab active:cursor-grabbing px-3.5 py-2.5 border-b border-slate-800/80 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <GripVertical className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                            <span className="text-xs font-semibold text-slate-200 truncate">
                              {widget.title}
                            </span>
                          </div>
                          {!isViewer && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                deleteWidget(widget.id);
                                patchSnapshot({}, { bumpUnsaved: true });
                                recordEvent('widget_deleted', `Deleted "${widget.title}"`);
                              }}
                              className="no-drag p-1 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                              title="Delete widget"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                        <div className="flex-1 p-3.5 overflow-hidden">
                          <WidgetRenderer widget={widget} />
                        </div>
                      </div>
                    );
                  })}
                </ReactGridLayout>
              </div>
            ) : (
              <div className="h-full flex items-center justify-center text-slate-500 text-sm">
                Loading dashboard...
              </div>
            )}
          </main>

          <aside className="w-72 border-l border-slate-800/80 bg-slate-900/30 p-4 shrink-0 hidden lg:flex flex-col gap-4">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Inspector
            </div>
            {selectedWidget ? (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Widget Title</label>
                  <input
                    type="text"
                    disabled={isViewer}
                    value={selectedWidget.title}
                    onChange={(e) => {
                      updateWidget(selectedWidget.id, { title: e.target.value });
                      patchSnapshot({}, { bumpUnsaved: true });
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950/80 border border-slate-800 text-sm focus:outline-none focus:border-indigo-500 disabled:opacity-50"
                  />
                </div>

                {selectedWidget.type === 'kpi' && (
                  <>
                    <div>
                      <label className="block text-xs text-slate-400 mb-1">KPI Value</label>
                      <input
                        type="text"
                        disabled={isViewer}
                        value={String(selectedWidget.config.value ?? '')}
                        onChange={(e) => {
                          updateWidget(selectedWidget.id, {
                            config: { ...selectedWidget.config, value: e.target.value },
                          });
                          patchSnapshot({}, { bumpUnsaved: true });
                        }}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950/80 border border-slate-800 text-sm focus:outline-none focus:border-indigo-500 disabled:opacity-50"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-slate-400 mb-1">Delta</label>
                      <input
                        type="text"
                        disabled={isViewer}
                        value={String(selectedWidget.config.delta ?? '')}
                        onChange={(e) => {
                          updateWidget(selectedWidget.id, {
                            config: { ...selectedWidget.config, delta: e.target.value },
                          });
                          patchSnapshot({}, { bumpUnsaved: true });
                        }}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950/80 border border-slate-800 text-sm focus:outline-none focus:border-indigo-500 disabled:opacity-50"
                      />
                    </div>
                  </>
                )}

                <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/80 text-xs space-y-1 text-slate-400">
                  <div className="flex justify-between">
                    <span>Type</span>
                    <span className="text-slate-200 uppercase">{selectedWidget.type}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Position</span>
                    <span className="font-mono text-slate-200">
                      ({selectedWidget.layout.x}, {selectedWidget.layout.y})
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Size</span>
                    <span className="font-mono text-slate-200">
                      {selectedWidget.layout.w} × {selectedWidget.layout.h}
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-xs text-slate-500 leading-relaxed">
                Click any widget on the canvas to inspect and edit its properties, or add a new
                widget from the left palette.
              </div>
            )}
          </aside>
        </div>
      )}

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
        onSimulateCrash={async () => {
          await persistToIdb('default');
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
