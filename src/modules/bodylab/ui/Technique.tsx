import { useEffect, useRef, useState } from 'react';
import { deleteTechniqueResult, saveTechniqueResult, useTechniqueResults } from '@/db/bodylabRepository';
import { useSettings } from '@/db/hooks';
import { formatDateTime } from '@/core/dates';
import { useWakeLock } from '@/modules/training/ui/common';
import { TECHNIQUE_EXERCISES, type Rep, type TechniqueExercise } from '@/validation/bodylab';
import { Button, ButtonLink, IconButton } from '@/ui/Button';
import { Badge, Card, CardHeader, EmptyState } from '@/ui/Card';
import { LineChart } from '@/ui/charts';
import { NumberField, Segmented, Stepper, TextField } from '@/ui/Form';
import { PageHeader } from '@/ui/PageHeader';
import { useToast } from '@/ui/Toast';
import { positionHint, summarizeReps, TechniqueAnalyzer, timeAtPhase, type Analysis, type Live } from '../technique/analyzer';
import { createPoseDetector, drawPose, PoseError, type PoseDetector } from '../technique/landmarker';
import { resolveQuality } from './quality';

const labelOf = (e: TechniqueExercise) => TECHNIQUE_EXERCISES.find((x) => x.id === e)?.label ?? e;
const num = (v: number | null, unit: string, digits = 1) => (v === null ? '–' : `${v.toLocaleString('de-DE', { maximumFractionDigits: digits })} ${unit}`);
const fileClass = 'block w-full text-sm text-muted file:mr-3 file:min-h-11 file:rounded-xl file:border-0 file:bg-surface-2 file:px-4 file:font-semibold file:text-text';
export const MAX_VIDEO_SEC = 120;

type Mode = 'camera' | 'video';
const MODES = [
  { id: 'camera', label: 'Kamera' },
  { id: 'video', label: 'Video' },
] as const;

export function TechniquePage() {
  const [exercise, setExercise] = useState<TechniqueExercise>('push-up');
  const [mode, setMode] = useState<Mode>('camera');
  const [result, setResult] = useState<{ analysis: Analysis; source: Mode; key: number } | null>(null);
  const done = (analysis: Analysis, source: Mode) => setResult((r) => ({ analysis, source, key: (r?.key ?? 0) + 1 }));
  return (
    <div>
      <PageHeader eyebrow="Body Lab" title="Techniklabor">
        Zählt Wiederholungen und schätzt Gelenkwinkel aus dem Kamerabild. Alles passiert auf deinem Gerät. Es wird nichts aufgenommen und nichts übertragen.
      </PageHeader>
      <div className="mb-4 flex flex-wrap gap-2">
        <ButtonLink to="/bodylab/technik/vergleich" icon="swap">
          Zwei Videos vergleichen
        </ButtonLink>
      </div>
      <Card className="mb-4 flex flex-col gap-4">
        <div>
          <p className="mb-2 text-sm font-medium text-text/90">Übung</p>
          <Segmented
            label="Übung"
            options={TECHNIQUE_EXERCISES}
            value={exercise}
            onChange={(e) => {
              setExercise(e);
              setResult(null);
            }}
          />
        </div>
        <Segmented label="Quelle" options={MODES} value={mode} onChange={setMode} />
      </Card>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        <div className="min-w-0 lg:col-span-3">{mode === 'camera' ? <CameraAnalysis key={`c-${exercise}`} exercise={exercise} onDone={(a) => done(a, 'camera')} /> : <VideoAnalysis key={`v-${exercise}`} exercise={exercise} onDone={(a) => done(a, 'video')} />}</div>
        <div className="flex min-w-0 flex-col gap-4 lg:col-span-2">
          {result ? (
            <ResultCard key={result.key} analysis={result.analysis} source={result.source} onSaved={() => setResult(null)} />
          ) : (
            <Card>
              <CardHeader icon="info" title="So klappt die Erkennung" />
              <ul className="list-disc space-y-1.5 pl-5 text-sm text-muted">
                <li>Ausgangsposition: {positionHint(exercise)}.</li>
                <li>Handy fest hinstellen, etwa zwei bis drei Meter entfernt und auf Hüfthöhe.</li>
                <li>Helles Licht von vorn, enge Kleidung und freier Hintergrund helfen.</li>
                <li>Nur eine Person im Bild.</li>
              </ul>
              <p className="mt-3 text-xs text-faint">Eine einzelne Kamera kann Winkel nur schätzen, nicht genau messen. Trainiere so, wie es sich gut anfühlt, und hör bei Schmerzen auf.</p>
            </Card>
          )}
          <SavedResults exercise={exercise} />
        </div>
      </div>
    </div>
  );
}

