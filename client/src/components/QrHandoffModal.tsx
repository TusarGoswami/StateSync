import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { QRCodeSVG } from 'qrcode.react';
import { QrCode, Copy, ExternalLink, X, Check } from 'lucide-react';
import { apiRequest } from '../lib/api';
import type { SessionSnapshotData } from '../store/snapshotStore';

interface Props {
  open: boolean;
  onClose: () => void;
  token: string;
  dashboardId: string;
  deviceName: string;
  snapshot: SessionSnapshotData;
}

export function QrHandoffModal({
  open,
  onClose,
  token,
  dashboardId,
  deviceName,
  snapshot,
}: Props) {
  const [code, setCode] = useState<string | null>(null);
  const [expiresAt, setExpiresAt] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setCode(null);
    setError(null);
    apiRequest<{ code: string; expiresAt: string }>('/api/handoff', {
      method: 'POST',
      token,
      body: JSON.stringify({ dashboardId, deviceName, snapshot }),
    })
      .then((res) => {
        setCode(res.code);
        setExpiresAt(res.expiresAt);
      })
      .catch((err) => setError((err as Error).message));
  }, [open, token, dashboardId, deviceName, snapshot]);

  if (!open) return null;

  const handoffUrl = code ? `${window.location.origin}/?handoff=${code}` : '';

  const handleCopy = async () => {
    if (!handoffUrl) return;
    await navigator.clipboard.writeText(handoffUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4">
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="w-full max-w-sm rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl overflow-hidden"
      >
        <div className="p-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <QrCode className="w-4 h-4 text-cyan-400" />
            <h3 className="text-sm font-semibold text-white">QR Device Handoff</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 flex flex-col items-center text-center space-y-4">
          {error ? (
            <div className="text-xs text-rose-400">{error}</div>
          ) : !code ? (
            <div className="py-12 text-xs text-slate-400">Generating signed TTL token...</div>
          ) : (
            <>
              <div className="p-4 rounded-2xl bg-white shadow-lg">
                <QRCodeSVG value={handoffUrl} size={180} />
              </div>
              <div className="space-y-1">
                <p className="text-xs text-slate-200 font-medium">
                  Scan to open on Device B already authenticated & resumed
                </p>
                <p className="text-[11px] text-slate-400">
                  Short-lived token expires at{' '}
                  {expiresAt ? new Date(expiresAt).toLocaleTimeString() : '5 min'}
                </p>
              </div>
              <div className="w-full flex gap-2">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="flex-1 py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 flex items-center justify-center gap-1.5"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? 'Copied' : 'Copy Link'}
                </button>
                <a
                  href={handoffUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="py-2 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white flex items-center gap-1.5"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Open
                </a>
              </div>
            </>
          )}
        </div>
      </motion.div>
    </div>
  );
}
