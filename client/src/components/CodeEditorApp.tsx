import { useEffect, useRef, useState } from 'react';
import * as Y from 'yjs';
import { WebsocketProvider } from 'y-websocket';
import { IndexeddbPersistence } from 'y-indexeddb';
import { basicSetup } from 'codemirror';
import { EditorView } from '@codemirror/view';
import { EditorState } from '@codemirror/state';
import { javascript } from '@codemirror/lang-javascript';
import { oneDark } from '@codemirror/theme-one-dark';
import { yCollab } from 'y-codemirror.next';
import { FileCode2, Terminal, Play } from 'lucide-react';
import { networkGate } from '../lib/networkGate';

export interface CodeSnapshotState {
  activeFile: string;
  cursorOffset: number;
  cursorLine: number;
  cursorCol: number;
  scrollTop: number;
  previewText: string;
}

const STARTER_FILES: Record<string, string> = {
  'app.ts': `// StateSync Collaborative Editor (Y.Text CRDT + IndexedDB)\nexport function calculateForecast(revenue: number, growthPct: number): number {\n  const multiplier = 1 + growthPct / 100;\n  return Math.round(revenue * multiplier);\n}\n\nconsole.log('Q4 Forecast:', calculateForecast(142850, 18));\n`,
  'utils.ts': `export function formatCurrency(amount: number): string {\n  return new Intl.NumberFormat('en-US', {\n    style: 'currency',\n    currency: 'USD',\n    maximumFractionDigits: 0,\n  }).format(amount);\n}\n`,
  'notes.md': `# Sprint Notes\n\n- Offline edits merge character-by-character via Yjs Y.Text\n- Cursor line, column, and scroll position auto-save locally\n- Try editing on Laptop A & Tablet B while offline, then Reconnect!\n`,
};

interface Props {
  roomId: string;
  namespace: string;
  deviceName: string;
  color?: string;
  simulatedOffline?: boolean;
  codeState: CodeSnapshotState;
  onChangeCodeState: (patch: Partial<CodeSnapshotState>) => void;
  onSyncStatusChange?: (status: 'online' | 'offline' | 'syncing' | 'synced') => void;
  onOfflineEdit?: () => void;
  compact?: boolean;
}