/* ───────────── Live camera ───────────── */

const STATE_TEXT: Record<Live['state'], string> = {
  searching: 'Nicht genug von dir zu sehen',
  position: 'Geh in die Ausgangsposition',
  ready: 'Bereit',
  moving: 'Bewegung läuft',
  holding: 'Halten läuft',
};

/** Overlay that covers exactly the visible video picture. */
function fitCanvas(canvas: HTMLCanvasElement, video: HTMLVideoElement) {
  const w = video.videoWidth;
  const h = video.videoHeight;
  if (w && (canvas.width !== w || canvas.height !== h)) {
    canvas.width = w;
    canvas.height = h;
  }
}

function CameraAnalysis({ exercise, onDone }: { exercise: TechniqueExercise; onDone: (a: Analysis) => void }) {
  const settings = useSettings();
  const [phase, setPhase] = useState<'idle' | 'loading' | 'running'>('idle');
  const [facing, setFacing] = useState<'user' | 'environment'>('user');
  const [error, setError] = useState<string | null>(null);
  const [live, setLive] = useState<Live | null>(null);
  const [fps, setFps] = useState<number | null>(null);
  const video = useRef<HTMLVideoElement>(null);
  const overlay = useRef<HTMLCanvasElement>(null);
  const stopRef = useRef<((report: boolean) => void) | null>(null);
  const wake = useWakeLock(phase === 'running');
  useEffect(() => () => stopRef.current?.(false), []);

  const start = async () => {
    setError(null);
    setLive(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Dieser Browser gibt die Kamera nicht frei. Du kannst stattdessen ein Video auswählen.');
      return;
    }
    setPhase('loading');
    let stream: MediaStream | null = null;
    let detector: PoseDetector | null = null;
    let raf = 0;
    let over = false;
    let analyzer: TechniqueAnalyzer | null = null;
    const stop = (report: boolean) => {
      if (over) return;
      over = true;
      cancelAnimationFrame(raf);
      stream?.getTracks().forEach((t) => t.stop());
      detector?.close();
      if (video.current) video.current.srcObject = null;
      stopRef.current = null;
      if (report) {
        setPhase('idle');
        if (analyzer) onDone(analyzer.result());
      }
    };
    stopRef.current = stop;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: facing }, width: { ideal: 640 }, height: { ideal: 480 } } });
      if (over) return void stream.getTracks().forEach((t) => t.stop());
      detector = await createPoseDetector();
      const el = video.current;
      if (over || !el) {
        detector.close();
        return stop(false);
      }
      el.srcObject = stream;
      await el.play();
    } catch (e) {
      stop(false);
      setPhase('idle');
      setError(e instanceof PoseError ? e.message : e instanceof DOMException && e.name === 'NotAllowedError' ? 'Die Kamera ist nicht erlaubt. Gib sie in den Einstellungen des Handys frei oder wähle ein Video aus.' : 'Es wurde keine nutzbare Kamera gefunden. Du kannst stattdessen ein Video auswählen.');
      return;
    }
    setPhase('running');
    const el = video.current!;
    const pose = detector;
    const t0 = performance.now();
    // "Performance" analyses at most 15 pictures per second to save battery.
    const minStep = resolveQuality(settings.graphics) === 'performance' ? 64 : 30;
    let last = 0;
    let shown = 0;
    const times: number[] = [];
    const loop = () => {
      if (over) return;
      raf = requestAnimationFrame(loop);
      const now = performance.now();
      if (document.hidden || !el.videoWidth || now - last < minStep) return;
      last = now;
      const canvas = overlay.current;
      if (!canvas) return;
      fitCanvas(canvas, el);
      analyzer ??= new TechniqueAnalyzer(exercise, el.videoWidth / el.videoHeight);
      let points;
      try {
        points = pose.detect(el, now);
      } catch {
        stop(true);
        setError('Die Bewegungserkennung ist ausgefallen. Bis dahin Erkanntes steht im Ergebnis.');
        return;
      }
      const l = analyzer.push((now - t0) / 1000, points);
      drawPose(canvas.getContext('2d')!, points, canvas.width, canvas.height);
      times.push(now);
      while (times.length > 2 && now - times[0]! > 2000) times.shift();
      // The picture updates every frame, the numbers four times a second.
      if (now - shown > 250) {
        shown = now;
        setLive(l);
        if (times.length > 5) setFps(Math.round(((times.length - 1) * 1000) / (now - times[0]!)));
      }
    };
    loop();
  };

  const running = phase === 'running';
  const hold = exercise === 'plank';
  return (
    <Card className="min-w-0">
      <div className={`relative overflow-hidden rounded-2xl bg-black ${phase === 'idle' ? 'hidden' : ''}`}>
        <div className={facing === 'user' ? '-scale-x-100' : ''}>
          <video ref={video} muted playsInline className="block w-full" aria-label="Kamerabild" />
          <canvas ref={overlay} className="absolute inset-0 h-full w-full" aria-hidden="true" />
        </div>
        {running && (
          <div className="absolute top-3 left-3 rounded-2xl bg-black/65 px-4 py-2 text-white">
            <p className="px-display text-5xl tabular-nums" data-testid="count">
              {hold ? `${Math.floor(live?.holdSec ?? 0)} s` : (live?.reps ?? 0)}
            </p>
            <p className="text-xs">{hold ? 'gehalten' : 'Wiederholungen'}</p>
          </div>
        )}
      </div>
      {phase === 'loading' && (
        <p className="mt-3 text-sm text-muted" role="status">
          Kamera und Erkennung werden vorbereitet …
        </p>
      )}
      {running && (
        <div className="mt-3 text-sm">
          <p className="font-medium" role="status">
            {live ? STATE_TEXT[live.state] : 'Suche nach dir …'}
          </p>
          <p className="mt-1 text-xs text-muted">
            {live?.angle !== null && live?.angle !== undefined ? `${hold ? 'Körperlinie' : exercise === 'squat' || exercise === 'lunge' ? 'Knie' : 'Ellenbogen'} geschätzt ${Math.round(live.angle)}° · ` : ''}
            Erkennung: {quality(live?.metrics?.quality ?? null)}
            {fps !== null ? ` · ${fps} Bilder/s` : ''}
            {wake === 'active' ? ' · Bildschirm bleibt an' : ''}
          </p>
        </div>
      )}
      {error && (
        <p className="mb-3 rounded-xl bg-warning/10 p-3 text-sm" role="alert">
          {error}
        </p>
      )}
      <div className={`flex flex-col gap-3 ${phase === 'idle' ? '' : 'mt-4'}`}>
        {phase === 'idle' ? (
          <>
            <Segmented
              label="Welche Kamera"
              options={[
                { id: 'user', label: 'Vorderkamera' },
                { id: 'environment', label: 'Rückkamera' },
              ]}
              value={facing}
              onChange={setFacing}
            />
            <Button icon="play" onClick={() => void start()}>
              Kamera starten
            </Button>
            <p className="text-xs text-faint">Beim ersten Mal lädt die App einmalig etwa 15 MB für die Erkennung von ihrer eigenen Adresse. Danach geht es auch offline.</p>
          </>
        ) : (
          <Button
            variant={running ? 'primary' : 'secondary'}
            icon="check"
            onClick={() => {
              if (running) stopRef.current?.(true);
              else {
                stopRef.current?.(false);
                setPhase('idle');
              }
            }}
          >
            {running ? 'Beenden und auswerten' : 'Abbrechen'}
          </Button>
        )}
      </div>
    </Card>
  );
}

