# StateSync — Specification

## ROLE
You are an autonomous senior full-stack engineer. Build "StateSync" end to end,
phase by phase, WITHOUT waiting for my approval between phases. Only stop and ask
if you are truly blocked (missing secret, unclear requirement, repeated failure).

## PRODUCT
StateSync: an offline-first, cross-device web app that reconstructs a user's EXACT
working state (UI position, selection, workflow stage, unsaved work, pending actions,
permissions), not just saved data. Demo app: a drag-and-drop Dashboard Designer with
a 4-step workflow: Template -> Add Widgets -> Configure -> Publish.

## STACK (fixed, do not change)
Client: React 18 + Vite + TypeScript (strict), Tailwind, Framer Motion, Zustand,
XState, react-grid-layout, Recharts, Yjs + y-websocket + y-indexeddb,
vite-plugin-pwa, qrcode.react.
Server: Node + Express + ws + y-websocket logic, MongoDB (Mongoose), JWT.
Monorepo: /client and /server, root `npm run dev` runs both via concurrently.

## OPERATING PROTOCOL (follow strictly)
1. FIRST ACTION: create these files, then continue:
   - SPEC.md  : copy of this whole brief (source of truth)
   - PROGRESS.md : checklist of all phases below, each with status
     (TODO / IN-PROGRESS / DONE), plus a "Known issues" and "Next step" section
2. At the start of EVERY phase and after any interruption or context loss:
   read SPEC.md and PROGRESS.md, inspect the existing code, then continue from the
   first unfinished item. Never redo finished work.
3. For each phase: (a) write a short plan, (b) implement, (c) run install/build/
   lint/typecheck and start the app, (d) fix every error you find, (e) verify the
   phase's "Done when" checks yourself, (f) update PROGRESS.md, (g) git commit with
   a conventional message (feat:/fix:/docs:), (h) immediately start the next phase.
4. Never leave the project in a broken state. If a phase fails after 3 fix
   attempts, log it under "Known issues" in PROGRESS.md, use the simplest working
   fallback, and move on.
5. Keep components small, typed, and commented where logic is non-obvious
   (CRDT, vector clocks, rehydration). I must be able to explain this code to judges.
6. Do not use localStorage for core state; use IndexedDB. Never hardcode secrets;
   use .env and keep .env.example updated.
7. Do not run destructive commands (rm -rf outside project, git push --force).
   Do not push to remote; only commit locally.

## PHASES

### Phase 1: Foundation
- Monorepo, TS configs, Tailwind, env files, MongoDB connection (use
  MONGO_URI from .env, fallback to mongodb-memory-server for dev if unavailable).
- JWT register/login, each login registers a device (deviceId, name, lastSeen).
- Dashboard Designer UI: react-grid-layout canvas, widget palette (line chart,
  bar chart, KPI card, table), select/move/resize/delete.
- Seed script: demo user + sample dashboard.
Done when: I can register, log in, drag widgets, and the app runs with one command.

### Phase 2: Sync + Offline
- Dashboard document as a Yjs doc; y-websocket server in Express; y-indexeddb
  persistence; Mongo persistence of Yjs updates.
- PWA service worker so the app shell loads with zero network.
- Status pill: Online / Offline / Syncing / Synced + pending-changes count,
  animated with Framer Motion. Toasts on sync events.
Done when: two tabs sync live; editing offline then reconnecting merges edits;
reload while offline still loads the app and data.

### Phase 3: Workflow + Session Snapshot + Resume
- XState machine for the 4-step workflow, serialized and rehydrated.
- Session Snapshot: route, scroll offset, open panels, zoom, selected widget ids,
  workflow snapshot, draft/temporary calculations, role. Debounced capture (~500ms)
  + on visibilitychange/beforeunload; saved to IndexedDB immediately, synced to
  server with a version number and Lamport timestamp.
- Pending Action queue with idempotency keys (e.g., "Publish") that resumes safely
  after reconnect.
- Resume Card on login from a new device: live thumbnail of the dashboard, text like
  "You were editing 'Sales Dashboard' on Laptop A at Step 3 (Configure) with 4
  unsaved changes, 2 min ago", buttons [Resume exactly] [Start fresh] [Preview].
- Roles (owner/editor/viewer) enforced on client AND server.
Done when: hard refresh, closing the tab, and logging in from a second browser
profile all restore the exact step, selection, scroll and unsaved edits.

### Phase 4: Conflicts + History
- Document conflicts: automatic CRDT merge.
- Workflow/UI conflicts: detect via version + Lamport clock; Visual Conflict
  Resolver modal with side-by-side "This device vs Other device", per-field choice,
  [Keep mine] [Take theirs] [Merge].
- Append-only event log (Mongo + client) and a Time-Travel Scrubber timeline slider
  with "Restore this point".
Done when: I can create a conflict from two profiles, resolve it visually, and
scrub back through history.

### Phase 5: Showpiece features
- Chaos Panel (Ctrl+K drawer): Go Offline, Slow Network, Simulate Crash, Create
  Conflict (simulated second device edit), Clear Local Cache.
- State X-Ray panel: live animated cards for UI / Selection / Workflow /
  Permissions / Pending Actions with JSON preview and per-category sync status.
- Split Screen Demo page: Laptop frame + Tablet frame side by side in one window,
  each acting as an independent device (own deviceId and storage namespace).
- QR Handoff: short-lived signed token (TTL in Mongo), QR on device A, scanning
  opens device B already authenticated and resumed.
- Presence: avatars of the user's other active devices + selection highlights.
Done when: the full demo script in the README can be run using only the Split
Screen page.

### Phase 6: Polish + Delivery
- Dark-first premium UI with light toggle, glass cards, gradients, rounded-2xl,
  Inter/Geist font, micro-interactions, skeleton loaders, empty states, responsive
  (desktop/tablet/mobile).
- Landing page: hero, feature grid, "how it works".
- README: pitch, features, Mermaid architecture diagram, setup, env vars, a
  2-minute demo script, tech decisions (why Yjs, why XState, how conflicts resolve).
- Deploy configs (Vercel for client, Render for server), .env.example, final
  typecheck/build passing.
Done when: fresh clone -> `npm install` -> `npm run dev` works, and README is complete.

## DESIGN PRINCIPLES
Premium, minimal, fast. Every sync event gives visible feedback. The app must feel
alive: animated status, smooth transitions, no jarring reloads.
