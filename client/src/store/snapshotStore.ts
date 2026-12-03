import { create } from 'zustand';
import { apiRequest, ApiError } from '../lib/api';
import { idbGet, idbSet } from '../lib/idb';
import { INITIAL_SNAKE_STATE, type SnakeGameState } from '../components/SnakeApp';
import type { CodeSnapshotState } from '../components/CodeEditorApp';
import type { UserRole, WorkflowStep } from '../types';

export type WorkspaceApp = 'snake' | 'code' | 'dashboard';

export interface OpenPanels {
  palette: boolean;
  inspector: boolean;
  xray: boolean;
}

export interface DraftCalculations {
  targetMarginPct: number;
  taxRatePct: number;
  notes: string;
}

export interface SessionSnapshotData {
  activeApp: WorkspaceApp;
  snakeState: SnakeGameState;
  codeState: CodeSnapshotState;
  route: string;
  scrollOffset: { x: number; y: number };
  openPanels: OpenPanels;
  zoom: number;
  selectedWidgetIds: string[];
  workflowStep: WorkflowStep;
  workflowSnapshot: Record<string, unknown>;
  draftCalculations: DraftCalculations;
  role: UserRole;
  unsavedCount: number;
}

export interface RemoteSnapshotRecord {
  _id?: string;
  dashboardId: string;
  deviceId: string;
  deviceName: string;
  version: number;
  lamportClock: number;
  snapshot: SessionSnapshotData;
  updatedAt: string;
}

interface SnapshotState {
  snapshot: SessionSnapshotData;
  version: number;
  lamportClock: number;
  lastSavedLocalAt: string | null;
  lastSyncedServerAt: string | null;
  remoteResumeCandidate: RemoteSnapshotRecord | null;
  conflictCandidate: RemoteSnapshotRecord | null;
  hydrateLocalSnapshot: (namespace?: string) => Promise<SessionSnapshotData | null>;
  patchSnapshot: (
    patch: Partial<SessionSnapshotData>,
    options?: { bumpUnsaved?: boolean }
  ) => void;
  persistToIdb: (namespace?: string) => Promise<void>;
  syncToServer: (
    token: string,
    dashboardId: string,
    deviceId: string,
    deviceName: string,
    force?: boolean
  ) => Promise<void>;
  checkRemoteResume: (
    token: string,
    dashboardId: string,
    currentDeviceId: string
  ) => Promise<void>;
  dismissResumeCandidate: () => void;
  clearConflict: () => void;
  applyRemoteSnapshot: (record: RemoteSnapshotRecord, namespace?: string) => Promise<void>;
}

const DEFAULT_SNAPSHOT: SessionSnapshotData = {
  activeApp: 'snake',
  snakeState: { ...INITIAL_SNAKE_STATE },
  codeState: {
    activeFile: 'app.ts',
    cursorOffset: 0,
    cursorLine: 1,
    cursorCol: 1,
    scrollTop: 0,
    previewText: '',
  },
  route: '/workspace',
  scrollOffset: { x: 0, y: 0 },
  openPanels: { palette: true, inspector: true, xray: false },
  zoom: 1,
  selectedWidgetIds: [],
  workflowStep: 'widgets',
  workflowSnapshot: {},
  draftCalculations: {
    targetMarginPct: 28,
    taxRatePct: 8.5,
    notes: 'Q4 board review draft — verify APAC numbers before publish.',
  },
  role: 'owner',
  unsavedCount: 0,
};

