import { useEffect, useState } from 'react';
import { backupFileName, createBackup, deleteAllData } from '@/db/backup';
import { formatBytes, getStorageStatus, requestPersistentStorage, type StorageStatus } from '@/db/storage';
import { Button } from '@/ui/Button';
import { Badge, Card, CardHeader } from '@/ui/Card';
import { TextField } from '@/ui/Form';
import { Icon } from '@/ui/Icon';
import { PageHeader } from '@/ui/PageHeader';
import { useToast } from '@/ui/Toast';

const CONFIRM_WORD = 'LÖSCHEN';

function download(name: string, content: string) {
  const url = URL.createObjectURL(new Blob([content], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function DataPage() {
  const toast = useToast();
  const [status, setStatus] = useState<StorageStatus | null>(null);
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void getStorageStatus().then(setStatus);
  }, []);

  const exportJson = async () => {
    setBusy(true);
    try {
      const now = new Date();
      const backup = await createBackup(now);
      download(backupFileName(now), JSON.stringify(backup, null, 2));
      toast('Backup erstellt.', 'success');
    } catch {
      toast('Export fehlgeschlagen.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const persist = async () => {
    const ok = await requestPersistentStorage();
    toast(ok ? 'Dauerhafte Speicherung aktiv.' : 'Der Browser hat die Anfrage nicht bestätigt.', ok ? 'success' : 'info');
    setStatus(await getStorageStatus());
  };

  const reset = async () => {
    setBusy(true);
    try {
      await deleteAllData();
      window.location.hash = '#/';
      window.location.reload();
    } catch {
      toast('Zurücksetzen fehlgeschlagen.', 'error');
      setBusy(false);
    }
  };

  return (
    <div>
      <PageHeader eyebrow="Einstellungen" title="Daten & Speicher">
        Alle Daten liegen ausschließlich lokal in diesem Browser. Es gibt keine automatische Cloud-Synchronisierung.
      </PageHeader>
      <div className="grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader icon="shield" title="Speicherstatus" />
          <dl className="grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-xl bg-bg/40 p-3">
              <dt className="text-xs text-faint">Dauerhaft gespeichert</dt>
              <dd className="mt-1">
                {status === null ? '…' : status.persisted === null ? 'unbekannt' : status.persisted ? <Badge tone="success">Ja</Badge> : <Badge tone="warning">Nein</Badge>}
              </dd>
            </div>
            <div className="rounded-xl bg-bg/40 p-3">
              <dt className="text-xs text-faint">Belegt / verfügbar</dt>
              <dd className="mt-1">
                {formatBytes(status?.usageBytes ?? null)} / {formatBytes(status?.quotaBytes ?? null)}
              </dd>
            </div>
          </dl>
          {status?.persisted === false && (
            <Button variant="secondary" className="mt-4" icon="lock" onClick={() => void persist()}>
              Dauerhafte Speicherung anfragen
            </Button>
          )}
          <p className="mt-4 flex gap-2 text-xs text-faint">
            <Icon name="info" size={16} className="shrink-0" />
            iOS kann Daten von Web-Apps unter Umständen entfernen (z. B. bei Speichermangel oder langer Nichtnutzung im Browser). Erstelle deshalb regelmäßig ein Backup. iPhone und PC synchronisieren sich nicht automatisch – übertrage Daten per Backup-Datei.
          </p>
        </Card>
        <Card>
          <CardHeader icon="download" title="Backup exportieren" />
          <p className="text-sm text-muted">Exportiert alle lokalen Daten als versionierte JSON-Datei – inklusive Trainings, Pläne und eigener Übungen. Fotos und Videos eigener Übungen sind nicht enthalten (nur ihre Namen); ein vollständiger Export mit Medien folgt mit V10. Die Wiederherstellung mit Vorschau, Validierung und Duplikaterkennung folgt mit V10 – das Format ist bereits darauf ausgelegt.</p>
          <Button className="mt-4" icon="download" onClick={() => void exportJson()} disabled={busy}>
            JSON-Backup herunterladen
          </Button>
        </Card>
        <Card className="xl:col-span-2">
          <CardHeader icon="trash" title="Alle Daten löschen" />
          <p className="text-sm text-muted">
            Löscht Profil, Einstellungen und alle weiteren Daten dieses Kanals unwiderruflich von diesem Gerät. Exportiere vorher ein Backup, wenn du die Daten behalten möchtest.
          </p>
          <form
            className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end"
            onSubmit={(e) => {
              e.preventDefault();
              if (confirm === CONFIRM_WORD) void reset();
            }}
          >
            <div className="flex-1">
              <TextField label={`Zur Bestätigung „${CONFIRM_WORD}“ eingeben`} value={confirm} onChange={setConfirm} />
            </div>
            <Button type="submit" variant="danger" icon="trash" disabled={confirm !== CONFIRM_WORD || busy}>
              Endgültig löschen
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
