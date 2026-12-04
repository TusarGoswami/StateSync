import { create } from 'zustand';
import { apiRequest } from '../lib/api';
import { idbGet, idbSet } from '../lib/idb';
import type { DashboardYjsSession } from '../lib/yjsClient';
import type { DashboardDoc, WidgetItem, WidgetLayout, WidgetType, WorkflowStep } from '../types';

interface DashboardState {
  dashboards: DashboardDoc[];
  activeDashboard: DashboardDoc | null;
  selectedWidgetId: string | null;
  loading: boolean;
  saving: boolean;
  error: string | null;
  yjsSession: DashboardYjsSession | null;
  setYjsSession: (session: DashboardYjsSession | null) => void;
  applyRemoteYjsPatch: (patch: {
    widgets?: WidgetItem[];
    title?: string;
    workflowStep?: WorkflowStep;
  }) => void;
  fetchDashboards: (token: string) => Promise<void>;
  selectDashboard: (id: string) => void;
  selectWidget: (id: string | null) => void;
  addWidget: (type: WidgetType) => void;
  duplicateWidget: (id: string) => void;
  renameDashboard: (title: string) => void;
  updateLayouts: (layouts: WidgetLayout[]) => void;
  updateWidget: (id: string, patch: Partial<WidgetItem>) => void;
  deleteWidget: (id: string) => void;
  saveActiveDashboard: (token: string) => Promise<void>;
}

const DEFAULT_TITLES: Record<WidgetType, string> = {
  kpi: 'KPI Metric',
  line: 'Line Chart',
  bar: 'Bar Chart',
  table: 'Data Table',
};

const DEFAULT_CONFIGS: Record<WidgetType, Record<string, unknown>> = {
  kpi: { value: '$28,400', delta: '+9.4%', subtitle: 'vs prior period' },
  line: { color: '#C49A5A', showGrid: true },
  bar: { color: '#CB7955', showGrid: true },
  table: { limit: 4 },
};

const DEFAULT_SIZES: Record<WidgetType, { w: number; h: number }> = {
  kpi: { w: 3, h: 2 },
  line: { w: 6, h: 4 },
  bar: { w: 6, h: 4 },
  table: { w: 6, h: 3 },
};

function dedupeWidgets(widgets: WidgetItem[]): WidgetItem[] {
  const seen = new Set<string>();
  return widgets.filter((w) => {
    if (!w?.id || seen.has(w.id)) return false;
    seen.add(w.id);
    return true;
  });
}

