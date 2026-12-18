import { useEffect, useRef, useState } from 'react';
import { useHealthImports } from '@/db/healthHooks';
import { commitHealthImport, deleteHealthImport, parseShortcutJson, type CommitResult } from '@/db/healthRepository';
import { HEALTH_CATEGORIES, NOT_IMPORTED, type HealthCategory } from '@/validation/health';
import { Button, IconButton } from '@/ui/Button';
import { Badge, Card, CardHeader } from '@/ui/Card';
import { Dialog } from '@/ui/Dialog';
import { PageHeader } from '@/ui/PageHeader';
import { ProgressBar } from '@/ui/Progress';
import { useToast } from '@/ui/Toast';
import type { ImportOutput } from '../importRun';
import { Loading } from './HealthHome';

type State =
  | { kind: 'idle' }
  | { kind: 'running'; fileName: string; done: number; total: number; phase: 'xml' | 'routes' }
  | { kind: 'preview'; fileName: string; origin: 'apple' | 'shortcut'; result: ImportOutput; ms: number | null }
  | { kind: 'saving' }
  | { kind: 'done'; summary: CommitResult };

const fmtDay = (k: string | null) => (k ? new Date(`${k}T12:00:00`).toLocaleDateString('de-DE') : '–');
const mb = (n: number) => `${(n / 1024 / 1024).toLocaleString('de-DE', { maximumFractionDigits: 0 })} MB`;

