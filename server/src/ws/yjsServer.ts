import type http from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import * as Y from 'yjs';
import * as syncProtocol from 'y-protocols/sync';
import * as awarenessProtocol from 'y-protocols/awareness';
import * as encoding from 'lib0/encoding';
import * as decoding from 'lib0/decoding';
import { YjsDoc } from '../models/YjsDoc.js';
import { Dashboard } from '../models/Dashboard.js';

const MESSAGE_SYNC = 0;
const MESSAGE_AWARENESS = 1;

interface RoomEntry {
  doc: Y.Doc;
  awareness: awarenessProtocol.Awareness;
  conns: Map<WebSocket, Set<number>>;
  saveTimer: NodeJS.Timeout | null;
}

const rooms = new Map<string, RoomEntry>();

async function loadRoom(docName: string): Promise<RoomEntry> {
  const existing = rooms.get(docName);
  if (existing) return existing;

  const doc = new Y.Doc();
  const awareness = new awarenessProtocol.Awareness(doc);
  const conns = new Map<WebSocket, Set<number>>();

  // Restore persisted Yjs binary state from MongoDB if available
  const saved = await YjsDoc.findOne({ docName });
  if (saved?.state) {
    Y.applyUpdate(doc, new Uint8Array(saved.state), 'mongo-init');
  } else if (docName.startsWith('dashboard-')) {
    // Bootstrap Yjs doc from the Dashboard document in Mongo
    const dashId = docName.slice('dashboard-'.length);
    const dash = await Dashboard.findById(dashId).lean().catch(() => null);
    if (dash) {
      doc.transact(() => {
        const meta = doc.getMap<unknown>('meta');
        meta.set('title', dash.title);
        meta.set('description', dash.description);
        meta.set('templateId', dash.templateId);
        meta.set('workflowStep', dash.workflowStep);

        const widgetsArr = doc.getArray<Record<string, unknown>>('widgets');
        for (const w of dash.widgets) {
          widgetsArr.push([
            {
              id: w.id,
              type: w.type,
              title: w.title,
              layout: {
                i: w.layout.i,
                x: w.layout.x,
                y: w.layout.y,
                w: w.layout.w,
                h: w.layout.h,
              },
              config: JSON.parse(JSON.stringify(w.config ?? {})) as Record<string, unknown>,
            },
          ]);
        }
      }, 'mongo-seed');
    }
  }

  const entry: RoomEntry = { doc, awareness, conns, saveTimer: null };

  const schedulePersist = () => {
    if (entry.saveTimer) clearTimeout(entry.saveTimer);
    entry.saveTimer = setTimeout(async () => {
      try {
        const state = Buffer.from(Y.encodeStateAsUpdate(doc));
        await YjsDoc.findOneAndUpdate(
          { docName },
          { docName, state },
          { upsert: true, new: true }
        );

        // Mirror widgets & meta back to Dashboard collection for REST queries
        if (docName.startsWith('dashboard-')) {
          const dashId = docName.slice('dashboard-'.length);
          const meta = doc.getMap<unknown>('meta');
          const widgetsArr = doc.getArray<Record<string, unknown>>('widgets');
          const title = meta.get('title');
          const workflowStep = meta.get('workflowStep');
          await Dashboard.findByIdAndUpdate(dashId, {
            ...(typeof title === 'string' ? { title } : {}),
            ...(typeof workflowStep === 'string' ? { workflowStep } : {}),
            widgets: widgetsArr.toArray(),
          }).catch(() => {});
        }
      } catch (err) {
        console.error('[yjs] Failed to persist doc', docName, err);
      }
    }, 600);
  };

  doc.on('update', (update: Uint8Array, origin: unknown) => {
    if (origin !== 'mongo-init') {
      schedulePersist();
    }
    const encoder = encoding.createEncoder();
    encoding.writeVarUint(encoder, MESSAGE_SYNC);
    syncProtocol.writeUpdate(encoder, update);
    const message = encoding.toUint8Array(encoder);

    for (const [conn] of entry.conns) {
      if (conn !== origin && conn.readyState === WebSocket.OPEN) {
        conn.send(message);
      }
    }
  });

  awareness.on(
    'update',
    (
      { added, updated, removed }: { added: number[]; updated: number[]; removed: number[] },
      origin: unknown
    ) => {
      const changedClients = added.concat(updated, removed);
      if (origin && entry.conns.has(origin as WebSocket)) {
        const controlled = entry.conns.get(origin as WebSocket)!;
        for (const id of added) controlled.add(id);
        for (const id of removed) controlled.delete(id);
      }
      const encoder = encoding.createEncoder();
      encoding.writeVarUint(encoder, MESSAGE_AWARENESS);
      encoding.writeVarUint8Array(
        encoder,
        awarenessProtocol.encodeAwarenessUpdate(awareness, changedClients)
      );
      const message = encoding.toUint8Array(encoder);
      for (const [conn] of entry.conns) {
        if (conn.readyState === WebSocket.OPEN) {
          conn.send(message);
        }
      }
    }
  );

  rooms.set(docName, entry);
  return entry;
}

