import { useEffect, useRef, useState } from 'react';
import { Laptop, Tablet, Wifi, WifiOff, Plus, Trash2, ArrowLeft, Layers, Code2, LayoutGrid } from 'lucide-react';
import { DashboardYjsSession } from '../lib/yjsClient';
import { WidgetRenderer } from './WidgetRenderer';
import { CodeEditorApp, type CodeSnapshotState } from './CodeEditorApp';
import type { WidgetItem, WorkflowStep } from '../types';

interface DevicePaneProps {
  title: string;
  deviceId: string;
  namespace: string;
  color: string;
  dashboardId: string;
  initialWidgets: WidgetItem[];
  icon: typeof Laptop;
  frameClassName: string;
}

function DevicePane({
  title,
  deviceId,
  namespace,
  color,
  dashboardId,
  initialWidgets,
  icon: Icon,
  frameClassName,
}: DevicePaneProps) {
  const [widgets, setWidgets] = useState<WidgetItem[]>(initialWidgets);
  const [step, setStep] = useState<WorkflowStep>('widgets');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [offline, setOffline] = useState(false);
  const [paneMode, setPaneMode] = useState<'code' | 'dashboard'>('code');
  const [codeState, setCodeState] = useState<CodeSnapshotState>({
    activeFile: 'app.ts',
    cursorOffset: 0,
    cursorLine: 1,
    cursorCol: 1,
    scrollTop: 0,
    previewText: '',
  });
  const [syncStatus, setSyncStatus] = useState<'online' | 'offline' | 'syncing' | 'synced'>('syncing');
  const [pending, setPending] = useState(0);
  const [peerSelections, setPeerSelections] = useState<
    Array<{ deviceName: string; color: string; selectedWidgetId: string | null }>
  >([]);

  const sessionRef = useRef<DashboardYjsSession | null>(null);

  useEffect(() => {
    const session = new DashboardYjsSession(
      dashboardId,
      namespace,
      {
        onRemoteState: (patch) => {
          if (patch.widgets) setWidgets(patch.widgets);
          if (patch.workflowStep) setStep(patch.workflowStep);
        },
        onStatusChange: (s) => setSyncStatus(s),
        onLocalOfflineMutation: () => setPending((p) => p + 1),
        onSynced: () => setPending(0),
        onAwarenessChange: (states) => {
          const peers: Array<{
            deviceName: string;
            color: string;
            selectedWidgetId: string | null;
          }> = [];
          states.forEach((st) => {
            const dev = st.device as
              | { deviceId: string; deviceName: string; color: string; selectedWidgetId: string | null }
              | undefined;
            if (dev && dev.deviceId !== deviceId) {
              peers.push({
                deviceName: dev.deviceName,
                color: dev.color,
                selectedWidgetId: dev.selectedWidgetId,
              });
            }
          });
          setPeerSelections(peers);
        },
      },
      false
    );

    session.setAwarenessField('device', {
      deviceId,
      deviceName: title,
      color,
      selectedWidgetId: null,
    });

    sessionRef.current = session;
    return () => {
      session.destroy();
      sessionRef.current = null;
    };
  }, [dashboardId, namespace, deviceId, title, color]);

  const handleToggleOffline = () => {
    const next = !offline;
    setOffline(next);
    sessionRef.current?.setSimulatedOffline(next);
    setSyncStatus(next ? 'offline' : 'syncing');
  };

  const handleSelectWidget = (id: string | null) => {
    setSelectedId(id);
    sessionRef.current?.setAwarenessField('device', {
      deviceId,
      deviceName: title,
      color,
      selectedWidgetId: id,
    });
  };

  const handleAddKpi = () => {
    const id = `w-kpi-${Date.now().toString(36)}`;
    const count = widgets.length + 1;
    const next: WidgetItem[] = [
      {
        id,
        type: 'kpi',
        title: `KPI #${count} (${title})`,
        layout: { i: id, x: 0, y: 0, w: 3, h: 2 },
        config: { value: `$${(42 + count * 7).toLocaleString()},200`, delta: '+14.8%', subtitle: `Added on ${title}` },
      },
      ...widgets,
    ];
    setWidgets(next);
    sessionRef.current?.writeWidgets(next);
    handleSelectWidget(id);
  };

  const handleDelete = (id: string) => {
    const next = widgets.filter((w) => w.id !== id);
    setWidgets(next);
    sessionRef.current?.writeWidgets(next);
  };

  const handleStep = (nextStep: WorkflowStep) => {
    setStep(nextStep);
    sessionRef.current?.writeMeta('workflowStep', nextStep);
  };

  return (
    <section
      aria-label={`${title} simulated device`}
      className={`rounded-xl bg-surface border border-line surface-card flex flex-col overflow-hidden ${frameClassName}`}
    >
      {/* Device Chrome Header */}
      <div className="px-4 py-2.5 bg-elevated border-b border-line flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Icon className="w-4 h-4" style={{ color }} aria-hidden="true" />
          <span className="text-xs font-semibold text-ink">{title}</span>
          <span className="text-[11px] font-mono text-ink-subtle px-1.5 py-0.5 rounded bg-app border border-line">
            ns:{namespace}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span
            role="status"
            aria-live="polite"
            className={`px-2.5 py-0.5 rounded-md font-mono text-xs font-medium tabular-nums whitespace-nowrap border ${
              offline || syncStatus === 'offline'
                ? 'bg-danger/10 border-danger/40 text-danger'
                : 'bg-ok/10 border-ok/40 text-ok'
            }`}
          >
            {offline ? `OFFLINE (${pending} QUEUED)` : syncStatus.toUpperCase()}
          </span>
          <button
            type="button"
            aria-pressed={offline}
            onClick={handleToggleOffline}
            className={`min-h-[30px] px-2.5 py-1 rounded-lg text-xs font-medium flex items-center gap-1.5 border transition-colors duration-150 whitespace-nowrap ${
              offline
                ? 'bg-accent border-accent text-on-accent font-semibold'
                : 'bg-app border-line text-ink hover:border-danger/60 hover:text-danger'
            }`}
          >
            {offline ? (
              <Wifi className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <WifiOff className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span>{offline ? 'Reconnect' : 'Go Offline'}</span>
          </button>
        </div>
      </div>

      {/* Mini Mode & Action Bar */}
      <div className="px-3 py-2 border-b border-line bg-app/70 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setPaneMode('code')}
            className={`min-h-[28px] px-2.5 py-1 rounded-md text-xs font-medium flex items-center gap-1 transition-colors border ${
              paneMode === 'code'
                ? 'bg-accent border-accent text-on-accent font-semibold'
                : 'border-transparent text-ink-muted hover:bg-subtle hover:text-ink'
            }`}
          >
            <Code2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Code</span>
          </button>
          <button
            type="button"
            onClick={() => setPaneMode('dashboard')}
            className={`min-h-[28px] px-2.5 py-1 rounded-md text-xs font-medium flex items-center gap-1 transition-colors border ${
              paneMode === 'dashboard'
                ? 'bg-accent border-accent text-on-accent font-semibold'
                : 'border-transparent text-ink-muted hover:bg-subtle hover:text-ink'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Dashboard</span>
          </button>
        </div>

        {paneMode === 'dashboard' && (
          <div className="flex items-center gap-1 flex-wrap">
            {(['template', 'widgets', 'configure', 'publish'] as WorkflowStep[]).map((s) => (
              <button
                key={s}
                type="button"
                aria-current={step === s ? 'step' : undefined}
                onClick={() => handleStep(s)}
                className={`min-h-[28px] px-2 py-1 rounded-md font-mono text-[11px] font-medium capitalize transition-colors border ${
                  step === s
                    ? 'bg-elevated border-line-strong text-accent-ink'
                    : 'border-transparent text-ink-muted hover:bg-subtle hover:text-ink'
                }`}
              >
                {s}
              </button>
            ))}
            <button
              type="button"
              onClick={handleAddKpi}
              className="min-h-[28px] px-2.5 py-1 rounded-md bg-accent hover:bg-accent-hover text-xs font-semibold text-on-accent flex items-center gap-1 transition-colors whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Add KPI</span>
            </button>
          </div>
        )}
      </div>

      {/* Device Canvas */}
      {paneMode === 'code' ? (
        <div className="flex-1 min-h-[380px] flex flex-col overflow-hidden">
          <CodeEditorApp
            roomId={dashboardId}
            namespace={namespace}
            deviceName={title}
            color={color}
            simulatedOffline={offline}
            codeState={codeState}
            onChangeCodeState={(patch) => setCodeState((prev) => ({ ...prev, ...patch }))}
            onSyncStatusChange={(s) => setSyncStatus(s)}
            onOfflineEdit={() => setPending((p) => p + 1)}
            compact
          />
        </div>
      ) : (
      <div className="flex-1 p-3.5 overflow-auto grid grid-cols-1 sm:grid-cols-2 gap-3 content-start canvas-grid-bg">
        {widgets.map((w) => {
          const isMine = selectedId === w.id;
          const peer = peerSelections.find((p) => p.selectedWidgetId === w.id);
          return (
            <div
              key={w.id}
              role="button"
              tabIndex={0}
              aria-pressed={isMine}
              onClick={() => handleSelectWidget(w.id)}
              onKeyDown={(e) => {
                if (e.target !== e.currentTarget) return;
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleSelectWidget(w.id);
                }
              }}
              style={peer ? { borderColor: peer.color } : undefined}
              className={`relative p-3 rounded-[10px] bg-elevated border cursor-pointer transition-all duration-150 flex flex-col ${
                isMine
                  ? 'border-copper/80 border-l-2 border-l-copper surface-selected'
                  : 'border-line hover:border-line-strong surface-card hover:-translate-y-[1px]'
              }`}
            >
              {peer && (
                <div className="flex items-center justify-between gap-2 pb-1.5 mb-1.5 border-b border-line/50">
                  <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-ink-subtle">
                    Remote Selection
                  </span>
                  <span
                    style={{ backgroundColor: peer.color }}
                    className="px-2 py-0.5 rounded font-mono text-[10px] font-semibold text-[#171814] truncate max-w-[140px]"
                  >
                    {peer.deviceName}
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-line/70">
                <span className="text-xs font-medium text-ink truncate">{w.title}</span>
                <button
                  type="button"
                  aria-label={`Delete ${w.title}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDelete(w.id);
                  }}
                  className="min-w-[28px] min-h-[28px] flex items-center justify-center rounded-md text-ink-subtle hover:text-danger hover:bg-subtle transition-colors duration-150 shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
              <div className="min-h-[168px] flex-1 overflow-hidden">
                <WidgetRenderer widget={w} />
              </div>
            </div>
          );
        })}
      </div>
      )}
    </section>
  );
}