export function ImportPage() {
  const toast = useToast();
  const history = useHealthImports();
  const [state, setState] = useState<State>({ kind: 'idle' });
  const [cats, setCats] = useState<HealthCategory[]>(HEALTH_CATEGORIES.map((c) => c.id));
  const [paste, setPaste] = useState('');
  const [delId, setDelId] = useState<string | null>(null);
  const worker = useRef<Worker | null>(null);
  const appleRef = useRef<HTMLInputElement>(null);
  const shortcutRef = useRef<HTMLInputElement>(null);

  useEffect(() => () => worker.current?.terminate(), []);

  const startApple = (file: File | undefined) => {
    if (!file) return;
    worker.current?.terminate();
    const w = new Worker(new URL('../importWorker.ts', import.meta.url), { type: 'module' });
    worker.current = w;
    setState({ kind: 'running', fileName: file.name, done: 0, total: file.size, phase: 'xml' });
    w.onmessage = (e: MessageEvent<{ type: 'progress'; done: number; total: number; phase: 'xml' | 'routes' } | { type: 'done'; result: ImportOutput; ms: number } | { type: 'error'; message: string }>) => {
      const m = e.data;
      if (m.type === 'progress') setState((s) => (s.kind === 'running' ? { ...s, done: m.done, total: m.total, phase: m.phase } : s));
      else if (m.type === 'done') {
        setState({ kind: 'preview', fileName: file.name, origin: 'apple', result: m.result, ms: m.ms });
        w.terminate();
      } else {
        toast(m.message, 'error');
        setState({ kind: 'idle' });
        w.terminate();
      }
    };
    w.onerror = () => {
      toast('Der Import ist abgebrochen (zu wenig Speicher oder Datei beschädigt).', 'error');
      setState({ kind: 'idle' });
      w.terminate();
    };
    w.postMessage({ type: 'start', file });
  };

  const cancel = () => {
    worker.current?.terminate();
    worker.current = null;
    setState({ kind: 'idle' });
    toast('Import abgebrochen – es wurde nichts gespeichert.', 'info');
  };

  const startShortcut = (text: string, fileName: string) => {
    try {
      setState({ kind: 'preview', fileName, origin: 'shortcut', result: parseShortcutJson(text), ms: null });
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Ungültige Datei.', 'error');
    }
  };

  const commit = async () => {
    if (state.kind !== 'preview') return;
    const { result, origin, fileName } = state;
    setState({ kind: 'saving' });
    try {
      const summary = await commitHealthImport(result, cats, { origin, fileName });
      setState({ kind: 'done', summary });
    } catch {
      toast('Speichern fehlgeschlagen – es wurde nichts geändert.', 'error');
      setState({ kind: 'idle' });
    }
  };

  if (!history) return <Loading />;

  return (
    <div>
      <PageHeader eyebrow="Gesundheit" title="Daten importieren">
        Alles wird auf diesem Gerät gelesen und gespeichert – nichts wird hochgeladen. Du entscheidest vor dem Speichern, welche Bereiche übernommen werden.
      </PageHeader>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="min-w-0">
          <CardHeader icon="heart" title="Apple Health" meta="ZIP-Export oder export.xml" />
          <ol className="list-decimal pl-5 text-sm text-muted">
            <li>Health-App öffnen → oben rechts dein Profilbild</li>
            <li>„Alle Gesundheitsdaten exportieren“ → Exportieren (dauert etwas)</li>
            <li>„In Dateien sichern“ → hier „Export auswählen“</li>
          </ol>
          <input ref={appleRef} type="file" accept=".zip,.xml,application/zip,text/xml,application/xml" className="sr-only" aria-label="Apple-Health-Export auswählen" onChange={(e) => {
            startApple(e.target.files?.[0]);
            e.target.value = '';
          }} />
          <Button className="mt-4" icon="upload" disabled={state.kind === 'running' || state.kind === 'saving'} onClick={() => appleRef.current?.click()}>
            Export auswählen
          </Button>
          <details className="mt-4 text-xs text-faint">
            <summary className="min-h-11 cursor-pointer content-center">Was wird bewusst nicht importiert?</summary>
            <ul className="mt-1 list-disc pl-5">
              {NOT_IMPORTED.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </details>
        </Card>
        <Card className="min-w-0">
          <CardHeader icon="bolt" title="Kurzbefehle" meta="Eigener iOS-Kurzbefehl → JSON" />
          <p className="text-sm text-muted">Für regelmäßige kleine Importe ohne großen Export. Datei auswählen oder JSON einfügen.</p>
          <input ref={shortcutRef} type="file" accept=".json,application/json" className="sr-only" aria-label="Kurzbefehl-Datei auswählen" onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void f.text().then((t) => startShortcut(t, f.name));
            e.target.value = '';
          }} />
          <Button variant="secondary" className="mt-3" icon="upload" onClick={() => shortcutRef.current?.click()}>
            Datei auswählen
          </Button>
          <label className="mt-3 flex flex-col gap-1.5 text-sm font-medium">
            oder einfügen
            <textarea value={paste} onChange={(e) => setPaste(e.target.value)} rows={3} placeholder='{"format":"performance-x-health","version":1,"samples":[…]}' className="w-full rounded-2xl border border-line-strong bg-bg/60 px-4 py-3 font-mono text-xs text-text" />
          </label>
          <Button variant="secondary" className="mt-2" disabled={!paste.trim()} onClick={() => startShortcut(paste, 'Zwischenablage')}>
            Eingefügtes prüfen
          </Button>
          <details className="mt-3 text-xs text-faint">
            <summary className="min-h-11 cursor-pointer content-center">Format für eigene Kurzbefehle</summary>
            <p className="mt-1">
              Objekt mit <code>format: "performance-x-health"</code>, <code>version: 1</code> und <code>samples</code>. Jedes Sample: <code>type</code> (steps, distance, restingHr, hrv, heartRate, sleep), <code>start</code>/<code>end</code> als ISO-Zeit mit Zeitzone, <code>value</code> (nicht bei sleep), bei sleep <code>stage</code> (inBed, asleep, core, deep, rem, awake), optional <code>unit</code> und <code>source</code>.
            </p>
          </details>
        </Card>

        {state.kind === 'running' && (
          <Card className="min-w-0 lg:col-span-2">
            <CardHeader icon="history" title="Wird gelesen …" meta={state.fileName} />
            <ProgressBar value={state.total ? state.done / state.total : 0} label={`${state.phase === 'xml' ? 'Daten' : 'Routen'}: ${Math.round((state.done / Math.max(1, state.total)) * 100)} Prozent`} />
            <p className="mt-2 text-sm text-muted" aria-live="polite">
              {state.phase === 'xml' ? `${mb(state.done)} von ${mb(state.total)} gelesen` : `Routen ${state.done} von ${state.total}`} – läuft im Hintergrund, du kannst die App weiter bedienen. Bitte geöffnet lassen.
            </p>
            <Button variant="ghost" className="mt-3" icon="close" onClick={cancel}>
              Abbrechen
            </Button>
          </Card>
        )}
        {state.kind === 'done' && (
          <Card className="min-w-0 lg:col-span-2">
            <CardHeader icon="check" title="Import gespeichert" />
            <p className="text-sm">
              {state.summary.days} Tageswerte, {state.summary.nights} Nächte, {state.summary.workouts} Workouts, {state.summary.routes} Routen.
              {state.summary.keptManual > 0 && ` ${state.summary.keptManual} manuelle Einträge wurden nicht überschrieben.`}
            </p>
            <Button variant="secondary" className="mt-3" onClick={() => setState({ kind: 'idle' })}>
              Fertig
            </Button>
          </Card>
        )}

        <Card className="min-w-0 lg:col-span-2">
          <CardHeader icon="history" title="Importhistorie" />
          {history.length === 0 ? (
            <p className="text-sm text-faint">Noch keine Importe.</p>
          ) : (
            <ul className="flex flex-col gap-2 text-sm">
              {history.map((h) => (
                <li key={h.id} className="rounded-xl bg-bg/40 px-3 py-2">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="font-medium">{new Date(h.importedAt).toLocaleString('de-DE')}</span>
                    <Badge tone="muted">{h.origin === 'apple' ? 'Apple Health' : 'Kurzbefehl'}</Badge>
                    <span className="flex-1" />
                    <IconButton icon="trash" label={`Import vom ${new Date(h.importedAt).toLocaleDateString('de-DE')} entfernen`} onClick={() => setDelId(h.id)} />
                  </div>
                  <p className="mt-1 text-xs break-words text-muted">
                    {fmtDay(h.from)} – {fmtDay(h.to)} · {Object.entries(h.counts).map(([k, v]) => `${HEALTH_CATEGORIES.find((c) => c.id === k)?.label ?? k} ${v}`).join(', ')}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      {state.kind === 'preview' && (
        <Dialog
          open
          onClose={() => setState({ kind: 'idle' })}
          title="Vorschau"
          footer={
            <>
              <Button variant="ghost" onClick={() => setState({ kind: 'idle' })}>
                Verwerfen
              </Button>
              <Button icon="check" disabled={!cats.length} onClick={() => void commit()}>
                Speichern
              </Button>
            </>
          }
        >
          <div className="flex flex-col gap-3 text-sm">
            <p className="text-muted">
              {state.fileName} · Zeitraum {fmtDay(state.result.from)} – {fmtDay(state.result.to)}
              {state.ms !== null ? ` · gelesen in ${Math.max(1, Math.round(state.ms / 1000))} s` : ''}
            </p>
            <fieldset>
              <legend className="mb-1.5 font-medium">Übernehmen</legend>
              <ul className="flex flex-col gap-1">
                {HEALTH_CATEGORIES.map((c) => {
                  const n = c.id === 'sleep' ? state.result.nights.length : c.id === 'workouts' ? state.result.workouts.length : state.result.days.filter((d) => d.metric === c.id).length;
                  return (
                    <li key={c.id}>
                      <label className="flex min-h-11 items-center gap-3 rounded-xl bg-bg/40 px-3">
                        <input type="checkbox" className="size-5" disabled={n === 0} checked={n > 0 && cats.includes(c.id)} onChange={(e) => setCats((l) => (e.target.checked ? [...l, c.id] : l.filter((x) => x !== c.id)))} />
                        <span className="flex-1">{c.label}</span>
                        <span className="text-xs text-muted tabular-nums">{n === 0 ? 'keine Daten' : `${n} ${c.id === 'sleep' ? 'Nächte' : c.id === 'workouts' ? 'Workouts' : 'Tage'}`}</span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            </fieldset>
            {state.result.sources.length > 0 && <p className="text-xs text-faint">Quellen: {state.result.sources.join(', ')}. Bei Schritten/Distanz zählt je Stunde nur die Quelle mit dem höchsten Wert (keine Doppelzählung von Uhr und iPhone).</p>}
            {state.result.ignored > 0 && <p className="text-xs text-faint">{state.result.ignored.toLocaleString('de-DE')} Einträge anderer Arten oder mit ungültigen Werten wurden übersprungen.</p>}
            <p className="text-xs text-faint">Erneutes Importieren ersetzt dieselben Tage – es entstehen keine Duplikate. Manuelle Einträge bleiben unverändert.</p>
          </div>
        </Dialog>
      )}
      {state.kind === 'saving' && <p className="sr-only" aria-live="polite">Wird gespeichert …</p>}
      <Dialog
        open={delId !== null}
        onClose={() => setDelId(null)}
        title="Import entfernen?"
        footer={
          <>
            <Button variant="ghost" onClick={() => setDelId(null)}>
              Abbrechen
            </Button>
            <Button variant="danger" onClick={() => void deleteHealthImport(delId!).then(() => { setDelId(null); toast('Import entfernt.', 'info'); })}>
              Entfernen
            </Button>
          </>
        }
      >
        <p className="text-sm text-muted">Alle Werte, die dieser Import geschrieben hat (und die kein späterer Import ersetzt hat), werden gelöscht. Manuelle Einträge bleiben.</p>
      </Dialog>
    </div>
  );
}
