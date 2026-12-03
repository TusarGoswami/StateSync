import { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { QrCode, Copy, ExternalLink, X, Check } from 'lucide-react';
import { ModalDialog } from './ModalDialog';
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
    <ModalDialog
      open={open}
      onClose={onClose}
      closeOnBackdrop
      labelledBy="qr-handoff-title"
      maxWidthClass="max-w-sm"
    >
      <div className="px-4 py-3.5 border-b border-line flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <QrCode className="w-4 h-4 text-accent-ink" aria-hidden="true" />
          <h3 id="qr-handoff-title" className="text-sm font-semibold text-ink">
            QR Device Handoff
          </h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close QR Handoff Modal"
          className="min-w-[32px] min-h-[32px] flex items-center justify-center rounded-lg text-ink-muted hover:text-ink hover:bg-subtle transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      <div className="p-6 flex flex-col items-center text-center space-y-4">
        {error ? (
          <div role="alert" className="font-mono text-xs text-danger">
            {error}
          </div>
        ) : !code ? (
          <div role="status" className="py-12 font-mono text-xs text-ink-muted">
            Generating signed TTL token...
          </div>
        ) : (
          <>
            <div className="p-4 rounded-xl bg-[#FCFBF7] border border-line-strong surface-card">
              <QRCodeSVG value={handoffUrl} size={180} fgColor="#171814" bgColor="#FCFBF7" />
            </div>
            <div className="space-y-1">
              <p className="text-xs text-ink font-medium">
                Scan to open on Device B already authenticated &amp; resumed
              </p>
              <p className="font-mono text-[11px] text-ink-muted">
                Short-lived token expires at{' '}
                {expiresAt ? new Date(expiresAt).toLocaleTimeString() : '5 min'}
              </p>
            </div>
            <div className="w-full flex gap-2">
              <button
                type="button"
                onClick={handleCopy}
                className="flex-1 min-h-[40px] py-2 px-3 rounded-lg bg-surface hover:bg-subtle border border-line hover:border-line-strong text-xs font-medium text-ink flex items-center justify-center gap-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              >
                {copied ? (
                  <Check className="w-3.5 h-3.5 text-ok" aria-hidden="true" />
                ) : (
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>{copied ? 'Copied' : 'Copy Link'}</span>
              </button>
              <a
                href={handoffUrl}
                target="_blank"
                rel="noreferrer"
                className="min-h-[40px] py-2 px-4 rounded-lg bg-accent hover:bg-accent-hover text-xs font-semibold text-on-accent flex items-center gap-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              >
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Open</span>
              </a>
            </div>
          </>
        )}
      </div>
    </ModalDialog>
  );
}
