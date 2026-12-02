import { create } from 'zustand';
import { apiRequest } from '../lib/api';
import { idbGet, idbSet } from '../lib/idb';

export interface QueuedAction {
  idempotencyKey: string;
  dashboardId: string;
  actionType: 'publish' | 'save';
  payload: Record<string, unknown>;
  createdAt: string;
  status: 'queued' | 'executing' | 'completed' | 'failed';
  error?: string;
}

interface PendingActionsState {
  queue: QueuedAction[];
  hydrateQueue: (namespace?: string) => Promise<void>;
  enqueueAndExecute: (
    action: Omit<QueuedAction, 'idempotencyKey' | 'createdAt' | 'status'>,
    token: string,
    isOnline: boolean,
    namespace?: string
  ) => Promise<{ executed: boolean; idempotentReplay?: boolean; error?: string }>;
  flushQueue: (token: string, namespace?: string) => Promise<number>;
}

export const usePendingActionsStore = create<PendingActionsState>((set, get) => ({
  queue: [],

  hydrateQueue: async (namespace = 'default') => {
    const stored = await idbGet<QueuedAction[]>('pendingActions', namespace);
    if (stored) {
      set({ queue: stored });
    }
  },

  enqueueAndExecute: async (input, token, isOnline, namespace = 'default') => {
    const item: QueuedAction = {
      ...input,
      idempotencyKey: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
      status: isOnline ? 'executing' : 'queued',
    };

    const nextQueue = [...get().queue.slice(-9), item];
    set({ queue: nextQueue });
    await idbSet('pendingActions', nextQueue, namespace);

    if (!isOnline) {
      return { executed: false };
    }

    try {
      const res = await apiRequest<{ idempotentReplay?: boolean }>('/api/actions/execute', {
        method: 'POST',
        token,
        body: JSON.stringify({
          idempotencyKey: item.idempotencyKey,
          dashboardId: item.dashboardId,
          actionType: item.actionType,
          payload: item.payload,
        }),
      });
      const updated = get().queue.map((q) =>
        q.idempotencyKey === item.idempotencyKey ? { ...q, status: 'completed' as const } : q
      );
      set({ queue: updated });
      await idbSet('pendingActions', updated, namespace);
      return { executed: true, idempotentReplay: res.idempotentReplay };
    } catch (err) {
      const msg = (err as Error).message;
      const updated = get().queue.map((q) =>
        q.idempotencyKey === item.idempotencyKey
          ? { ...q, status: 'failed' as const, error: msg }
          : q
      );
      set({ queue: updated });
      await idbSet('pendingActions', updated, namespace);
      return { executed: false, error: msg };
    }
  },

  flushQueue: async (token, namespace = 'default') => {
    const pending = get().queue.filter((q) => q.status === 'queued');
    let flushedCount = 0;

    for (const item of pending) {
      try {
        await apiRequest('/api/actions/execute', {
          method: 'POST',
          token,
          body: JSON.stringify({
            idempotencyKey: item.idempotencyKey,
            dashboardId: item.dashboardId,
            actionType: item.actionType,
            payload: item.payload,
          }),
        });
        flushedCount += 1;
        const updated = get().queue.map((q) =>
          q.idempotencyKey === item.idempotencyKey ? { ...q, status: 'completed' as const } : q
        );
        set({ queue: updated });
        await idbSet('pendingActions', updated, namespace);
      } catch (err) {
        const updated = get().queue.map((q) =>
          q.idempotencyKey === item.idempotencyKey
            ? { ...q, status: 'failed' as const, error: (err as Error).message }
            : q
        );
        set({ queue: updated });
        await idbSet('pendingActions', updated, namespace);
      }
    }

    return flushedCount;
  },
}));
