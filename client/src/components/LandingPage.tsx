import { useState } from 'react';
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
  CheckCircle2,
  Clock,
  ShieldCheck,
} from 'lucide-react';

interface Props {
  onGetStarted: () => void;
  onQuickDemo: () => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
}

const METRICS = [
  { code: 'CAP-01', label: 'Local Capture', value: '<5ms', note: 'IndexedDB + Yjs CRDT' },
  { code: 'FSM-02', label: 'Workflow Engine', value: '4-Step', note: 'Serializable XState v5' },
  { code: 'CLK-03', label: 'Conflict Detection', value: 'Lamport', note: 'Version + logical clock' },
  { code: 'QRL-04', label: 'Device Handoff', value: '5m TTL', note: 'Signed QR session token' },
];

const FEATURES = [
  {
    code: '01',
    icon: WifiOff,
    title: 'Offline-First CRDT Sync',
    desc: 'Yjs + IndexedDB + PWA service worker keep you editing with zero network and merge seamlessly on reconnect.',
  },
  {
    code: '02',
    icon: Sparkles,
    title: 'Exact State Reconstruction',
    desc: 'Rehydrates XState workflow step, scroll offset, zoom, open panels, selection, and unsaved draft calculations.',
  },
  {
    code: '03',
    icon: GitMerge,
    title: 'Visual Conflict Resolver',
    desc: 'Detects concurrent workflow and UI edits via Version + Lamport Clocks with side-by-side per-field merge.',
  },
  {
    code: '04',
    icon: History,
    title: 'Time-Travel Scrubber',
    desc: 'Append-only event log lets you scrub through every checkpoint and restore exact state in one click.',
  },
  {
    code: '05',
    icon: QrCode,
    title: 'Instant QR Handoff',
    desc: 'Short-lived signed Mongo TTL tokens transfer your authenticated session and live state to mobile or tablet.',
  },
  {
    code: '06',
    icon: ScanEye,
    title: 'State X-Ray & Chaos Drawer',
    desc: 'Inspect live UI, Selection, Workflow, RBAC, and Pending Actions or inject faults with Ctrl+K.',
  },
];

const WORKFLOW_STEPS = [
  {
    num: 'STEP 01',
    railClass: 'bg-accent',
    codeClass: 'text-accent-ink',
    title: 'Capture & Persist Locally',
    desc: 'Yjs CRDTs and debounced Session Snapshots write to IndexedDB in <5ms, even offline.',
  },
  {
    num: 'STEP 02',
    railClass: 'bg-copper',
    codeClass: 'text-copper-ink',
    title: 'Sync with Lamport Clocks',
    desc: 'Document edits auto-merge via CRDT; concurrent UI/workflow changes are detected via Lamport clocks.',
  },
  {
    num: 'STEP 03',
    railClass: 'bg-ok',
    codeClass: 'text-ok',
    title: 'Rehydrate Anywhere',
    desc: 'Log in on a new device or scan QR to restore your exact step, selection, scroll, and queued actions.',
  },
];

