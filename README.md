# StateSync

> **Reconstruct your exact working state—UI position, selection, XState workflow stage, unsaved calculations, pending actions, and permissions—across devices and offline sessions.**

Most web applications only sync saved database records. If your laptop loses Wi-Fi, your browser crashes, or you switch to a tablet mid-task, you lose your exact place. **StateSync** solves this by treating the *entire working session* as a first-class, offline-first, CRDT-backed state graph.

Demo application: an interactive **Dashboard Designer** with a 4-step workflow (`Template → Add Widgets → Configure → Publish`).

---

## Key Features

- **Real-Time CRDT Document Sync (`Yjs` + `y-websocket`)**: Concurrent widget adds, moves, resizes, and edits merge automatically with zero data loss.
- **True Offline-First PWA (`y-indexeddb` + Workbox)**: App shell and IndexedDB state load with zero network; edits queue locally and merge on reconnect.
- **Exact Session Snapshot & Resume Card**: Captures route, scroll offset, open panels, zoom, selected widgets, XState workflow snapshot, and draft calculations every ~500ms (+ `visibilitychange`/`beforeunload`) with a version number and Lamport clock.
- **Idempotent Pending Action Queue**: Actions like `Publish` queued offline execute exactly once upon reconnect via UUID idempotency keys.
- **Visual Conflict Resolver**: Concurrent workflow/UI edits detected via Version + Lamport Clock open a side-by-side resolver (`[Keep mine]`, `[Take theirs]`, `[Merge]`).
- **Append-Only Event Log & Time-Travel Scrubber**: Scrub through every checkpoint and restore any point in time.
- **Showpiece Tools**:
  - **Split Screen Demo**: Laptop A + Tablet B side-by-side in one window with isolated IndexedDB namespaces.
  - **State X-Ray**: Live inspector for UI, Selection, Workflow, Permissions, and Pending Actions.
  - **Chaos Panel (`Ctrl+K`)**: Simulate Offline, Slow Network, Tab Crash, Conflict Injection, and Cache Clear.
  - **QR Device Handoff**: Short-lived signed MongoDB TTL token opens Device B already authenticated and resumed.
  - **RBAC Enforcement**: `owner`, `editor`, and `viewer` roles enforced on both client UI and Express API.

---

## Architecture

```mermaid
flowchart LR
  subgraph Client["Client (React 18 + Vite + PWA)"]
    UI["Dashboard Designer / Split Demo"]
    XS["XState Workflow + Snapshot Store"]
    YJS["Y.Doc (CRDT)"]
    IDB[("IndexedDB (y-indexeddb + kv)")]
    UI --> XS
    UI --> YJS
    XS --> IDB
    YJS --> IDB
  end

  subgraph Server["Server (Node + Express + ws)"]
    API["REST API (Auth, Snapshots, Actions, Events, Handoff)"]
    WS["y-websocket Server (/ws)"]
    DB[("MongoDB / mongodb-memory-server")]
    API --> DB
    WS --> DB
  end

  YJS <-->|"Binary CRDT Sync + Awareness"| WS
  XS <-->|"Snapshot + Lamport Clock / Idempotent Actions"| API
```

---

## Quick Start

### 1. Prerequisites
- Node.js 18+ (tested on Node 24)
- Optional: MongoDB URI (if `MONGO_URI` is left empty in `.env`, the server automatically starts `mongodb-memory-server` and seeds demo data)

### 2. Install & Run
```bash
npm run install:all
cp .env.example .env
npm run dev
```
- **Client**: http://localhost:5173
- **Server**: http://localhost:4000
- **Demo Account**: `demo@statesync.dev` / `demo1234` (auto-seeded on startup)

### 3. Environment Variables (`.env.example`)
| Variable | Description | Default |
|---|---|---|
| `PORT` | Express API & WebSocket port | `4000` |
| `MONGO_URI` | MongoDB connection string (blank = in-memory dev DB) | `""` |
| `JWT_SECRET` | Secret for signing JWT auth tokens | *(required)* |
| `CLIENT_ORIGIN` | Allowed CORS origin for Vite client | `http://localhost:5173` |
| `VITE_API_URL` | API base URL for client | `http://localhost:4000` |
| `VITE_WS_URL` | WebSocket base URL for Yjs sync | `ws://localhost:4000` |

---

## 2-Minute Demo Script (Split Screen + Designer)

1. **Launch & Login**: Open `http://localhost:5173` and click **Launch Live Demo** (signs in as `demo@statesync.dev`).
2. **Split Screen Live Sync**: Click **Split Demo** in the top navbar. You now see **Laptop A** and **Tablet B** side by side with isolated IndexedDB namespaces.
   - Click a widget on **Laptop A** → notice the live **Presence highlight** appears on **Tablet B**.
   - Click **Add KPI** on **Laptop A** → it appears instantaneously on **Tablet B**.
3. **Offline Edit & CRDT Merge**:
   - Click **Go Offline** on **Tablet B**.
   - Add a KPI on **Tablet B** (shows `Offline (1 pending)`) and switch workflow step on **Laptop A**.
   - Click **Reconnect** on **Tablet B** → Yjs automatically merges both devices' edits with zero conflicts!
4. **Session Snapshot, X-Ray & Chaos (`Ctrl+K`)**:
   - Exit Split Demo back to the main Designer. Open **X-Ray** to inspect live UI, Selection, Workflow, Permissions, and Pending Actions JSON.
   - Press **`Ctrl+K`** to open the **Chaos Panel** and click **Create Workflow/UI Conflict** → resolve the concurrent Lamport-clock conflict side-by-side in the **Visual Conflict Resolver**.
5. **Time-Travel & QR Handoff**:
   - Click **History** to scrub through the append-only event log and **Restore this point**.
   - Click **QR** to generate a short-lived TTL handoff link/QR code for instant cross-device resume.

---

## Tech Decisions

- **Why Yjs (CRDT) for Document State?**
  Dashboard widgets (positions, titles, configs) can be edited concurrently across tabs or offline devices. Yjs guarantees Strong Eventual Consistency without central locking, while `y-indexeddb` provides instant local persistence.
- **Why XState for the 4-Step Workflow?**
  Workflow state (`Template → Add Widgets → Configure → Publish`) has strict valid transitions and nested draft context. XState v5 produces a serializable JSON snapshot that rehydrates deterministically across devices.
- **How Conflicts Resolve (Two-Tier Strategy)**:
  1. *Document data (widgets)*: Automatically merged via Yjs CRDTs.
  2. *UI/Workflow state (step, zoom, draft formulas)*: Tracked with a **Version + Lamport Logical Clock** (`L = max(L_local, L_remote) + 1`). Concurrent divergences surface in the **Visual Conflict Resolver** for explicit user choice (`Keep mine`, `Take theirs`, or per-field `Merge`).

---

## Deployment

- **Client (Vercel)**: `client/vercel.json` is configured for SPA routing. Set `VITE_API_URL` and `VITE_WS_URL` in Vercel project settings.
- **Server (Render)**: `render.yaml` defines the Node web service (`rootDir: server`, `npm run build`, `npm start`). Set `MONGO_URI`, `JWT_SECRET`, and `CLIENT_ORIGIN` in Render.
