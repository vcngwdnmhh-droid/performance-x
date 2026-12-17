import { useRegisterSW } from 'virtual:pwa-register/react';
import { Button } from '@/ui/Button';
import { Icon } from '@/ui/Icon';

/**
 * Service-worker lifecycle UI. Updates are only activated after the user
 * confirms – an update never interrupts the app silently.
 */
export function UpdatePrompt() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    offlineReady: [offlineReady, setOfflineReady],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisterError(error: unknown) {
      console.error('Service Worker konnte nicht registriert werden', error);
    },
  });

  if (!needRefresh && !offlineReady) return null;

  return (
    <div className="px-rise fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+88px)] z-40 mx-auto max-w-md lg:bottom-6 lg:left-auto lg:right-6 lg:mx-0" role="dialog" aria-live="polite" aria-label={needRefresh ? 'Update verfügbar' : 'Offline bereit'}>
      <div className="px-card flex flex-col gap-3 p-4">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 text-accent-2">
            <Icon name={needRefresh ? 'download' : 'wifiOff'} size={20} />
          </span>
          <div className="text-sm">
            <p className="font-semibold">{needRefresh ? 'Neue Version verfügbar' : 'Offline bereit'}</p>
            <p className="text-muted">
              {needRefresh
                ? 'Deine Daten bleiben erhalten. Aktualisiere, wenn gerade kein Training läuft.'
                : 'PERFORMANCE X ist jetzt auf diesem Gerät gespeichert und startet auch ohne Internet.'}
            </p>
          </div>
        </div>
        <div className="flex justify-end gap-2">
          <Button
            variant="ghost"
            onClick={() => {
              setNeedRefresh(false);
              setOfflineReady(false);
            }}
          >
            {needRefresh ? 'Später' : 'OK'}
          </Button>
          {needRefresh && (
            <Button icon="download" onClick={() => void updateServiceWorker(true)}>
              Jetzt aktualisieren
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