export const useDashboardStore = create<DashboardState>((set, get) => ({
  dashboards: [],
  activeDashboard: null,
  selectedWidgetId: null,
  loading: false,
  saving: false,
  error: null,
  yjsSession: null,

  setYjsSession: (session) => set({ yjsSession: session }),

  applyRemoteYjsPatch: (patch) => {
    const active = get().activeDashboard;
    if (!active) return;
    const updated: DashboardDoc = {
      ...active,
      ...(patch.widgets ? { widgets: dedupeWidgets(patch.widgets) } : {}),
      ...(patch.title ? { title: patch.title } : {}),
      ...(patch.workflowStep ? { workflowStep: patch.workflowStep } : {}),
      updatedAt: new Date().toISOString(),
    };
    const nextDashboards = get().dashboards.map((d) => (d.id === updated.id ? updated : d));
    void idbSet('dashboards', nextDashboards);
    set({ activeDashboard: updated, dashboards: nextDashboards });
  },

  fetchDashboards: async (token) => {
    set({ loading: true, error: null });
    try {
      const res = await apiRequest<{ dashboards: DashboardDoc[] }>('/api/dashboards', { token });
      const cleaned = res.dashboards.map((d) => ({ ...d, widgets: dedupeWidgets(d.widgets) }));
      await idbSet('dashboards', cleaned);
      set({
        dashboards: cleaned,
        activeDashboard: cleaned[0] ?? null,
        loading: false,
      });
    } catch (err) {
      const cached = await idbGet<DashboardDoc[]>('dashboards');
      if (cached && cached.length > 0) {
        const cleaned = cached.map((d) => ({ ...d, widgets: dedupeWidgets(d.widgets) }));
        set({
          dashboards: cleaned,
          activeDashboard: cleaned[0] ?? null,
          loading: false,
        });
      } else {
        set({ loading: false, error: (err as Error).message });
      }
    }
  },

  selectDashboard: (id) => {
    const found = get().dashboards.find((d) => d.id === id) ?? null;
    set({ activeDashboard: found, selectedWidgetId: null });
  },

  selectWidget: (id) => set({ selectedWidgetId: id }),

  addWidget: (type) => {
    const active = get().activeDashboard;
    if (!active) return;

    const id = `w-${type}-${Date.now().toString(36)}`;
    const size = DEFAULT_SIZES[type];
    const maxY = active.widgets.reduce((acc, w) => Math.max(acc, w.layout.y + w.layout.h), 0);

    const newWidget: WidgetItem = {
      id,
      type,
      title: DEFAULT_TITLES[type],
      layout: { i: id, x: 0, y: maxY, w: size.w, h: size.h },
      config: { ...DEFAULT_CONFIGS[type] },
    };

    const updated: DashboardDoc = {
      ...active,
      widgets: [...active.widgets, newWidget],
      updatedAt: new Date().toISOString(),
    };

    const nextDashboards = get().dashboards.map((d) => (d.id === updated.id ? updated : d));
    void idbSet('dashboards', nextDashboards);
    get().yjsSession?.writeWidgets(updated.widgets);

    set({
      activeDashboard: updated,
      selectedWidgetId: id,
      dashboards: nextDashboards,
    });
  },

  duplicateWidget: (id) => {
    const active = get().activeDashboard;
    if (!active) return;
    const source = active.widgets.find((w) => w.id === id);
    if (!source) return;

    const copyId = `w-${source.type}-${Date.now().toString(36)}`;
    const maxY = active.widgets.reduce((acc, w) => Math.max(acc, w.layout.y + w.layout.h), 0);
    const duplicated: WidgetItem = {
      ...source,
      id: copyId,
      title: `${source.title} (Copy)`,
      layout: {
        ...source.layout,
        i: copyId,
        x: 0,
        y: maxY,
      },
      config: { ...source.config },
    };

    const updated: DashboardDoc = {
      ...active,
      widgets: [...active.widgets, duplicated],
      updatedAt: new Date().toISOString(),
    };

    const nextDashboards = get().dashboards.map((d) => (d.id === updated.id ? updated : d));
    void idbSet('dashboards', nextDashboards);
    get().yjsSession?.writeWidgets(updated.widgets);

    set({
      activeDashboard: updated,
      selectedWidgetId: copyId,
      dashboards: nextDashboards,
    });
  },

  renameDashboard: (title) => {
    const active = get().activeDashboard;
    if (!active) return;
    const updated: DashboardDoc = {
      ...active,
      title,
      updatedAt: new Date().toISOString(),
    };
    const nextDashboards = get().dashboards.map((d) => (d.id === updated.id ? updated : d));
    void idbSet('dashboards', nextDashboards);
    get().yjsSession?.writeMeta('title', title);
    set({
      activeDashboard: updated,
      dashboards: nextDashboards,
    });
  },

  updateLayouts: (layouts) => {
    const active = get().activeDashboard;
    if (!active) return;

    const layoutMap = new Map(layouts.map((l) => [l.i, l]));
    const updatedWidgets = active.widgets.map((w) => {
      const nextLayout = layoutMap.get(w.id);
      if (!nextLayout) return w;
      return {
        ...w,
        layout: {
          i: w.id,
          x: nextLayout.x,
          y: nextLayout.y,
          w: nextLayout.w,
          h: nextLayout.h,
        },
      };
    });

    const updated: DashboardDoc = {
      ...active,
      widgets: updatedWidgets,
      updatedAt: new Date().toISOString(),
    };

    const nextDashboards = get().dashboards.map((d) => (d.id === updated.id ? updated : d));
    void idbSet('dashboards', nextDashboards);
    get().yjsSession?.writeWidgets(updated.widgets);

    set({
      activeDashboard: updated,
      dashboards: nextDashboards,
    });
  },

  updateWidget: (id, patch) => {
    const active = get().activeDashboard;
    if (!active) return;

    const updated: DashboardDoc = {
      ...active,
      widgets: active.widgets.map((w) => (w.id === id ? { ...w, ...patch } : w)),
      updatedAt: new Date().toISOString(),
    };

    const nextDashboards = get().dashboards.map((d) => (d.id === updated.id ? updated : d));
    void idbSet('dashboards', nextDashboards);
    get().yjsSession?.writeWidgets(updated.widgets);

    set({
      activeDashboard: updated,
      dashboards: nextDashboards,
    });
  },

  deleteWidget: (id) => {
    const active = get().activeDashboard;
    if (!active) return;

    const updated: DashboardDoc = {
      ...active,
      widgets: active.widgets.filter((w) => w.id !== id),
      updatedAt: new Date().toISOString(),
    };

    const nextDashboards = get().dashboards.map((d) => (d.id === updated.id ? updated : d));
    void idbSet('dashboards', nextDashboards);
    get().yjsSession?.writeWidgets(updated.widgets);

    set({
      activeDashboard: updated,
      selectedWidgetId: get().selectedWidgetId === id ? null : get().selectedWidgetId,
      dashboards: nextDashboards,
    });
  },

  saveActiveDashboard: async (token) => {
    const active = get().activeDashboard;
    if (!active) return;
    set({ saving: true, error: null });
    try {
      const res = await apiRequest<{ dashboard: DashboardDoc }>(`/api/dashboards/${active.id}`, {
        method: 'PUT',
        token,
        body: JSON.stringify({
          title: active.title,
          widgets: active.widgets,
          workflowStep: active.workflowStep,
        }),
      });
      await idbSet('dashboards', get().dashboards);
      set({
        activeDashboard: res.dashboard,
        dashboards: get().dashboards.map((d) => (d.id === res.dashboard.id ? res.dashboard : d)),
        saving: false,
      });
    } catch (err) {
      set({ saving: false, error: (err as Error).message });
    }
  },
}));
