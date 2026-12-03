import * as Y from 'yjs';
import { WebsocketProvider } from 'y-websocket';
import { IndexeddbPersistence } from 'y-indexeddb';
import { networkGate } from './networkGate';
import type { WidgetItem, WorkflowStep } from '../types';

export interface YjsSyncHandlers {
  onRemoteState: (patch: {
    widgets?: WidgetItem[];
    title?: string;
    workflowStep?: WorkflowStep;
  }) => void;
  onStatusChange: (status: 'online' | 'offline' | 'syncing' | 'synced') => void;
  onLocalOfflineMutation: () => void;
  onSynced: (hadPending: boolean) => void;
  onAwarenessChange?: (states: Map<number, Record<string, unknown>>) => void;
}

export class DashboardYjsSession {
  readonly doc: Y.Doc;
  readonly idb: IndexeddbPersistence;
  readonly provider: WebsocketProvider;
  private isApplyingRemote = false;
  private wsConnected = false;
  private hadPending = false;
  private destroyed = false;

  constructor(
    dashboardId: string,
    namespace: string,
    handlers: YjsSyncHandlers,
    initialSimulatedOffline = false
  ) {
    const roomName = `dashboard-${dashboardId}`;
    this.doc = new Y.Doc();
    this.idb = new IndexeddbPersistence(`${namespace}:${roomName}`, this.doc);

    const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsBase =
      import.meta.env.VITE_WS_URL || `${wsProtocol}//${window.location.host}`;

    this.provider = new WebsocketProvider(`${wsBase}/ws`, roomName, this.doc, {
      connect: !(initialSimulatedOffline || networkGate.isOffline()),
    });

    const yWidgets = this.doc.getArray<WidgetItem>('widgets');
    const yMeta = this.doc.getMap<unknown>('meta');

    const emitState = () => {
      if (this.destroyed) return;
      this.isApplyingRemote = true;
      try {
        const rawWidgets = yWidgets.toArray();
        const seen = new Set<string>();
        const widgets = rawWidgets.filter((w) => {
          if (!w?.id || seen.has(w.id)) return false;
          seen.add(w.id);
          return true;
        });
        const title = yMeta.get('title');
        const workflowStep = yMeta.get('workflowStep');
        handlers.onRemoteState({
          ...(widgets.length > 0 ? { widgets } : {}),
          ...(typeof title === 'string' ? { title } : {}),
          ...(typeof workflowStep === 'string'
            ? { workflowStep: workflowStep as WorkflowStep }
            : {}),
        });
      } finally {
        this.isApplyingRemote = false;
      }
    };

    this.idb.on('synced', () => {
      emitState();
    });

    yWidgets.observe(() => {
      emitState();
    });

    yMeta.observe(() => {
      emitState();
    });

    this.doc.on('update', (_update: Uint8Array, origin: unknown) => {
      if (origin === 'local-ui' && !this.wsConnected) {
        this.hadPending = true;
        handlers.onLocalOfflineMutation();
      }
    });

    this.provider.on('status', ({ status }: { status: string }) => {
      if (status === 'connected') {
        this.wsConnected = true;
        handlers.onStatusChange('syncing');
      } else {
        this.wsConnected = false;
        handlers.onStatusChange('offline');
      }
    });

    this.provider.on('sync', (isSynced: boolean) => {
      if (isSynced && this.wsConnected) {
        handlers.onStatusChange('synced');
        handlers.onSynced(this.hadPending);
        this.hadPending = false;
      }
    });

    if (handlers.onAwarenessChange) {
      const cb = handlers.onAwarenessChange;
      this.provider.awareness.on('change', () => {
        cb(this.provider.awareness.getStates() as Map<number, Record<string, unknown>>);
      });
    }
  }

  setSimulatedOffline(offline: boolean): void {
    if (offline) {
      this.wsConnected = false;
      this.provider.disconnect();
    } else {
      this.provider.connect();
    }
  }

  setAwarenessField(field: string, value: unknown): void {
    this.provider.awareness.setLocalStateField(field, value);
  }

  writeWidgets(widgets: WidgetItem[]): void {
    if (this.isApplyingRemote) return;
    const yWidgets = this.doc.getArray<WidgetItem>('widgets');
    this.doc.transact(() => {
      yWidgets.delete(0, yWidgets.length);
      if (widgets.length > 0) {
        yWidgets.push(widgets);
      }
    }, 'local-ui');
  }

  writeMeta(key: string, value: unknown): void {
    if (this.isApplyingRemote) return;
    const yMeta = this.doc.getMap<unknown>('meta');
    this.doc.transact(() => {
      yMeta.set(key, value);
    }, 'local-ui');
  }

  destroy(): void {
    this.destroyed = true;
    this.provider.destroy();
    void this.idb.destroy();
    this.doc.destroy();
  }
}
