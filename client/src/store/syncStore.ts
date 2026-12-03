import { create } from 'zustand';
import { networkGate } from '../lib/networkGate';

export type SyncStatus = 'online' | 'offline' | 'syncing' | 'synced';

export interface ToastItem {
  id: string;
  message: string;
  tone: 'info' | 'success' | 'warning' | 'error';
}

export interface PeerPresence {
  deviceId: string;
  deviceName: string;
  color: string;
  selectedWidgetId: string | null;
}

interface SyncState {
  status: SyncStatus;
  pendingCount: number;
  lastSyncedAt: string | null;
  simulatedOffline: boolean;
  slowNetwork: boolean;
  theme: 'dark' | 'light';
  peerDevices: PeerPresence[];
  toasts: ToastItem[];
  setStatus: (status: SyncStatus) => void;
  incrementPending: () => void;
  resetPending: () => void;
  setSimulatedOffline: (offline: boolean) => void;
  setSlowNetwork: (slow: boolean) => void;
  toggleTheme: () => void;
  setPeerDevices: (peers: PeerPresence[]) => void;
  pushToast: (message: string, tone?: ToastItem['tone']) => void;
  dismissToast: (id: string) => void;
}

function getInitialTheme(): 'dark' | 'light' {
  if (typeof window === 'undefined') return 'dark';
  try {
    const saved = window.localStorage.getItem('statesync_theme');
    if (saved === 'light' || saved === 'dark') {
      document.documentElement.classList.toggle('dark', saved === 'dark');
      return saved;
    }
  } catch {
    // Ignore storage access errors
  }
  return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
}

export const useSyncStore = create<SyncState>((set) => ({
  status: typeof navigator !== 'undefined' && navigator.onLine ? 'online' : 'offline',
  pendingCount: 0,
  lastSyncedAt: null,
  simulatedOffline: false,
  slowNetwork: false,
  theme: getInitialTheme(),
  peerDevices: [],
  toasts: [],

  setStatus: (status) =>
    set((state) => ({
      status,
      lastSyncedAt: status === 'synced' ? new Date().toISOString() : state.lastSyncedAt,
    })),

  incrementPending: () => set((state) => ({ pendingCount: state.pendingCount + 1 })),

  resetPending: () => set({ pendingCount: 0, lastSyncedAt: new Date().toISOString() }),

  setSimulatedOffline: (offline) => {
    networkGate.setSimulatedOffline(offline);
    set({ simulatedOffline: offline });
  },

  setSlowNetwork: (slow) => {
    networkGate.setLatency(slow ? 1500 : 0);
    set({ slowNetwork: slow });
  },

  toggleTheme: () =>
    set((state) => {
      const next = state.theme === 'dark' ? 'light' : 'dark';
      if (typeof document !== 'undefined') {
        document.documentElement.classList.toggle('dark', next === 'dark');
      }
      try {
        window.localStorage.setItem('statesync_theme', next);
      } catch {
        // Ignore storage access errors
      }
      return { theme: next };
    }),

  setPeerDevices: (peers) => set({ peerDevices: peers }),

  pushToast: (message, tone = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    set((state) => ({
      toasts: [...state.toasts.slice(-3), { id, message, tone }],
    }));
    setTimeout(() => {
      set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) }));
    }, 3500);
  },

  dismissToast: (id) =>
    set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })),
}));
