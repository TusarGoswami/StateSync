import { useEffect, useRef, useState } from 'react';
import { Laptop, Tablet, Wifi, WifiOff, Plus, Trash2, ArrowLeft, Sparkles } from 'lucide-react';
import { DashboardYjsSession } from '../lib/yjsClient';
import { WidgetRenderer } from './WidgetRenderer';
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
    const next: WidgetItem[] = [
      ...widgets,
      {
        id,
        type: 'kpi',
        title: `Metric (${title})`,
        layout: { i: id, x: 0, y: 0, w: 3, h: 2 },
        config: { value: '$64,200', delta: '+14.8%', subtitle: `Added on ${title}` },
      },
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
    <div
      className={`rounded-2xl bg-slate-900/90 border border-slate-700/80 shadow-2xl flex flex-col overflow-hidden ${frameClassName}`}
    >
      {/* Device Chrome Header */}
      <div className="px-4 py-2.5 bg-slate-950/90 border-b border-slate-800 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Icon className="w-4 h-4" style={{ color }} />
          <span className="text-xs font-semibold text-white">{title}</span>
          <span className="text-[10px] font-mono text-slate-500">ns:{namespace}</span>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
              offline || syncStatus === 'offline'
                ? 'bg-rose-500/15 text-rose-300'
                : 'bg-emerald-500/15 text-emerald-300'
            }`}
          >
            {offline ? `Offline (${pending} pending)` : syncStatus}
          </span>
          <button
            type="button"
            onClick={handleToggleOffline}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-medium flex items-center gap-1 border transition-colors ${
              offline
                ? 'bg-emerald-600/20 border-emerald-500/40 text-emerald-200'
                : 'bg-rose-600/15 border-rose-500/30 text-rose-200'
            }`}
          >
            {offline ? <Wifi className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
            {offline ? 'Reconnect' : 'Go Offline'}
          </button>
        </div>
      </div>

      {/* Mini Workflow & Action Bar */}
      <div className="px-3 py-2 border-b border-slate-800/70 bg-slate-900/50 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          {(['template', 'widgets', 'configure', 'publish'] as WorkflowStep[]).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => handleStep(s)}
              className={`px-2 py-1 rounded-lg text-[10px] font-medium capitalize transition-colors ${
                step === s
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={handleAddKpi}
          className="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-[11px] font-semibold text-white flex items-center gap-1"
        >
          <Plus className="w-3 h-3" /> Add KPI
        </button>
      </div>

      {/* Device Canvas */}
      <div className="flex-1 p-3 overflow-auto grid grid-cols-1 sm:grid-cols-2 gap-3 content-start">
        {widgets.map((w) => {
          const isMine = selectedId === w.id;
          const peer = peerSelections.find((p) => p.selectedWidgetId === w.id);
          return (
            <div
              key={w.id}
              onClick={() => handleSelectWidget(w.id)}
              style={peer ? { borderColor: peer.color } : undefined}
              className={`relative p-3 rounded-xl bg-slate-950/75 border cursor-pointer transition-all ${
                isMine
                  ? 'border-indigo-500 ring-2 ring-indigo-500/20'
                  : 'border-slate-800 hover:border-slate-700'
              }`}
            >
              {peer && (
                <span
                  style={{ backgroundColor: peer.color }}
                  className="absolute -top-2 right-2 px-1.5 py-0.5 rounded text-[9px] font-bold text-slate-950"
                >
                  {peer.deviceName}
                </span>
              )}
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-xs font-semibold text-slate-200 truncate">{w.title}</span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDelete(w.id);
                  }}
                  className="p-1 rounded text-slate-500 hover:text-rose-400"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
              <div className="h-32">
                <WidgetRenderer widget={w} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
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
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      <header className="h-14 border-b border-slate-800 bg-slate-900/80 px-4 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onExit}
            className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 flex items-center gap-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Designer
          </button>
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-cyan-400" />
            <span className="text-sm font-semibold">
              Split Screen Demo — "{dashboardTitle}"
            </span>
          </div>
        </div>
        <span className="text-xs text-slate-400 hidden md:inline">
          Two isolated IndexedDB namespaces + Yjs CRDT sync + live Presence
        </span>
      </header>

      <div className="flex-1 p-4 grid grid-cols-1 lg:grid-cols-12 gap-4 overflow-auto">
        <DevicePane
          title="Laptop A"
          deviceId="split-laptop-a"
          namespace="split-a"
          color="#818cf8"
          dashboardId={dashboardId}
          initialWidgets={initialWidgets}
          icon={Laptop}
          frameClassName="lg:col-span-7 min-h-[540px]"
        />
        <DevicePane
          title="Tablet B"
          deviceId="split-tablet-b"
          namespace="split-b"
          color="#22d3ee"
          dashboardId={dashboardId}
          initialWidgets={initialWidgets}
          icon={Tablet}
          frameClassName="lg:col-span-5 min-h-[540px]"
        />
      </div>
    </div>
  );
}