const quality = (q: number | null) => (q === null ? 'keine' : q >= 0.65 ? 'gut' : q >= 0.5 ? 'unsicher' : 'zu schlecht');

/* ───────────── Imported video ───────────── */

/** Steps through a video and analyses every 1/15 s. Works faster or slower than real time, but never skips. */
export async function analyzeVideo(video: HTMLVideoElement, exercise: TechniqueExercise, onProgress: (share: number) => void, signal: AbortSignal): Promise<Analysis> {
  if (!video.videoWidth) throw new PoseError('Das Video kann hier nicht abgespielt werden.');
  if (!Number.isFinite(video.duration)) {
    // Some recorders write no length; jumping to the end makes the browser find it.
    await new Promise<void>((resolve) => {
      const done = () => {
        if (!Number.isFinite(video.duration)) return;
        clearTimeout(timer);
        video.removeEventListener('durationchange', done);
        resolve();
      };
      const timer = setTimeout(() => {
        video.removeEventListener('durationchange', done);
        resolve();
      }, 5000);
      video.addEventListener('durationchange', done);
      video.currentTime = 1e7;
    });
  }
  if (!Number.isFinite(video.duration) || video.duration > MAX_VIDEO_SEC) throw new PoseError(`Das Video ist zu lang. Höchstens ${MAX_VIDEO_SEC / 60} Minuten – kürze es vorher in der Fotos-App.`);
  const detector = await createPoseDetector();
  try {
    const a = new TechniqueAnalyzer(exercise, video.videoWidth / video.videoHeight);
    const step = 1 / 15;
    const seek = (t: number) =>
      new Promise<void>((resolve, reject) => {
        const ok = () => {
          clearTimeout(timer);
          resolve();
        };
        const timer = setTimeout(() => {
          video.removeEventListener('seeked', ok);
          reject(new PoseError('Das Video ließ sich nicht Bild für Bild lesen.'));
        }, 8000);
        video.addEventListener('seeked', ok, { once: true });
        video.currentTime = t;
      });
    for (let t = 0; t < video.duration; t += step) {
      if (signal.aborted) throw new DOMException('Abgebrochen', 'AbortError');
      await seek(Math.min(t + 0.001, video.duration));
      a.push(t, detector.detect(video, t * 1000));
      onProgress(t / video.duration);
      // Let the page breathe: progress and the cancel button stay usable.
      await new Promise((r) => setTimeout(r, 0));
    }
    return a.result();
  } finally {
    detector.close();
    video.currentTime = 0;
  }
}

