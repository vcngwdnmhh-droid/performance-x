import { useRef, useState } from 'react';
import { backupFileName, createBackup } from '@/db/backup';
import { applyBackup, BackupError, readBackupFile, type BackupAnalysis, type RestoreMode } from '@/db/restore';
import { Button } from '@/ui/Button';
import { Badge, Card, CardHeader } from '@/ui/Card';
import { Dialog } from '@/ui/Dialog';
import { Segmented } from '@/ui/Form';
import { useToast } from '@/ui/Toast';

const CHANNEL: Record<string, string> = { development: 'Development', testing: 'Testing', stable: 'Stable' };

export function downloadJson(name: string, content: string) {
  const url = URL.createObjectURL(new Blob([content], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Restore a JSON backup with preview and explicit choice (V10 feature, pulled forward). */
export function RestoreCard() {
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [analysis, setAnalysis] = useState<BackupAnalysis | null>(null);
  const [mode, setMode] = useState<RestoreMode>('merge');
  const [safety, setSafety] = useState<'none' | 'saved' | 'skip'>('none');
  const [busy, setBusy] = useState(false);

  const pick = async (f: File | undefined) => {
    if (!f) return;
    try {
      setAnalysis(await readBackupFile(f));
      setMode('merge');
      setSafety('none');
    } catch (e) {
      toast(e instanceof BackupError ? e.message : 'Die Datei konnte nicht gelesen werden.', 'error');
    }
  };

  const saveSafety = async () => {
    const now = new Date();
    downloadJson(backupFileName(now).replace('.json', '-vor-wiederherstellung.json'), JSON.stringify(await createBackup(now), null, 2));
    setSafety('saved');
  };

  const apply = async () => {
    if (!analysis) return;
    setBusy(true);
    try {
      const r = await applyBackup(analysis, mode);
      toast(mode === 'replace' ? `Backup eingespielt (${r.added} Einträge).` : `${r.added} Einträge ergänzt, ${r.skippedExisting} schon vorhanden.`, 'success');
      // Reload so every screen starts from the restored data.
      setTimeout(() => window.location.reload(), 600);
    } catch {
      toast('Wiederherstellung fehlgeschlagen – es wurde nichts verändert.', 'error');
      setBusy(false);
    }
  };

  const nonEmpty = analysis?.tables.filter((t) => t.rows.length || t.invalid) ?? [];
  const invalid = analysis?.tables.reduce((n, t) => n + t.invalid, 0) ?? 0;
  const hasProfile = (analysis?.tables.find((t) => t.name === 'profiles')?.rows.length ?? 0) > 0;
  const canApply = !busy && (mode === 'merge' || safety !== 'none');

  return (
    <Card>
      <CardHeader icon="upload" title="Backup einspielen" />
      <p className="text-sm text-muted">Stellt Daten aus einer Backup-Datei wieder her – z. B. nach einem Gerätewechsel oder beim Wechsel zur Stable-Version. Du siehst vorher genau, was übernommen wird.</p>
      <input ref={fileRef} type="file" accept="application/json,.json" className="sr-only" aria-label="Backup-Datei auswählen" onChange={(e) => void pick(e.target.files?.[0]).finally(() => (e.target.value = ''))} />
      <Button variant="secondary" className="mt-4" icon="upload" onClick={() => fileRef.current?.click()}>
        Backup-Datei auswählen
      </Button>
      {analysis && (
        <Dialog
          open
          onClose={() => !busy && setAnalysis(null)}
          title="Backup prüfen"
          footer={
            <>
              <Button variant="ghost" disabled={busy} onClick={() => setAnalysis(null)}>
                Abbrechen
              </Button>
              <Button variant={mode === 'replace' ? 'danger' : 'primary'} icon="check" disabled={!canApply} onClick={() => void apply()}>
                {mode === 'replace' ? 'Daten ersetzen' : 'Ergänzen'}
              </Button>
            </>
          }
        >
          <div className="flex flex-col gap-4 text-sm">
            <p className="text-muted">
              Erstellt {analysis.exportedAt ? new Date(analysis.exportedAt).toLocaleString('de-DE') : '–'} · App {analysis.appVersion} · Kanal {CHANNEL[analysis.channel] ?? analysis.channel}
            </p>
            <ul className="flex flex-col gap-1">
              {nonEmpty.map((t) => (
                <li key={t.name} className="flex items-center justify-between gap-2 rounded-xl bg-bg/40 px-3 py-2">
                  <span>{t.label}</span>
                  <span className="flex items-center gap-2 tabular-nums">
                    {t.rows.length}
                    {t.invalid > 0 && <Badge tone="warning">{t.invalid} fehlerhaft</Badge>}
                  </span>
                </li>
              ))}
              {nonEmpty.length === 0 && <li className="text-faint">Die Datei enthält keine Daten.</li>}
            </ul>
            {invalid > 0 && <p className="text-xs text-warning">Fehlerhafte Einträge werden nicht übernommen.</p>}
            {analysis.mediaSkipped > 0 && <p className="text-xs text-faint">{analysis.mediaSkipped} Fotos/Videos sind nicht im Backup enthalten (nur ihre Namen) und werden nicht übertragen.</p>}
            {!hasProfile && <p className="text-xs text-warning">Kein Profil im Backup.</p>}
            <Segmented
              label="Art"
              options={[
                { id: 'merge', label: 'Ergänzen' },
                { id: 'replace', label: 'Ersetzen' },
              ]}
              value={mode}
              onChange={setMode}
            />
            {mode === 'merge' ? (
              <p className="text-xs text-muted">Fügt nur hinzu, was hier noch fehlt. Nichts auf diesem Gerät wird überschrieben; dein Profil und deine Einstellungen bleiben.</p>
            ) : (
              <div className="flex flex-col gap-2 rounded-xl border border-danger/40 bg-danger/10 p-3">
                <p className="text-xs">Ersetzt alle Daten auf diesem Gerät durch das Backup. Sichere vorher den aktuellen Stand, falls du ihn noch brauchst.</p>
                <Button variant="secondary" icon="download" onClick={() => void saveSafety()}>
                  {safety === 'saved' ? 'Aktueller Stand gesichert ✓' : 'Aktuellen Stand vorher sichern'}
                </Button>
                <label className="flex min-h-11 items-center gap-2 text-xs">
                  <input type="checkbox" className="size-5" checked={safety === 'skip'} disabled={safety === 'saved'} onChange={(e) => setSafety(e.target.checked ? 'skip' : 'none')} />
                  Nicht nötig – auf diesem Gerät ist nichts, was ich behalten will
                </label>
              </div>
            )}
          </div>
        </Dialog>
      )}
    </Card>
  );
}
