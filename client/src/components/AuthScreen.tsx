import { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Layers, Laptop, ArrowRight, Sparkles, ArrowLeft, Sun, Moon, AlertCircle } from 'lucide-react';
import { useAuthStore } from '../store/authStore';

interface Props {
  onBack?: () => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
}

export function AuthScreen({ onBack, theme, onToggleTheme }: Props) {
  const { login, register, loading, error, deviceName, clearError } = useAuthStore();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('demo@statesync.dev');
  const [password, setPassword] = useState('demo1234');
  const [name, setName] = useState('');
  const [customDeviceName, setCustomDeviceName] = useState(deviceName);
  const errorSummaryRef = useRef<HTMLDivElement | null>(null);

  const focusErrorSummary = () => {
    requestAnimationFrame(() => errorSummaryRef.current?.focus());
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (mode === 'login') {
        await login(email, password, customDeviceName);
      } else {
        await register(email, password, name || 'New User', customDeviceName);
      }
    } catch {
      focusErrorSummary();
    }
  };

  const handleQuickDemo = async () => {
    try {
      await login('demo@statesync.dev', 'demo1234', customDeviceName);
    } catch {
      focusErrorSummary();
    }
  };

  return (
    <div className="min-h-screen bg-app text-ink flex items-center justify-center p-4 transition-colors duration-150">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-[420px] bg-elevated border border-line-strong border-t-2 border-t-accent rounded-xl p-6 sm:p-7 surface-card modal-shadow"
      >
        <div className="flex items-center justify-between gap-2 mb-5">
          {onBack ? (
            <button
              type="button"
              onClick={onBack}
              className="min-h-[32px] inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink px-2.5 py-1 rounded-lg bg-surface border border-line hover:border-line-strong transition-colors duration-150"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Back</span>
            </button>
          ) : (
            <span />
          )}
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            className="min-h-[32px] min-w-[32px] p-1.5 rounded-lg border border-line bg-surface text-ink-muted hover:text-ink hover:border-line-strong flex items-center justify-center transition-colors duration-150"
          >
            {theme === 'dark' ? (
              <Sun className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <Moon className="w-3.5 h-3.5" aria-hidden="true" />
            )}
          </button>
        </div>

        <div className="flex items-center gap-3 pb-5 border-b border-line mb-5">
          <div className="w-8 h-8 rounded-md bg-accent text-on-accent flex items-center justify-center shrink-0">
            <Layers className="w-4 h-4" aria-hidden="true" />
          </div>
          <div>
            <h1 className="font-sans text-base font-semibold tracking-tight text-ink">
              StateSync
            </h1>
            <p className="font-mono text-[11px] text-ink-muted">
              Exact cross-device state reconstruction
            </p>
          </div>
        </div>

        <div
          role="tablist"
          aria-label="Authentication mode"
          className="grid grid-cols-2 gap-1 p-1 bg-recessed rounded-lg border border-line mb-5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            onClick={() => {
              setMode('login');
              clearError();
            }}
            className={`min-h-[34px] text-xs font-medium rounded-md transition-colors duration-150 ${
              mode === 'login'
                ? 'bg-elevated border border-line-strong text-ink surface-card'
                : 'text-ink-muted hover:text-ink border border-transparent'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'register'}
            onClick={() => {
              setMode('register');
              clearError();
            }}
            className={`min-h-[34px] text-xs font-medium rounded-md transition-colors duration-150 ${
              mode === 'register'
                ? 'bg-elevated border border-line-strong text-ink surface-card'
                : 'text-ink-muted hover:text-ink border border-transparent'
            }`}
          >
            Register
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div
              ref={errorSummaryRef}
              role="alert"
              tabIndex={-1}
              className="p-3 rounded-lg bg-danger/10 border border-danger/40 text-danger text-xs flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          {mode === 'register' && (
            <div>
              <label
                htmlFor="auth-name"
                className="block font-mono text-[11px] uppercase tracking-[0.06em] text-ink-muted mb-1.5"
              >
                Full Name
              </label>
              <input
                id="auth-name"
                type="text"
                required
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Alex Rivera"
                className="w-full px-3 py-2 rounded-lg bg-recessed border border-line text-sm text-ink placeholder:text-ink-subtle focus:outline-none focus:border-accent-ink transition-colors duration-150"
              />
            </div>
          )}

          <div>
            <label
              htmlFor="auth-email"
              className="block font-mono text-[11px] uppercase tracking-[0.06em] text-ink-muted mb-1.5"
            >
              Email
            </label>
            <input
              id="auth-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="demo@statesync.dev"
              className="w-full px-3 py-2 rounded-lg bg-recessed border border-line font-mono text-sm text-ink placeholder:text-ink-subtle focus:outline-none focus:border-accent-ink transition-colors duration-150"
            />
          </div>

          <div>
            <label
              htmlFor="auth-password"
              className="block font-mono text-[11px] uppercase tracking-[0.06em] text-ink-muted mb-1.5"
            >
              Password
            </label>
            <input
              id="auth-password"
              type="password"
              required
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3 py-2 rounded-lg bg-recessed border border-line font-mono text-sm text-ink placeholder:text-ink-subtle focus:outline-none focus:border-accent-ink transition-colors duration-150"
            />
          </div>

          <div>
            <label
              htmlFor="auth-device-name"
              className="font-mono text-[11px] uppercase tracking-[0.06em] text-ink-muted mb-1.5 flex items-center gap-1.5"
            >
              <Laptop className="w-3.5 h-3.5 text-accent-ink" aria-hidden="true" />
              <span>Device Name</span>
            </label>
            <input
              id="auth-device-name"
              type="text"
              value={customDeviceName}
              onChange={(e) => setCustomDeviceName(e.target.value)}
              placeholder="Laptop A"
              className="w-full px-3 py-2 rounded-lg bg-recessed border border-line font-mono text-sm text-ink placeholder:text-ink-subtle focus:outline-none focus:border-accent-ink transition-colors duration-150"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full min-h-[42px] py-2.5 px-4 rounded-lg bg-accent hover:bg-accent-hover active:scale-[0.98] disabled:opacity-50 text-xs sm:text-sm font-semibold text-on-accent flex items-center justify-center gap-2 transition-all duration-150"
          >
            <span>{loading ? 'Connecting...' : mode === 'login' ? 'Sign In' : 'Create Account'}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </form>

        <div className="mt-5 pt-5 border-t border-line">
          <button
            type="button"
            onClick={handleQuickDemo}
            disabled={loading}
            className="w-full min-h-[40px] py-2 px-4 rounded-lg bg-surface hover:bg-subtle active:translate-y-px border border-line hover:border-line-strong text-xs font-mono font-medium text-ink flex items-center justify-center gap-2 transition-all duration-150"
          >
            <Sparkles className="w-3.5 h-3.5 text-accent-ink" aria-hidden="true" />
            <span>Quick Demo Login (demo@statesync.dev)</span>
          </button>
        </div>
      </motion.div>
    </div>
  );
}