export function CodeEditorApp({
  roomId,
  namespace,
  deviceName,
  color = '#c87d4b',
  simulatedOffline = false,
  codeState,
  onChangeCodeState,
  onSyncStatusChange,
  onOfflineEdit,
  compact = false,
}: Props) {
  const editorHostRef = useRef<HTMLDivElement | null>(null);
  const viewRef = useRef<EditorView | null>(null);
  const providerRef = useRef<WebsocketProvider | null>(null);
  const [output, setOutput] = useState<string>('Ready — click Run to evaluate app.ts');
  const activeFile = codeState.activeFile || 'app.ts';

  // Keep latest callbacks in refs so EditorView effect doesn't tear down on every render
  const onChangeRef = useRef(onChangeCodeState);
  onChangeRef.current = onChangeCodeState;
  const onSyncRef = useRef(onSyncStatusChange);
  onSyncRef.current = onSyncStatusChange;
  const onOfflineEditRef = useRef(onOfflineEdit);
  onOfflineEditRef.current = onOfflineEdit;
  const initialStateRef = useRef(codeState);
  initialStateRef.current = codeState;
  const simOfflineRef = useRef(simulatedOffline);
  simOfflineRef.current = simulatedOffline;

  useEffect(() => {
    const host = editorHostRef.current;
    if (!host) return;

    const fullRoom = `code-${roomId}`;
    const ydoc = new Y.Doc();
    const idb = new IndexeddbPersistence(`${namespace}:${fullRoom}`, ydoc);

    const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsBase = import.meta.env.VITE_WS_URL || `${wsProtocol}//${window.location.host}`;
    const isOfflineNow = simOfflineRef.current || networkGate.isOffline();

    const provider = new WebsocketProvider(`${wsBase}/ws`, fullRoom, ydoc, {
      connect: !isOfflineNow,
    });
    providerRef.current = provider;

    provider.awareness.setLocalStateField('user', {
      name: deviceName,
      color,
      colorLight: `${color}33`,
    });

    const ytext = ydoc.getText(`file:${activeFile}`);
    const undoManager = new Y.UndoManager(ytext);

    const seedIfEmpty = () => {
      if (ytext.length === 0 && STARTER_FILES[activeFile]) {
        ydoc.transact(() => {
          if (ytext.length === 0) {
            ytext.insert(0, STARTER_FILES[activeFile] ?? '');
          }
        }, 'starter-seed');
      }
    };

    idb.on('synced', () => {
      seedIfEmpty();
      // Restore cursor & scroll after IndexedDB hydration
      const view = viewRef.current;
      if (view) {
        const safeOffset = Math.min(initialStateRef.current.cursorOffset || 0, view.state.doc.length);
        view.dispatch({ selection: { anchor: safeOffset } });
        requestAnimationFrame(() => {
          view.scrollDOM.scrollTop = initialStateRef.current.scrollTop || 0;
        });
      }
    });

    provider.on('status', ({ status }: { status: string }) => {
      onSyncRef.current?.(status === 'connected' ? 'syncing' : 'offline');
    });

    provider.on('sync', (isSynced: boolean) => {
      if (isSynced) {
        seedIfEmpty();
        onSyncRef.current?.('synced');
      }
    });

    ydoc.on('update', (_u: Uint8Array, origin: unknown) => {
      if (origin !== 'starter-seed' && (simOfflineRef.current || networkGate.isOffline())) {
        onOfflineEditRef.current?.();
      }
    });

    const state = EditorState.create({
      doc: ytext.toString(),
      extensions: [
        basicSetup,
        javascript({ typescript: true }),
        oneDark,
        yCollab(ytext, provider.awareness, { undoManager }),
        EditorView.updateListener.of((update) => {
          if (update.selectionSet || update.docChanged) {
            const head = update.state.selection.main.head;
            const line = update.state.doc.lineAt(head);
            onChangeRef.current({
              cursorOffset: head,
              cursorLine: line.number,
              cursorCol: head - line.from + 1,
              previewText: update.state.doc.toString().slice(0, 120),
            });
          }
        }),
        EditorView.theme({
          '&': { height: '100%', fontSize: compact ? '12px' : '13px' },
          '.cm-scroller': { overflow: 'auto', fontFamily: 'ui-monospace, SFMono-Regular, monospace' },
        }),
      ],
    });

    const view = new EditorView({ state, parent: host });
    viewRef.current = view;

    const handleScroll = () => {
      onChangeRef.current({ scrollTop: view.scrollDOM.scrollTop });
    };
    view.scrollDOM.addEventListener('scroll', handleScroll);

    return () => {
      view.scrollDOM.removeEventListener('scroll', handleScroll);
      view.destroy();
      viewRef.current = null;
      provider.destroy();
      providerRef.current = null;
      void idb.destroy();
      ydoc.destroy();
    };
  }, [roomId, namespace, activeFile, deviceName, color, compact]);

  // React to simulatedOffline changes without destroying editor
  useEffect(() => {
    const provider = providerRef.current;
    if (!provider) return;
    if (simulatedOffline || networkGate.isOffline()) {
      provider.disconnect();
    } else {
      provider.connect();
    }
  }, [simulatedOffline]);

  const handleRunCode = () => {
    const code = viewRef.current?.state.doc.toString() ?? '';
    const match = code.match(/calculateForecast\((\d+),\s*(\d+)\)/);
    if (match) {
      const rev = Number(match[1]);
      const pct = Number(match[2]);
      setOutput(`Q4 Forecast: $${Math.round(rev * (1 + pct / 100)).toLocaleString()}`);
    } else {
      setOutput(`Evaluated ${activeFile} (${code.split('\n').length} lines) — OK`);
    }
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-app overflow-hidden">
      {/* File Tabs + Cursor Status */}
      <div className="px-3 py-2 border-b border-line bg-surface flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-1.5">
          {Object.keys(STARTER_FILES).map((file) => (
            <button
              key={file}
              type="button"
              onClick={() =>
                onChangeCodeState({
                  activeFile: file,
                  cursorOffset: 0,
                  cursorLine: 1,
                  cursorCol: 1,
                  scrollTop: 0,
                })
              }
              className={`px-2.5 py-1 rounded-md text-xs font-mono flex items-center gap-1.5 transition-colors ${
                activeFile === file
                  ? 'bg-accent text-ink-inv font-semibold'
                  : 'text-ink-muted hover:bg-elevated hover:text-ink'
              }`}
            >
              <FileCode2 className="w-3.5 h-3.5" />
              {file}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <span className="text-[11px] font-mono text-ink-muted">
            Ln {codeState.cursorLine || 1}, Col {codeState.cursorCol || 1}
          </span>
          <button
            type="button"
            onClick={handleRunCode}
            className="px-2.5 py-1 rounded-md bg-ok/15 border border-ok/40 text-ok text-xs font-semibold flex items-center gap-1 hover:bg-ok/25"
          >
            <Play className="w-3 h-3" />
            Run
          </button>
        </div>
      </div>

      {/* CodeMirror 6 Host */}
      <div ref={editorHostRef} className="flex-1 min-h-[260px] overflow-hidden" />

      {/* Mini Output Console */}
      {!compact && (
        <div className="px-4 py-2 border-t border-line bg-surface flex items-center gap-2 text-xs font-mono text-ink-muted">
          <Terminal className="w-3.5 h-3.5 text-accent shrink-0" />
          <span className="truncate">{output}</span>
        </div>
      )}
    </div>
  );
}