export function setupYjsWebSocket(server: http.Server): WebSocketServer {
  const wss = new WebSocketServer({ noServer: true });

  server.on('upgrade', (req, socket, head) => {
    const url = req.url ?? '/';
    if (!url.startsWith('/ws')) {
      socket.destroy();
      return;
    }
    wss.handleUpgrade(req, socket, head, (ws) => {
      wss.emit('connection', ws, req);
    });
  });

  wss.on('connection', async (conn, req) => {
    const rawPath = (req.url ?? '/ws/default').split('?')[0] ?? '/ws/default';
    const docName = decodeURIComponent(rawPath.replace(/^\/ws\/?/, '') || 'default');

    const room = await loadRoom(docName);
    room.conns.set(conn, new Set());

    // Send Sync Step 1
    const encoder = encoding.createEncoder();
    encoding.writeVarUint(encoder, MESSAGE_SYNC);
    syncProtocol.writeSyncStep1(encoder, room.doc);
    conn.send(encoding.toUint8Array(encoder));

    // Send current awareness states
    const awarenessStates = room.awareness.getStates();
    if (awarenessStates.size > 0) {
      const awEncoder = encoding.createEncoder();
      encoding.writeVarUint(awEncoder, MESSAGE_AWARENESS);
      encoding.writeVarUint8Array(
        awEncoder,
        awarenessProtocol.encodeAwarenessUpdate(room.awareness, Array.from(awarenessStates.keys()))
      );
      conn.send(encoding.toUint8Array(awEncoder));
    }

    conn.on('message', (data: Buffer) => {
      try {
        const message = new Uint8Array(data);
        const decoder = decoding.createDecoder(message);
        const messageType = decoding.readVarUint(decoder);

        if (messageType === MESSAGE_SYNC) {
          const replyEncoder = encoding.createEncoder();
          encoding.writeVarUint(replyEncoder, MESSAGE_SYNC);
          syncProtocol.readSyncMessage(decoder, replyEncoder, room.doc, conn);
          if (encoding.length(replyEncoder) > 1) {
            conn.send(encoding.toUint8Array(replyEncoder));
          }
        } else if (messageType === MESSAGE_AWARENESS) {
          awarenessProtocol.applyAwarenessUpdate(
            room.awareness,
            decoding.readVarUint8Array(decoder),
            conn
          );
        }
      } catch (err) {
        console.error('[yjs/ws] message error:', err);
      }
    });

    conn.on('close', () => {
      const controlled = room.conns.get(conn);
      room.conns.delete(conn);
      if (controlled && controlled.size > 0) {
        awarenessProtocol.removeAwarenessStates(room.awareness, Array.from(controlled), null);
      }
    });
  });

  console.log('[ws] Yjs WebSocket server attached on /ws');
  return wss;
}
