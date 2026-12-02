import { motion } from 'framer-motion';
import {
  Layers,
  ArrowRight,
  WifiOff,
  GitMerge,
  QrCode,
  ScanEye,
  History,
  Sparkles,
  Sun,
  Moon,
} from 'lucide-react';

interface Props {
  onGetStarted: () => void;
  onQuickDemo: () => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
}

const FEATURES = [
  {
    icon: WifiOff,
    title: 'Offline-First CRDT Sync',
    desc: 'Yjs + IndexedDB + PWA service worker keep you editing with zero network and merge seamlessly on reconnect.',
  },
  {
    icon: Sparkles,
    title: 'Exact State Reconstruction',
    desc: 'Rehydrates XState workflow step, scroll offset, zoom, open panels, selection, and unsaved draft calculations.',
  },
  {
    icon: GitMerge,
    title: 'Visual Conflict Resolver',
    desc: 'Detects concurrent workflow/UI edits via Version + Lamport Clocks with side-by-side per-field merge.',
  },
  {
    icon: History,
    title: 'Time-Travel Scrubber',
    desc: 'Append-only event log lets you scrub through every checkpoint and restore exact state in one click.',
  },
  {
    icon: QrCode,
    title: 'Instant QR Handoff',
    desc: 'Short-lived signed Mongo TTL tokens transfer your authenticated session and live state to mobile or tablet.',
  },
  {
    icon: ScanEye,
    title: 'State X-Ray & Chaos Drawer',
    desc: 'Inspect live UI, Selection, Workflow, RBAC, and Pending Actions or inject faults with Ctrl+K.',
  },
];

export function LandingPage({ onGetStarted, onQuickDemo, theme, onToggleTheme }: Props) {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
      {/* Header */}
      <header className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-cyan-400 flex items-center justify-center shadow-lg shadow-indigo-500/20">
            <Layers className="w-5 h-5 text-white" />
          </div>
          <span className="font-bold text-lg tracking-tight">StateSync</span>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onToggleTheme}
            className="p-2 rounded-xl bg-slate-200/70 dark:bg-slate-900 border border-slate-300 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:opacity-80"
            title="Toggle theme"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={onGetStarted}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white transition-colors"
          >
            Sign In
          </button>
        </div>
      </header>

      {/* Hero */}
      <section className="max-w-5xl mx-auto px-6 pt-16 pb-20 text-center">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/30 text-indigo-600 dark:text-indigo-300 text-xs font-medium mb-6"
        >
          <Sparkles className="w-3.5 h-3.5" />
          Offline-First Cross-Device State Reconstruction
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="text-4xl sm:text-6xl font-bold tracking-tight leading-tight"
        >
          Resume your{' '}
          <span className="bg-gradient-to-r from-indigo-500 via-cyan-400 to-indigo-400 bg-clip-text text-transparent">
            exact working state
          </span>
          , anywhere.
        </motion.h1>

        <p className="mt-5 text-base sm:text-lg text-slate-600 dark:text-slate-400 max-w-2xl mx-auto leading-relaxed">
          Most apps only sync saved database records. StateSync reconstructs your UI position,
          selected widgets, XState workflow stage, unsaved calculations, and pending actions across
          laptop, tablet, and offline sessions.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onQuickDemo}
            className="px-6 py-3 rounded-2xl bg-gradient-to-r from-indigo-600 to-cyan-600 hover:from-indigo-500 hover:to-cyan-500 text-sm font-semibold text-white shadow-xl shadow-indigo-500/20 flex items-center gap-2 transition-all"
          >
            Launch Live Demo
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onGetStarted}
            className="px-6 py-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 hover:border-indigo-500/50 text-sm font-semibold transition-colors"
          >
            Sign In / Register
          </button>
        </div>
      </section>

      {/* Feature Grid */}
      <section className="max-w-6xl mx-auto px-6 pb-20">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {FEATURES.map((f, idx) => {
            const Icon = f.icon;
            return (
              <motion.div
                key={f.title}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.05 * idx }}
                className="p-6 rounded-2xl bg-white/80 dark:bg-slate-900/60 backdrop-blur-xl border border-slate-200 dark:border-slate-800/80 hover:border-indigo-500/40 transition-colors"
              >
                <div className="w-10 h-10 rounded-xl bg-indigo-500/10 text-indigo-500 dark:text-indigo-400 flex items-center justify-center mb-4">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-base font-semibold mb-1.5">{f.title}</h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  {f.desc}
                </p>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* How It Works */}
      <section className="max-w-5xl mx-auto px-6 pb-24">
        <div className="p-8 rounded-2xl bg-white/80 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800">
          <h2 className="text-xl font-bold text-center mb-8">How StateSync Works</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-center">
            <div className="space-y-2">
              <div className="w-8 h-8 rounded-full bg-indigo-600 text-white text-xs font-bold flex items-center justify-center mx-auto">
                1
              </div>
              <h4 className="text-sm font-semibold">Capture & Persist Locally</h4>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Yjs CRDTs and debounced Session Snapshots write to IndexedDB in &lt;5ms, even
                offline.
              </p>
            </div>
            <div className="space-y-2">
              <div className="w-8 h-8 rounded-full bg-cyan-600 text-white text-xs font-bold flex items-center justify-center mx-auto">
                2
              </div>
              <h4 className="text-sm font-semibold">Sync with Lamport Clocks</h4>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Document edits auto-merge via CRDT; concurrent UI/workflow changes are detected via
                Lamport clocks.
              </p>
            </div>
            <div className="space-y-2">
              <div className="w-8 h-8 rounded-full bg-emerald-600 text-white text-xs font-bold flex items-center justify-center mx-auto">
                3
              </div>
              <h4 className="text-sm font-semibold">Rehydrate Anywhere</h4>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Log in on a new device or scan QR to restore your exact step, selection, scroll, and
                queued actions.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
