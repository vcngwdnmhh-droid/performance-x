import { useEffect, useId, useRef, type ReactNode } from 'react';
import { IconButton } from './Button';

/**
 * Accessible modal dialog based on the native <dialog> element
 * (focus trap, Escape and backdrop handling come from the browser).
 * On phones it opens as a bottom sheet.
 */
export function Dialog({ open, onClose, title, children, footer }: { open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) el.showModal?.();
    if (!open && el.open) el.close?.();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      className="px-dialog m-0 mt-auto max-h-[88dvh] w-full max-w-none rounded-t-3xl border border-line-strong bg-surface p-0 text-text backdrop:bg-black/70 backdrop:backdrop-blur-sm sm:m-auto sm:max-w-lg sm:rounded-3xl"
    >
      {open && (
        <div className="flex max-h-[88dvh] flex-col">
          <header className="flex shrink-0 items-center gap-3 border-b border-line px-5 py-3">
            <h2 id={titleId} className="px-display flex-1 text-xl">
              {title}
            </h2>
            <IconButton icon="close" label="Schließen" onClick={onClose} />
          </header>
          {/* min-h-0: lets the body shrink and scroll so the footer buttons always stay visible on phones. */}
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-4">{children}</div>
          {footer && <footer className="flex shrink-0 flex-wrap justify-end gap-2 border-t border-line px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">{footer}</footer>}
        </div>
      )}
    </dialog>
  );
}
