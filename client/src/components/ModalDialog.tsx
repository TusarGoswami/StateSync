import { useEffect, useRef, type ReactNode } from 'react';
import { motion } from 'framer-motion';

interface ModalDialogProps {
  open?: boolean;
  onClose?: () => void;
  labelledBy: string;
  describedBy?: string;
  closeOnBackdrop?: boolean;
  alignTop?: boolean;
  maxWidthClass?: string;
  panelClassName?: string;
  children: ReactNode;
}

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Accessible modal dialog container that moves focus inside on open,
 * traps Tab/Shift+Tab, handles Escape, and restores opener focus on close.
 */
export function ModalDialog({
  open = true,
  onClose,
  labelledBy,
  describedBy,
  closeOnBackdrop = false,
  alignTop = false,
  maxWidthClass = 'max-w-lg',
  panelClassName = 'border-line-strong',
  children,
}: ModalDialogProps) {
  const panelRef = useRef<HTMLDivElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    previousFocusRef.current = document.activeElement as HTMLElement | null;

    const panel = panelRef.current;
    if (panel) {
      const focusable = panel.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR);
      const initialTarget = focusable[0] ?? panel;
      requestAnimationFrame(() => initialTarget.focus());
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && onClose) {
        e.preventDefault();
        onClose();
        return;
      }

      if (e.key === 'Tab' && panelRef.current) {
        const focusable = Array.from(
          panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
        ).filter((el) => el.offsetParent !== null || el === document.activeElement);

        if (focusable.length === 0) {
          e.preventDefault();
          panelRef.current.focus();
          return;
        }

        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (!first || !last) return;

        if (e.shiftKey) {
          if (document.activeElement === first || !panelRef.current.contains(document.activeElement)) {
            e.preventDefault();
            last.focus();
          }
        } else if (
          document.activeElement === last ||
          !panelRef.current.contains(document.activeElement)
        ) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      if (previousFocusRef.current && document.contains(previousFocusRef.current)) {
        previousFocusRef.current.focus();
      }
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className={`fixed inset-0 z-50 bg-black/65 flex justify-center p-4 ${
        alignTop ? 'items-start pt-16 sm:pt-20' : 'items-center'
      }`}
      onMouseDown={(e) => {
        if (closeOnBackdrop && onClose && e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <motion.div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        aria-describedby={describedBy}
        tabIndex={-1}
        initial={{ opacity: 0, scale: 0.98, y: alignTop ? -8 : 6 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.98, y: alignTop ? -6 : 4 }}
        transition={{ duration: 0.16, ease: [0.2, 0, 0, 1] }}
        className={`w-full ${maxWidthClass} rounded-xl bg-elevated text-ink border surface-card modal-shadow overflow-hidden focus:outline-none ${panelClassName}`}
      >
        {children}
      </motion.div>
    </div>
  );
}
