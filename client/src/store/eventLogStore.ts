import { create } from 'zustand';
import { apiRequest } from '../lib/api';
import { idbGet, idbSet } from '../lib/idb';
import type { WidgetItem, WorkflowStep } from '../types';
import type { DraftCalculations } from './snapshotStore';

export interface EventLogEntry {
  _id?: string;
  id: string;
  dashboardId: string;
  deviceId: string;
  deviceName: string;
  eventType: string;
  summary: string;
  lamportClock: number;
  stateSnapshot: {
    widgets: WidgetItem[];
    workflowStep: WorkflowStep;
    draftCalculations: DraftCalculations;
  };
  createdAt: string;
}

interface EventLogState {
  events: EventLogEntry[];
  loading: boolean;
  fetchEvents: (token: string, dashboardId: string, namespace?: string) => Promise<void>;
  appendEvent: (
    params: Omit<EventLogEntry, 'id' | 'createdAt'>,
    token: string | null,
    isOnline: boolean,
    namespace?: string
  ) => Promise<void>;
}

export const useEventLogStore = create<EventLogState>((set, get) => ({
  events: [],
  loading: false,

  fetchEvents: async (token, dashboardId, namespace = 'default') => {
    set({ loading: true });
    try {
      const res = await apiRequest<{ events: Array<EventLogEntry & { _id: string }> }>(
        `/api/events?dashboardId=${encodeURIComponent(dashboardId)}`,
        { token }
      );
      const normalized = res.events.map((e) => ({
        ...e,
        id: e._id ?? e.id ?? crypto.randomUUID(),
      }));
      await idbSet(`events:${dashboardId}`, normalized, namespace);
      set({ events: normalized, loading: false });
    } catch {
      const cached = await idbGet<EventLogEntry[]>(`events:${dashboardId}`, namespace);
      set({ events: cached ?? [], loading: false });
    }
  },

  appendEvent: async (params, token, isOnline, namespace = 'default') => {
    const entry: EventLogEntry = {
      ...params,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
    };

    const next = [...get().events.slice(-99), entry];
    set({ events: next });
    await idbSet(`events:${params.dashboardId}`, next, namespace);

    if (token && isOnline) {
      try {
        await apiRequest('/api/events', {
          method: 'POST',
          token,
          body: JSON.stringify(params),
        });
      } catch {
        // Already persisted locally in IndexedDB
      }
    }
  },
}));