/** Object URL of a chosen file; the file itself stays on the device. */
function useVideoUrl(): [string | null, (f: File | null) => void] {
  const [url, setUrl] = useState<string | null>(null);
  const current = useRef<string | null>(null);
  useEffect(
    () => () => {
      if (current.current) URL.revokeObjectURL(current.current);
    },
    [],
  );
  return [
    url,
    (f) => {
      if (current.current) URL.revokeObjectURL(current.current);
      current.current = f ? URL.createObjectURL(f) : null;
      setUrl(current.current);
    },
  ];
}

const RATES = [
  { id: '0.25', label: '¼×' },
  { id: '0.5', label: '½×' },
  { id: '1', label: '1×' },
] as const;

function VideoAnalysis({ exercise, onDone }: { exercise: TechniqueExercise; onDone: (a: Analysis) => void }) {
  const [url, setFile] = useVideoUrl();
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [rate, setRate] = useState<(typeof RATES)[number]['id']>('1');
  const video = useRef<HTMLVideoElement>(null);
  const ctrl = useRef<AbortController | null>(null);
  useEffect(() => () => ctrl.current?.abort(), []);
  useEffect(() => {
    if (video.current) video.current.playbackRate = Number(rate);
  }, [rate, url]);
  const run = async () => {
    const el = video.current;
    if (!el) return;
    const c = new AbortController();
    ctrl.current = c;
    setError(null);
    setProgress(0);
    el.pause();
    try {
      const a = await analyzeVideo(el, exercise, setProgress, c.signal);
      if (!c.signal.aborted) onDone(a);
    } catch (e) {
      if (!c.signal.aborted) setError(e instanceof PoseError ? e.message : 'Das Video konnte nicht ausgewertet werden.');
    } finally {
      if (ctrl.current === c) setProgress(null);
    }
  };
  return (
    <Card className="flex min-w-0 flex-col gap-4">
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        Eigenes Video auswählen
        <input
          type="file"
          accept="video/*"
          className={fileClass}
          disabled={progress !== null}
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (f) {
              setError(null);
              setFile(f);
            }
          }}
        />
      </label>
      {url ? (
        <>
          <video ref={video} src={url} controls muted playsInline preload="auto" className="max-h-[60dvh] w-full rounded-2xl bg-black" aria-label="Dein Video" onError={() => setError('Dieses Videoformat wird hier nicht unterstützt.')} />
          <div>
            <p className="mb-2 text-sm font-medium text-text/90">Abspieltempo</p>
            <Segmented label="Abspieltempo" options={RATES} value={rate} onChange={setRate} />
          </div>
          {progress === null ? (
            <Button icon="target" onClick={() => void run()}>
              Video auswerten
            </Button>
          ) : (
            <div>
              <p className="text-sm" role="status">
                {progress > 0 ? `Auswertung: ${Math.round(progress * 100)} %` : 'Erkennung wird vorbereitet …'}
              </p>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-2" aria-hidden="true">
                <div className="h-full bg-accent" style={{ width: `${progress * 100}%` }} />
              </div>
              <Button
                variant="ghost"
                className="mt-2"
                onClick={() => {
                  ctrl.current?.abort();
                  setProgress(null);
                }}
              >
                Abbrechen
              </Button>
            </div>
          )}
        </>
      ) : (
        <p className="text-sm text-muted">Höchstens zwei Minuten. Das Video bleibt auf deinem Gerät und wird von der App nicht gespeichert.</p>
      )}
      {error && (
        <p className="rounded-xl bg-warning/10 p-3 text-sm" role="alert">
          {error}
        </p>
      )}
    </Card>
  );
}

