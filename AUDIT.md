# StateSync — Architecture & UX Audit

## Current State Audit
- **Backend**: Express + Mongoose + Yjs WebSocket (`/ws`) + MongoDB persistence (`YjsDoc`, `SessionSnapshot`, `PendingAction`, `EventLog`, `HandoffToken`).
  - `server/src/ws/yjsServer.ts` already supports arbitrary Yjs rooms (e.g. `dashboard-<id>`, `code-<id>`).
  - `server/src/models/SessionSnapshot.ts` stores `snapshot` as `Mixed`, so it can store workspace-agnostic `activeApp` (`'snake' | 'code' | 'dashboard'`), `snakeState`, `codeState`, and `dashboardState`.
- **Frontend**: React 18 + Vite + TS strict + Tailwind + Framer Motion + Zustand + XState + Yjs + `y-indexeddb` + `vite-plugin-pwa`.
  - Gaps identified against new requirements:
    1. Only Dashboard Designer exists; need **Code Editor** (CodeMirror + `Y.Text` + `y-codemirror.next` + `y-indexeddb`) and **Snake** (deterministic RNG seed, tick count, cells, direction, food, score, speed, paused on resume).
    2. `Go Offline` only disconnected Yjs WS + set a boolean flag; REST `apiRequest` could still reach localhost! Need a central **Network Gate** (`networkGate.ts`) that gates ALL HTTP & WS traffic.
    3. `Simulate Crash` called `persistToIdb()` before `reload()` — needs to be a **hard crash** with NO graceful save.
    4. UI labels use technical jargon (`State X-Ray`, `Lamport L=...`, `Chaos`). Need simple, non-technical human language on screen while keeping technical details in `README.md` and code comments.

## Target Refactor Plan
1. **Network Gate (`client/src/lib/networkGate.ts`)**: Single gate checked by `apiRequest` and `yjsClient`.
2. **Code Editor (`CodeEditorApp.tsx`)**: CodeMirror 6 + `y-codemirror.next` bound to `Y.Text` + `y-indexeddb` + cursor/scroll restoration.
3. **Snake (`SnakeApp.tsx`)**: Deterministic mulberry32 RNG (`rngSeed` + `tickCount`), opens PAUSED on resume, cross-device via Resume Card & 2-card Conflict Modal on divergence.
4. **Workspace Shell & Simple UI**: 3-app switcher (`Snake`, `Code Editor`, `Dashboard`), **Live Safety Panel** (tick marks), **2-Card Conflict Modal**, **Go Back in Time** scrubber, **Resume Card** (`[Resume Exactly] [Start Fresh] [Preview]`), **Hard Crash** button, and **Split Demo**.