interface SplitProps {
  dashboardId: string;
  dashboardTitle: string;
  initialWidgets: WidgetItem[];
  onExit: () => void;
}

export function SplitScreenDemo({
  dashboardId,
  dashboardTitle,
  initialWidgets,
  onExit,
}: SplitProps) {
  return (
    <div className="min-h-screen bg-app text-ink flex flex-col transition-colors duration-150">
      <header className="min-h-[48px] py-1.5 border-b border-line bg-surface px-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onExit}
            className="min-h-[32px] px-3 py-1 rounded-lg bg-elevated hover:bg-subtle border border-line text-xs font-medium text-ink flex items-center gap-1.5 transition-colors duration-150 shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Back to Designer</span>
          </button>
          <div className="flex items-center gap-2 min-w-0">
            <Layers className="w-4 h-4 text-accent-ink shrink-0" aria-hidden="true" />
            <span className="text-sm font-semibold tracking-tight truncate">
              Split Bench — {dashboardTitle}
            </span>
          </div>
        </div>
        <span className="font-mono text-xs text-ink-muted hidden md:inline">
          ISOLATED IDB NAMESPACES • YJS CRDT + AWARENESS
        </span>
      </header>

      <main className="flex-1 p-4 grid grid-cols-1 lg:grid-cols-12 gap-4 overflow-auto">
        <DevicePane
          title="Laptop A"
          deviceId="split-laptop-a"
          namespace="split-a"
          color="#C49A5A"
          dashboardId={dashboardId}
          initialWidgets={initialWidgets}
          icon={Laptop}
          frameClassName="lg:col-span-7 min-h-[520px]"
        />
        <DevicePane
          title="Tablet B"
          deviceId="split-tablet-b"
          namespace="split-b"
          color="#CB7955"
          dashboardId={dashboardId}
          initialWidgets={initialWidgets}
          icon={Tablet}
          frameClassName="lg:col-span-5 min-h-[520px]"
        />
      </main>
    </div>
  );
}