/* ───────────── Result, correction, history ───────────── */

function ResultCard({ analysis, source, onSaved }: { analysis: Analysis; source: Mode; onSaved: () => void }) {
  const toast = useToast();
  const hold = analysis.exercise === 'plank';
  const [reps, setReps] = useState(analysis.reps.length);
  const [holdSec, setHoldSec] = useState<number | null>(analysis.holdSec || null);
  const [list, setList] = useState<Rep[]>(analysis.reps);
  const [note, setNote] = useState('');
  const s = summarizeReps(list);
  const curve = analysis.curve.flatMap((p) => (p.angle === null ? [] : [{ x: p.t, y: p.angle }]));
  const save = async () => {
    try {
      await saveTechniqueResult({
        exercise: analysis.exercise,
        source,
        autoReps: hold ? null : analysis.reps.length,
        autoHoldSec: hold ? analysis.holdSec : null,
        reps: hold ? null : reps,
        holdSec: hold ? holdSec : null,
        detail: list,
        quality: analysis.quality,
        note: note.trim(),
      });
      toast('Analyse gespeichert. Nur Zahlen, kein Bild.', 'success');
      onSaved();
    } catch {
      toast('Speichern fehlgeschlagen.', 'error');
    }
  };
  return (
    <Card className="min-w-0">
      <CardHeader icon="analysis" title="Auswertung" meta={`${labelOf(analysis.exercise)} · Erkennung ${quality(analysis.quality)}`} />
      <ul className="mb-4 flex flex-col gap-2 text-sm">
        {analysis.hints.map((h) => (
          <li key={h.text} className={`rounded-xl p-3 ${h.kind === 'quality' ? 'bg-warning/10' : 'bg-bg/40'}`}>
            {h.text}
          </li>
        ))}
      </ul>
      {hold ? (
        <NumberField label="Haltezeit (korrigierbar)" unit="s" value={holdSec} min={0} max={3600} decimals={1} onChange={setHoldSec} hint={`Erkannt: ${num(analysis.holdSec, 's')}`} />
      ) : (
        <Stepper label="Wiederholungen (korrigierbar)" value={reps} min={0} max={1000} onChange={setReps} />
      )}
      {!hold && <p className="mt-1 text-xs text-faint">Automatisch erkannt: {analysis.reps.length}</p>}
      {!hold && list.length > 0 && (
        <>
          <dl className="mt-4 grid grid-cols-2 gap-2 text-sm">
            {(
              [
                ['Ø Absenken', num(s.downSec, 's')],
                ['Ø Hochkommen', num(s.upSec, 's')],
                ['Bewegungsumfang', num(s.range, '°', 0)],
                ['Kleinster Winkel', num(s.minAngle, '°', 0)],
                ['Tempo aufwärts', num(s.speedUp, '°/s', 0)],
              ] as const
            ).map(([k, v]) => (
              <div key={k} className="min-w-0 rounded-xl bg-bg/40 p-3">
                <dt className="text-[0.7rem] text-faint">{k}</dt>
                <dd className="mt-1 font-semibold">{v}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-1 text-xs text-faint">Alle Winkel sind Schätzungen aus einem Kamerabild.</p>
          <details className="mt-4 text-sm">
            <summary className="flex min-h-11 cursor-pointer items-center font-medium">Einzelne Wiederholungen</summary>
            <ul className="flex flex-col gap-1">
              {list.map((r, i) => (
                <li key={r.start} className="flex items-center gap-2 rounded-xl bg-bg/40 py-1 pr-1 pl-3">
                  <span className="w-6 text-faint">{i + 1}</span>
                  <span className="min-w-0 flex-1">
                    ↓ {num(r.turn - r.start, 's')} · ↑ {num(r.end - r.turn, 's')} · bis {r.minAngle}°
                  </span>
                  {r.quality < 0.65 && <Badge tone="warning">unsicher</Badge>}
                  <IconButton
                    icon="trash"
                    label={`Wiederholung ${i + 1} verwerfen`}
                    onClick={() => {
                      setList(list.filter((x) => x !== r));
                      setReps((n) => Math.max(0, n - 1));
                    }}
                  />
                </li>
              ))}
            </ul>
          </details>
        </>
      )}
      {curve.length > 5 && (
        <div className="mt-4">
          <LineChart points={curve} title="Geschätzter Winkel über die Zeit" xUnit="s" yUnit="°" />
        </div>
      )}
      <div className="mt-4">
        <TextField label="Notiz (optional)" value={note} onChange={setNote} maxLength={300} />
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button icon="check" onClick={() => void save()}>
          Zahlen speichern
        </Button>
        <Button variant="ghost" onClick={onSaved}>
          Verwerfen
        </Button>
      </div>
      <p className="mt-2 text-xs text-faint">Die Analyse zählt nicht als Training. Trag die Einheit wie gewohnt im Trainingsbereich ein.</p>
    </Card>
  );
}

function SavedResults({ exercise }: { exercise: TechniqueExercise }) {
  const all = useTechniqueResults();
  const toast = useToast();
  const list = (all ?? []).filter((r) => r.exercise === exercise);
  return (
    <Card className="min-w-0">
      <CardHeader icon="history" title={`Gespeichert: ${labelOf(exercise)}`} />
      {list.length === 0 ? (
        <p className="text-sm text-muted">Noch keine Analysen gespeichert.</p>
      ) : (
        <ul className="flex flex-col gap-1.5 text-sm">
          {list.slice(0, 12).map((r) => {
            const s = summarizeReps(r.detail);
            return (
              <li key={r.id} className="flex items-center gap-2 rounded-xl bg-bg/40 py-1.5 pr-1 pl-3">
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">{r.exercise === 'plank' ? num(r.holdSec, 's') : `${r.reps ?? '–'} Wdh.`}</span>
                  <span className="block text-xs text-faint">
                    {formatDateTime(r.at)}
                    {s.downSec !== null ? ` · ↓ ${num(s.downSec, 's')} ↑ ${num(s.upSec, 's')} · bis ${s.minAngle}°` : ''}
                    {(r.autoReps !== r.reps || r.autoHoldSec !== r.holdSec) && ' · korrigiert'}
                  </span>
                  {r.note && <span className="block text-xs text-muted">{r.note}</span>}
                </span>
                <IconButton icon="trash" label={`Analyse vom ${formatDateTime(r.at)} löschen`} onClick={() => void deleteTechniqueResult(r.id).then(() => toast('Analyse gelöscht.', 'info'))} />
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}

/* ───────────── Compare two videos ───────────── */

type Slot = 'a' | 'b';
const SLOTS = ['a', 'b'] as const;

function seekTo(el: HTMLVideoElement, t: number) {
  el.pause();
  el.currentTime = t;
}
function playFrom(el: HTMLVideoElement, t: number, rate: number) {
  el.playbackRate = rate;
  el.currentTime = t;
  void el.play().catch(() => undefined);
}

export function ComparePage() {
  const [exercise, setExercise] = useState<TechniqueExercise>('push-up');
  const [results, setResults] = useState<Partial<Record<Slot, Analysis>>>({});
  const [busy, setBusy] = useState<{ slot: Slot; progress: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [urlA, setA] = useVideoUrl();
  const [urlB, setB] = useVideoUrl();
  const [rate, setRate] = useState<(typeof RATES)[number]['id']>('0.5');
  const [rep, setRep] = useState(0);
  const [phase, setPhase] = useState(0);
  const videoA = useRef<HTMLVideoElement>(null);
  const videoB = useRef<HTMLVideoElement>(null);
  const player = (slot: Slot) => (slot === 'a' ? videoA.current : videoB.current);
  const ctrl = useRef<AbortController | null>(null);
  useEffect(() => () => ctrl.current?.abort(), []);
  const urls = { a: urlA, b: urlB };
  const ready = results.a && results.b;
  const common = ready ? Math.min(results.a!.reps.length, results.b!.reps.length) : 0;

  const analyse = async () => {
    const c = new AbortController();
    ctrl.current = c;
    setError(null);
    setResults({});
    try {
      const out: Partial<Record<Slot, Analysis>> = {};
      for (const slot of ['a', 'b'] as const) {
        const el = player(slot);
        if (!el) return;
        el.pause();
        setBusy({ slot, progress: 0 });
        out[slot] = await analyzeVideo(el, exercise, (p) => setBusy({ slot, progress: p }), c.signal);
      }
      setResults(out);
      setRep(0);
      setPhase(0);
    } catch (e) {
      if (!c.signal.aborted) setError(e instanceof PoseError ? e.message : 'Die Videos konnten nicht ausgewertet werden.');
    } finally {
      setBusy(null);
    }
  };
  /** Shows the same movement phase in both videos. */
  const showPhase = (r: number, p: number) => {
    setRep(r);
    setPhase(p);
    for (const slot of SLOTS) {
      const el = player(slot);
      const x = results[slot]?.reps[r];
      if (el && x) seekTo(el, timeAtPhase(x, p));
    }
  };
  const playBoth = () => {
    for (const slot of SLOTS) {
      const el = player(slot);
      const x = results[slot]?.reps[rep];
      if (el) playFrom(el, x ? timeAtPhase(x, phase) : 0, Number(rate));
    }
  };
  const pauseBoth = () => {
    videoA.current?.pause();
    videoB.current?.pause();
  };
  const sums = { a: summarizeReps(results.a?.reps ?? []), b: summarizeReps(results.b?.reps ?? []) };

  return (
    <div>
      <PageHeader eyebrow="Techniklabor" title="Videos vergleichen">
        Zwei eigene Videos derselben Übung nebeneinander, zum Beispiel von heute und von vor vier Wochen. Beide bleiben auf deinem Gerät.
      </PageHeader>
      <Card className="mb-4 flex flex-col gap-4">
        <Segmented
          label="Übung"
          options={TECHNIQUE_EXERCISES}
          value={exercise}
          onChange={(e) => {
            setExercise(e);
            setResults({});
          }}
        />
      </Card>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {(['a', 'b'] as const).map((slot) => (
          <Card key={slot} className="min-w-0">
            <label className="flex flex-col gap-1.5 text-sm font-medium">
              {slot === 'a' ? 'Erstes Video' : 'Zweites Video'}
              <input
                type="file"
                accept="video/*"
                className={fileClass}
                disabled={busy !== null}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = '';
                  if (!f) return;
                  setResults({});
                  (slot === 'a' ? setA : setB)(f);
                }}
              />
            </label>
            {urls[slot] && <video ref={slot === 'a' ? videoA : videoB} src={urls[slot]} controls muted playsInline preload="auto" className="mt-3 max-h-[50dvh] w-full rounded-2xl bg-black" aria-label={slot === 'a' ? 'Erstes Video' : 'Zweites Video'} onError={() => setError('Eines der Videos hat ein Format, das hier nicht unterstützt wird.')} />}
          </Card>
        ))}
      </div>
      {error && (
        <p className="mt-4 rounded-xl bg-warning/10 p-3 text-sm" role="alert">
          {error}
        </p>
      )}
      {urlA && urlB && (
        <Card className="mt-4 flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <Button icon="play" disabled={busy !== null} onClick={playBoth}>
              Beide abspielen
            </Button>
            <Button variant="secondary" icon="pause" disabled={busy !== null} onClick={pauseBoth}>
              Pause
            </Button>
            <Button variant="secondary" icon="target" disabled={busy !== null} onClick={() => void analyse()}>
              Bewegungen auswerten
            </Button>
          </div>
          <Segmented label="Abspieltempo" options={RATES} value={rate} onChange={setRate} />
          {busy && (
            <div>
              <p className="text-sm" role="status">
                Video {busy.slot === 'a' ? 1 : 2} von 2: {Math.round(busy.progress * 100)} %
              </p>
              <Button variant="ghost" onClick={() => ctrl.current?.abort()}>
                Abbrechen
              </Button>
            </div>
          )}
          {ready && common > 0 && (
            <div className="flex flex-col gap-3">
              <Stepper label="Wiederholung" value={rep + 1} min={1} max={common} onChange={(n) => showPhase(n - 1, phase)} />
              <label className="flex flex-col gap-1.5 text-sm font-medium">
                Bewegungsphase: {phase < 1 ? `Absenken ${Math.round(phase * 100)} %` : phase === 1 ? 'Umkehrpunkt' : `Hochkommen ${Math.round((phase - 1) * 100)} %`}
                <input type="range" min={0} max={2} step={0.05} value={phase} onChange={(e) => showPhase(rep, Number(e.target.value))} className="h-11 w-full accent-[var(--px-accent)]" />
              </label>
              <p className="text-xs text-faint">Der Regler zeigt in beiden Videos dieselbe Phase, auch wenn das Tempo verschieden war.</p>
            </div>
          )}
          {ready && common === 0 && exercise !== 'plank' && (
            <EmptyState icon="info" title="Kein Phasenvergleich möglich">
              In mindestens einem Video wurde keine vollständige Wiederholung sicher erkannt. Nebeneinander abspielen geht trotzdem.
            </EmptyState>
          )}
          {ready && (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <caption className="sr-only">Vergleich der geschätzten Werte</caption>
                <thead>
                  <tr className="text-left text-xs text-faint">
                    <th className="py-2">Geschätzt</th>
                    <th>Erstes</th>
                    <th>Zweites</th>
                  </tr>
                </thead>
                <tbody>
                  {(
                    [
                      ['Wiederholungen', String(results.a!.reps.length), String(results.b!.reps.length)],
                      ...(exercise === 'plank' ? [['Haltezeit', num(results.a!.holdSec, 's'), num(results.b!.holdSec, 's')] as const] : []),
                      ['Ø Absenken', num(sums.a.downSec, 's'), num(sums.b.downSec, 's')],
                      ['Ø Hochkommen', num(sums.a.upSec, 's'), num(sums.b.upSec, 's')],
                      ['Umfang', num(sums.a.range, '°', 0), num(sums.b.range, '°', 0)],
                      ['Erkennung', quality(results.a!.quality), quality(results.b!.quality)],
                    ] as const
                  ).map(([k, a, b]) => (
                    <tr key={k} className="border-t border-line">
                      <th scope="row" className="py-2 pr-2 text-left font-normal text-muted">
                        {k}
                      </th>
                      <td className="pr-2 font-semibold">{a}</td>
                      <td className="font-semibold">{b}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="mt-2 text-xs text-faint">Vergleichbar sind die Werte nur bei ähnlicher Kameraposition.</p>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