export function LandingPage({ onGetStarted, onQuickDemo, theme, onToggleTheme }: Props) {
  const [previewTab, setPreviewTab] = useState<'snapshot' | 'crdt'>('snapshot');

  return (
    <div className="min-h-screen bg-app text-ink transition-colors duration-150 overflow-x-hidden">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-line bg-surface surface-card">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-12 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-7 h-7 rounded-md bg-accent text-on-accent flex items-center justify-center shrink-0">
              <Layers className="w-4 h-4" aria-hidden="true" />
            </div>
            <span className="font-sans font-semibold text-sm tracking-tight text-ink">
              StateSync
            </span>
            <span className="hidden md:inline-block pl-2.5 ml-1 border-l border-line font-mono text-[10px] uppercase tracking-[0.1em] text-ink-subtle">
              CRDT · XSTATE · LAMPORT
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              className="min-h-[34px] min-w-[34px] px-2 rounded-lg bg-elevated border border-line text-ink-muted hover:text-ink hover:border-line-strong flex items-center justify-center transition-colors duration-150"
            >
              {theme === 'dark' ? (
                <Sun className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <Moon className="w-3.5 h-3.5" aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              onClick={onGetStarted}
              className="min-h-[34px] px-3 rounded-lg bg-elevated hover:bg-subtle border border-line hover:border-line-strong text-xs font-medium text-ink transition-colors duration-150"
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={onQuickDemo}
              className="hidden sm:inline-flex min-h-[34px] px-3.5 rounded-lg bg-accent hover:bg-accent-hover active:scale-[0.98] text-xs font-semibold text-on-accent items-center gap-1.5 transition-all duration-150"
            >
              <span>Launch Demo</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      <main>
        {/* Asymmetric Warm Editorial Hero + Telemetry Bench Preview */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-10 sm:pt-14 pb-10 sm:pb-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            <div className="lg:col-span-6 text-left">
              <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-recessed border border-line text-[10px] font-mono uppercase tracking-[0.09em] text-ink-muted mb-5">
                <span className="w-1.5 h-1.5 rounded-full bg-ok shrink-0" aria-hidden="true" />
                <span>Offline-First Cross-Device State Engine</span>
              </div>

              <h1 className="font-serif font-normal text-[36px] sm:text-[42px] lg:text-[46px] tracking-[-0.015em] leading-[1.06] text-ink [text-wrap:balance]">
                Resume your <em className="italic text-accent-ink">exact working state</em>,
                anywhere.
              </h1>

              <p className="mt-4 text-[15px] text-ink-muted max-w-xl leading-relaxed">
                Most apps only sync saved database records. StateSync reconstructs your UI
                position, selected widgets, XState workflow stage, unsaved calculations, and
                pending actions across laptop, tablet, and offline sessions.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={onQuickDemo}
                  className="min-h-[42px] px-5 rounded-lg bg-accent hover:bg-accent-hover active:scale-[0.98] text-xs sm:text-sm font-semibold text-on-accent flex items-center gap-2 transition-all duration-150 surface-card"
                >
                  <span>Launch Live Demo</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={onGetStarted}
                  className="min-h-[42px] px-4 rounded-lg bg-elevated hover:bg-subtle border border-line-strong hover:border-accent-ink/60 text-xs sm:text-sm font-medium text-ink transition-all duration-150"
                >
                  Sign In / Register
                </button>
              </div>

              <div className="mt-8 pt-5 border-t border-line grid grid-cols-3 gap-4 text-xs">
                <div>
                  <div className="font-mono text-[10px] uppercase tracking-[0.09em] text-ink-subtle">
                    Storage
                  </div>
                  <div className="font-mono font-medium text-ink mt-1">IndexedDB + Yjs</div>
                </div>
                <div>
                  <div className="font-mono text-[10px] uppercase tracking-[0.09em] text-ink-subtle">
                    Ordering
                  </div>
                  <div className="font-mono font-medium text-accent-ink mt-1">Lamport v+L</div>
                </div>
                <div>
                  <div className="font-mono text-[10px] uppercase tracking-[0.09em] text-ink-subtle">
                    Security
                  </div>
                  <div className="font-mono font-medium text-ink mt-1">JWT + RBAC</div>
                </div>
              </div>
            </div>

            {/* Interactive Hardware-Inspired State Bench Preview */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              aria-label="Sample StateSync state and CRDT preview"
              className="lg:col-span-6 rounded-[10px] bg-elevated border border-line-strong border-t-2 border-t-accent surface-card overflow-hidden"
            >
              <div className="px-4 py-2.5 border-b border-line bg-surface flex flex-wrap items-center justify-between gap-2">
                <div
                  role="tablist"
                  aria-label="Preview view"
                  className="inline-flex items-center p-0.5 rounded-lg bg-recessed border border-line gap-0.5"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={previewTab === 'snapshot'}
                    onClick={() => setPreviewTab('snapshot')}
                    className={`min-h-[28px] px-3 rounded-md font-mono text-[11px] font-medium transition-colors duration-150 ${
                      previewTab === 'snapshot'
                        ? 'bg-elevated text-ink border border-line-strong'
                        : 'text-ink-muted hover:text-ink border border-transparent'
                    }`}
                  >
                    Snapshot
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={previewTab === 'crdt'}
                    onClick={() => setPreviewTab('crdt')}
                    className={`min-h-[28px] px-3 rounded-md font-mono text-[11px] font-medium transition-colors duration-150 ${
                      previewTab === 'crdt'
                        ? 'bg-elevated text-ink border border-line-strong'
                        : 'text-ink-muted hover:text-ink border border-transparent'
                    }`}
                  >
                    CRDT Merge
                  </button>
                </div>
                <span className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-[0.09em] px-2 py-0.5 rounded bg-recessed border border-line text-ink-muted">
                  <span className="w-1.5 h-1.5 rounded-full bg-ok" aria-hidden="true" />
                  <span>Live Telemetry</span>
                </span>
              </div>

              {previewTab === 'snapshot' ? (
                <div className="p-4 space-y-3 text-xs">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-3 rounded-lg bg-recessed border border-line">
                      <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-ink-subtle mb-1">
                        Workflow Stage
                      </div>
                      <div className="font-mono font-semibold text-ink">02 · Add Widgets</div>
                    </div>
                    <div className="p-3 rounded-lg bg-recessed border border-line border-l-2 border-l-copper">
                      <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-ink-subtle mb-1">
                        Lamport Clock
                      </div>
                      <div className="font-mono font-semibold tabular-nums text-accent-ink">
                        v4 · L=14
                      </div>
                    </div>
                  </div>

                  {/* Mini architectural workspace strip */}
                  <div className="p-3 rounded-lg bg-surface border border-line space-y-2">
                    <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.08em] text-ink-subtle">
                      <span>Rehydrated Canvas Frame</span>
                      <span className="text-copper-ink">SEL: w-kpi-mrr</span>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <div className="p-2 rounded bg-elevated border border-copper/75 border-l-2 border-l-copper">
                        <div className="text-[10px] font-mono text-ink-muted">MRR</div>
                        <div className="font-mono text-xs font-semibold text-ink mt-0.5 tabular-nums truncate">
                          $142,850
                        </div>
                      </div>
                      <div className="p-2 rounded bg-elevated border border-line flex items-end justify-between gap-1">
                        <div className="min-w-0">
                          <div className="text-[10px] font-mono text-ink-muted">TREND</div>
                          <div className="font-mono text-xs font-semibold text-ok mt-0.5 tabular-nums">
                            +18.2%
                          </div>
                        </div>
                        <div className="flex items-end gap-0.5 h-5 shrink-0 pb-0.5" aria-hidden="true">
                          <span className="w-1 h-2 rounded-sm bg-accent/55" />
                          <span className="w-1 h-3 rounded-sm bg-accent/80" />
                          <span className="w-1 h-4 rounded-sm bg-accent" />
                        </div>
                      </div>
                      <div className="p-2 rounded bg-elevated border border-line">
                        <div className="text-[10px] font-mono text-ink-muted">VIEWPORT</div>
                        <div className="font-mono text-[11px] font-medium text-accent-ink mt-0.5 tabular-nums whitespace-nowrap">
                          100% · y:48
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-lg bg-recessed border border-line divide-y divide-line">
                    <div className="px-3 py-2 flex items-center justify-between gap-2">
                      <span className="text-ink-muted flex items-center gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-ok shrink-0" aria-hidden="true" />
                        <span>Yjs CRDT + IDB</span>
                      </span>
                      <span className="font-mono text-ok font-medium">Synced</span>
                    </div>
                    <div className="px-3 py-2 flex items-center justify-between gap-2">
                      <span className="text-ink-muted flex items-center gap-2">
                        <Clock className="w-3.5 h-3.5 text-accent-ink shrink-0" aria-hidden="true" />
                        <span>Pending Actions</span>
                      </span>
                      <span className="font-mono tabular-nums text-ink">0 queued (Idempotent)</span>
                    </div>
                    <div className="px-3 py-2 flex items-center justify-between gap-2">
                      <span className="text-ink-muted flex items-center gap-2">
                        <ShieldCheck className="w-3.5 h-3.5 text-copper-ink shrink-0" aria-hidden="true" />
                        <span>Draft Net MRR</span>
                      </span>
                      <span className="font-mono tabular-nums font-semibold text-accent-ink">$32,855</span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-4 space-y-3 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="p-3.5 rounded-lg bg-recessed border border-line-strong border-l-2 border-l-accent space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono font-semibold text-accent-ink">
                          Laptop A
                        </span>
                        <span className="text-[10px] font-mono uppercase text-ok">Online</span>
                      </div>
                      <div className="text-ink-muted">Moved Revenue chart</div>
                      <div className="font-mono text-[11px] text-ink tabular-nums">
                        L=14 · Step: configure
                      </div>
                    </div>
                    <div className="p-3.5 rounded-lg bg-recessed border border-copper/50 border-l-2 border-l-copper space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono font-semibold text-copper-ink">
                          Tablet B
                        </span>
                        <span className="text-[10px] font-mono uppercase text-danger">Offline</span>
                      </div>
                      <div className="text-ink-muted">Added KPI card</div>
                      <div className="font-mono text-[11px] text-ink tabular-nums">
                        1 queued · IDB local
                      </div>
                    </div>
                  </div>
                  <div className="px-3.5 py-2.5 rounded-lg bg-ok/10 border border-ok/35 flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-ok font-medium">
                      On Reconnect
                    </span>
                    <span className="font-mono text-ok font-semibold">
                      Yjs auto-merged · 0 lost edits
                    </span>
                  </div>
                </div>
              )}
            </motion.div>
          </div>
        </section>

        {/* Key Architecture Metrics Hairline Matrix */}
        <section aria-label="Architecture specifications" className="max-w-6xl mx-auto px-4 sm:px-6 pb-12">
          <div className="grid grid-cols-2 lg:grid-cols-4 bg-line gap-px border border-line-strong rounded-[10px] overflow-hidden surface-card">
            {METRICS.map((m) => (
              <div key={m.label} className="p-4 sm:p-5 bg-surface">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-ink-muted">{m.label}</span>
                  <span className="font-mono text-[10px] text-accent-ink">{m.code}</span>
                </div>
                <div className="font-mono text-xl sm:text-2xl font-semibold text-ink tabular-nums mt-2">
                  {m.value}
                </div>
                <div className="text-xs text-ink-subtle mt-1">{m.note}</div>
              </div>
            ))}
          </div>
        </section>

        {/* Architectural Feature Matrix */}
        <section aria-labelledby="features-heading" className="max-w-6xl mx-auto px-4 sm:px-6 pb-12">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-5">
            <div>
              <div className="font-mono text-[11px] uppercase tracking-[0.08em] text-accent-ink mb-1">
                01 / System Capabilities
              </div>
              <h2
                id="features-heading"
                className="font-sans text-xl sm:text-2xl font-semibold tracking-tight text-ink"
              >
                Engineered for{' '}
                <em className="font-serif italic font-normal text-[24px] sm:text-[28px] text-accent-ink">
                  Session Continuity
                </em>
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-ink-muted max-w-md leading-relaxed">
              Full-stack state capture across CRDT documents, XState machines, and RBAC roles.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 bg-line gap-px border border-line-strong rounded-[10px] overflow-hidden surface-card">
            {FEATURES.map((f) => {
              const Icon = f.icon;
              return (
                <article
                  key={f.title}
                  className="group p-5 sm:p-6 bg-surface hover:bg-elevated transition-colors duration-150"
                >
                  <div className="flex items-center justify-between mb-4">
                    <span className="font-mono text-[11px] text-ink-subtle group-hover:text-accent-ink transition-colors duration-150">
                      {f.code}
                    </span>
                    <div className="w-8 h-8 rounded-lg bg-recessed border border-line text-accent-ink flex items-center justify-center">
                      <Icon className="w-4 h-4" aria-hidden="true" />
                    </div>
                  </div>
                  <h3 className="text-sm font-semibold text-ink mb-1.5">{f.title}</h3>
                  <p className="text-[13px] text-ink-muted leading-relaxed">{f.desc}</p>
                </article>
              );
            })}
          </div>
        </section>

        {/* Reconstruction Pipeline */}
        <section aria-labelledby="how-it-works-heading" className="max-w-6xl mx-auto px-4 sm:px-6 pb-12">
          <div className="rounded-[10px] border border-line-strong bg-elevated surface-card overflow-hidden">
            <div className="px-5 py-3.5 border-b border-line bg-surface flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-accent-ink">
                  02 / Reconstruction Pipeline
                </span>
                <h2
                  id="how-it-works-heading"
                  className="font-sans text-base sm:text-lg font-semibold text-ink mt-0.5"
                >
                  How StateSync Works
                </h2>
              </div>
              <span className="font-mono text-[10px] tracking-[0.08em] px-2 py-0.5 rounded bg-recessed border border-line text-ink-subtle">
                3-STAGE DETERMINISTIC FLOW
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 bg-line gap-px">
              {WORKFLOW_STEPS.map((step) => (
                <div key={step.num} className="p-5 sm:p-6 bg-elevated space-y-2.5">
                  <div className="flex items-center gap-2">
                    <span className={`w-5 h-0.5 rounded-full ${step.railClass}`} aria-hidden="true" />
                    <span className={`font-mono text-[11px] font-semibold ${step.codeClass}`}>
                      {step.num}
                    </span>
                  </div>
                  <h3 className="text-sm font-semibold text-ink">{step.title}</h3>
                  <p className="text-[13px] text-ink-muted leading-relaxed">{step.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Closing Instrument CTA */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-16">
          <div className="p-5 sm:p-6 rounded-[10px] bg-elevated border border-line-strong border-t-2 border-t-accent surface-card flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="font-mono text-[11px] uppercase tracking-[0.08em] text-accent-ink mb-1">
                03 / Interactive Workspace
              </div>
              <h2 className="font-sans text-base sm:text-lg font-semibold text-ink">
                Test offline sync, split-screen presence &amp;{' '}
                <em className="font-serif italic font-normal text-xl text-accent-ink">
                  conflict merge
                </em>
              </h2>
              <p className="text-xs sm:text-sm text-ink-muted mt-1">
                Launch the pre-seeded interactive Dashboard Designer in one click.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={onQuickDemo}
                className="min-h-[42px] px-5 rounded-lg bg-accent hover:bg-accent-hover active:scale-[0.98] text-xs sm:text-sm font-semibold text-on-accent flex items-center gap-2 transition-all duration-150"
              >
                <span>Launch Live Demo</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
