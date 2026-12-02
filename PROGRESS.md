# StateSync — Progress Tracker

## Phase Checklist
- [x] **Phase 1: Foundation** — `DONE`
  - Monorepo (`/client`, `/server`, root `concurrently`), TS strict configs, Tailwind, `.env` / `.env.example`
  - MongoDB connection (`MONGO_URI` with `mongodb-memory-server` fallback)
  - JWT register/login + device registration (`deviceId`, `name`, `lastSeen`)
  - Dashboard Designer UI (`react-grid-layout` canvas, widget palette: line chart, bar chart, KPI card, table, select/move/resize/delete)
  - Seed script (`demo@statesync.dev` + `Sales Dashboard`)
- [x] **Phase 2: Sync + Offline** — `DONE`
  - Dashboard document as Yjs doc (`Y.Doc` with `widgets` array + `meta` map)
  - `y-websocket` server in Express (`/ws`) with MongoDB `YjsDoc` binary persistence
  - `y-indexeddb` local persistence + `vite-plugin-pwa` Workbox service worker
  - Animated Framer Motion `StatusPill` (Online / Offline / Syncing / Synced + pending count) + `ToastContainer`
- [x] **Phase 3: Workflow + Session Snapshot + Resume** — `DONE`
  - XState v5 machine (`workflowMachine`) for 4-step workflow (`Template -> Add Widgets -> Configure -> Publish`)
  - `snapshotStore` capturing route, scrollOffset, openPanels, zoom, selectedWidgetIds, workflowStep, draftCalculations, role, version, and Lamport clock (500ms debounce + `visibilitychange`/`beforeunload`) to IndexedDB & MongoDB
  - `pendingActionsStore` + `/api/actions/execute` with idempotency keys and auto-flush on reconnect
  - `ResumeCard` on login from another device with live dashboard thumbnail and `[Resume exactly] [Start fresh] [Preview]`
  - RBAC (`owner`/`editor`/`viewer`) enforced on both client and server
- [x] **Phase 4: Conflicts + History** — `DONE`
  - Automatic CRDT merge for document edits via Yjs
  - `ConflictResolverModal` for workflow/UI conflicts (version + Lamport clock) with side-by-side "This device vs Other device", per-field choice, `[Keep mine] [Take theirs] [Merge]`
  - Append-only `EventLog` (MongoDB + IndexedDB) + `TimeTravelModal` timeline slider with `[Restore this point]`
- [x] **Phase 5: Showpiece Features** — `DONE`
  - `ChaosPanel` (`Ctrl+K` drawer): Go Offline, Slow Network, Simulate Crash, Create Conflict, Clear Local Cache
  - `StateXRayPanel`: live animated cards for UI / Selection / Workflow / Permissions / Pending Actions with JSON preview
  - `SplitScreenDemo`: Laptop A + Tablet B side-by-side with isolated IndexedDB namespaces + live Yjs CRDT sync
  - `QrHandoffModal` + `/api/handoff` (Mongo TTL token + `qrcode.react`)
  - Multi-device Presence avatars & widget selection highlights via Yjs Awareness
- [x] **Phase 6: Polish + Delivery** — `DONE`
  - Dark-first UI with Light/Dark theme toggle
  - `LandingPage` with hero, feature grid, and "How It Works"
  - Complete [README.md](file:///c:/Users/Tusar/Desktop/StateSync/StateSync/README.md) with Mermaid architecture diagram, setup, env vars, 2-minute demo script, and tech decisions
  - Deploy configs ([client/vercel.json](file:///c:/Users/Tusar/Desktop/StateSync/StateSync/client/vercel.json), [render.yaml](file:///c:/Users/Tusar/Desktop/StateSync/StateSync/render.yaml)) and passing final `typecheck` & `build`

## Known Issues
- Local `git commit` was skipped because `.git/index.lock` creation was blocked by sandbox permissions (no remote push attempted).

## Next Step
All 6 phases complete! Run `npm run dev` to launch StateSync.
