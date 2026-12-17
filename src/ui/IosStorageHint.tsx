import { useState } from 'react';
import { currentIosBrowserTab } from '@/core/platform';

/** iPhone: Safari and the Home Screen app store data separately – say so before anything is entered. */
export function IosStorageHint({ className = '' }: { className?: string }) {
  const [show] = useState(currentIosBrowserTab);
  if (!show) return null;
  return (
    <div role="note" className={`rounded-2xl border border-warning/40 bg-warning/10 p-4 text-left text-sm ${className}`}>
      <p className="font-semibold">Wichtig auf dem iPhone</p>
      <p className="mt-1 text-muted">
        Du nutzt PERFORMANCE X gerade in Safari. Safari und die App auf dem Home-Bildschirm speichern <strong className="text-text">getrennt</strong>. Füge die App zuerst über <strong className="text-text">Teilen → Zum Home-Bildschirm</strong> hinzu und öffne sie dann immer über das Symbol – dort bleiben deine Daten dauerhaft.
      </p>
    </div>
  );
}