export const useSnapshotStore = create<SnapshotState>((set, get) => ({
  snapshot: DEFAULT_SNAPSHOT,
  version: 1,
  lamportClock: 1,
  lastSavedLocalAt: null,
  lastSyncedServerAt: null,
  remoteResumeCandidate: null,
  conflictCandidate: null,

  hydrateLocalSnapshot: async (namespace = 'default') => {
    const stored = await idbGet<{
      snapshot: SessionSnapshotData;
      version: number;
      lamportClock: number;
    }>('sessionSnapshot', namespace);
    if (stored?.snapshot) {
      const hydratedSnapshot: SessionSnapshotData = {
        ...DEFAULT_SNAPSHOT,
        ...stored.snapshot,
        // Condition 2: Snake always opens PAUSED on resume/crash recovery
        snakeState: {
          ...(stored.snapshot.snakeState ?? INITIAL_SNAKE_STATE),
          paused: true,
        },
      };
      set({
        snapshot: hydratedSnapshot,
        version: stored.version ?? 1,
        lamportClock: stored.lamportClock ?? 1,
      });
      return hydratedSnapshot;
    }
    return null;
  },

  patchSnapshot: (patch, options) => {
    set((state) => ({
      snapshot: {
        ...state.snapshot,
        ...patch,
        unsavedCount: options?.bumpUnsaved
          ? state.snapshot.unsavedCount + 1
          : patch.unsavedCount ?? state.snapshot.unsavedCount,
      },
      version: state.version + 1,
      lamportClock: state.lamportClock + 1,
    }));
  },

  persistToIdb: async (namespace = 'default') => {
    const { snapshot, version, lamportClock } = get();
    await idbSet('sessionSnapshot', { snapshot, version, lamportClock }, namespace);
    set({ lastSavedLocalAt: new Date().toISOString() });
  },

  syncToServer: async (token, dashboardId, deviceId, deviceName, force = false) => {
    const { snapshot, version, lamportClock } = get();
    try {
      await apiRequest('/api/snapshots', {
        method: 'POST',
        token,
        body: JSON.stringify({
          dashboardId,
          deviceId,
          deviceName,
          version,
          lamportClock,
          snapshot,
          force,
        }),
      });
      set({
        lastSyncedServerAt: new Date().toISOString(),
        snapshot: { ...get().snapshot, unsavedCount: 0 },
      });
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        // Re-fetch latest from server to surface conflict details
        try {
          const res = await apiRequest<{ latest: RemoteSnapshotRecord | null }>(
            `/api/snapshots/latest?dashboardId=${encodeURIComponent(dashboardId)}`,
            { token }
          );
          if (res.latest) {
            set({ conflictCandidate: res.latest });
          }
        } catch {
          // ignore
        }
      }
    }
  },

  checkRemoteResume: async (token, dashboardId, currentDeviceId) => {
    try {
      const res = await apiRequest<{
        latest: RemoteSnapshotRecord | null;
        allDevices: RemoteSnapshotRecord[];
      }>(`/api/snapshots/latest?dashboardId=${encodeURIComponent(dashboardId)}`, { token });

      const otherDevice = res.allDevices.find((s) => s.deviceId !== currentDeviceId) ?? null;
      if (otherDevice) {
        set({ remoteResumeCandidate: otherDevice });
      }
    } catch {
      // Offline or unavailable
    }
  },

  dismissResumeCandidate: () => set({ remoteResumeCandidate: null }),

  clearConflict: () => set({ conflictCandidate: null }),

  applyRemoteSnapshot: async (record, namespace = 'default') => {
    // Lamport clock update rule: L = max(L_local, L_remote) + 1
    const nextLamport = Math.max(get().lamportClock, record.lamportClock) + 1;
    const nextVersion = Math.max(get().version, record.version) + 1;
    const merged: SessionSnapshotData = {
      ...DEFAULT_SNAPSHOT,
      ...record.snapshot,
      // Condition 2: Snake always opens PAUSED on cross-device resume
      snakeState: {
        ...(record.snapshot.snakeState ?? INITIAL_SNAKE_STATE),
        paused: true,
      },
    };
    await idbSet(
      'sessionSnapshot',
      { snapshot: merged, version: nextVersion, lamportClock: nextLamport },
      namespace
    );
    set({
      snapshot: merged,
      version: nextVersion,
      lamportClock: nextLamport,
      remoteResumeCandidate: null,
      conflictCandidate: null,
    });
  },
}));
