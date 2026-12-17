import { useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { formatDateTime } from '@/core/dates';
import { useActiveSession } from '@/db/trainingHooks';
import { useRecordingTrack, useTrack, useTrackList } from '@/db/performanceHooks';
import { deleteTrack, importTrack, renameTrack } from '@/db/performanceRepository';
import type { Track } from '@/validation/performance';
import { Button, ButtonLink } from '@/ui/Button';
import { Badge, Card, CardHeader, EmptyState } from '@/ui/Card';
import { LineChart } from '@/ui/charts';
import { Dialog } from '@/ui/Dialog';
import { TextField } from '@/ui/Form';
import { Icon } from '@/ui/Icon';
import { PageHeader } from '@/ui/PageHeader';
import { useToast } from '@/ui/Toast';
import { downsample, elevationProfile, formatDuration, gapFor, GpxError, MAX_GPX_BYTES, parseGpx, projectTrack, trackStats } from '../gps';
import { finishOrphan, gpsSupported, resumeRecording, startRecording, stopRecording, useRecorder } from '../gpsRecorder';
import { Loading, Stat } from './common';

export function TracksPage() {
  const list = useTrackList();
  const recording = useRecordingTrack();
  const active = useActiveSession();
  const rec = useRecorder();
  const toast = useToast();
  const navigate = useNavigate();
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  if (!list || recording === undefined || active === undefined) return <Loading />;
  const orphan = recording && !rec.watching && rec.trackId !== recording.id ? recording : null;

  const start = async () => {
    setBusy(true);
    try {
      const name = active ? `${active.name} – GPS` : `GPS-Aufzeichnung ${new Date().toLocaleDateString('de-DE')}`;
      await startRecording(name, active?.id ?? null);
    } catch {
      toast('Aufzeichnung konnte nicht gestartet werden.', 'error');
    } finally {
      setBusy(false);
    }
  };
  const stop = async () => {
    setBusy(true);
    const t = await stopRecording().catch(() => null);
    setBusy(false);
    if (t) navigate(`/analyse/strecken/${t.id}`);
    else toast('Zu wenige Messpunkte – die Aufzeichnung wurde verworfen.', 'info');
  };
  const onFile = async (f: File | undefined) => {
    if (!f) return;
    if (f.size > MAX_GPX_BYTES) return toast('Die Datei ist zu groß (max. 15 MB).', 'error');
    try {
      const parsed = parseGpx(await f.text());
      const t = await importTrack(parsed.name ?? (f.name.replace(/\.gpx$/i, '').slice(0, 100) || 'Import'), parsed.points);
      toast(`Strecke importiert (${parsed.points.length} Punkte).`, 'success');
      navigate(`/analyse/strecken/${t.id}`);
    } catch (e) {
      toast(e instanceof GpxError ? e.message : 'Import fehlgeschlagen – Datei prüfen.', 'error');
    }
  };

  return (
    <div>
      <PageHeader eyebrow="Analyse" title="Strecken & GPS">
        GPS-Aufzeichnung und GPX-Import. Strecken bleiben auf diesem Gerät – es wird keine Karte aus dem Internet geladen.
      </PageHeader>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card className="min-w-0">
          <CardHeader icon="map" title="GPS-Aufzeichnung" />
          {!gpsSupported() ? (
            <p className="text-sm text-muted">Dieses Gerät oder dieser Browser unterstützt keine Standortbestimmung.</p>
          ) : rec.watching ? (
            <div className="flex flex-col gap-3" aria-live="polite">
              <p className="flex items-center gap-2 font-semibold">
                <span className="size-2.5 animate-pulse rounded-full bg-danger" aria-hidden="true" /> Aufzeichnung läuft
              </p>
              <dl className="grid grid-cols-2 gap-2">
                <Stat label="Punkte" value={String(rec.points)} />
                <Stat label="Genauigkeit" value={rec.lastAccuracy === null ? '–' : `± ${rec.lastAccuracy} m`} />
              </dl>
              {rec.error && <p className="text-sm text-warning">{rec.error}</p>}
              <p className="text-xs text-faint">Lass die App geöffnet und den Bildschirm an. Gesperrt oder im Hintergrund kann iOS die Ortung anhalten – solche Abschnitte werden als GPS-Lücke markiert, nicht als Strecke gezählt.</p>
              <Button variant="danger" icon="flag" disabled={busy} onClick={() => void stop()}>
                Aufzeichnung beenden
              </Button>
            </div>
          ) : orphan ? (
            <div className="flex flex-col gap-3">
              <p className="text-sm">Eine Aufzeichnung wurde unterbrochen (z. B. App neu geladen): „{orphan.name}“ mit {orphan.points.length} Punkten.</p>
              <div className="flex flex-wrap gap-2">
                <Button icon="play" onClick={() => resumeRecording(orphan)}>
                  Fortsetzen
                </Button>
                <Button
                  variant="secondary"
                  onClick={() =>
                    void finishOrphan(orphan.id).then((t) => {
                      if (t) navigate(`/analyse/strecken/${t.id}`);
                      else toast('Zu wenige Messpunkte – verworfen.', 'info');
                    })
                  }
                >
                  Beenden
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {rec.error && <p className="text-sm text-warning">{rec.error}</p>}
              <p className="text-sm text-muted">{active ? `Wird mit der laufenden Einheit „${active.name}“ verknüpft.` : 'Für Läufe, Radtouren oder Wanderungen. Beim ersten Start fragt das Gerät nach der Standorterlaubnis.'}</p>
              <Button icon="play" disabled={busy} onClick={() => void start()}>
                Aufzeichnung starten
              </Button>
            </div>
          )}
        </Card>
        <Card className="min-w-0">
          <CardHeader icon="download" title="GPX importieren" />
          <p className="text-sm text-muted">Aus Strava, Komoot, Garmin & Co. exportierte .gpx-Dateien (max. 15 MB). Die Datei wird nur lokal gelesen.</p>
          <input ref={fileRef} type="file" accept=".gpx,application/gpx+xml,application/xml,text/xml" className="sr-only" aria-label="GPX-Datei auswählen" onChange={(e) => void onFile(e.target.files?.[0]).finally(() => (e.target.value = ''))} />
          <Button variant="secondary" className="mt-3" onClick={() => fileRef.current?.click()}>
            Datei auswählen
          </Button>
        </Card>
        <div className="min-w-0 xl:col-span-3">
          {list.filter((t) => !t.recording).length === 0 ? (
            <EmptyState icon="map" title="Noch keine Strecken">
              Zeichne eine Strecke auf oder importiere eine GPX-Datei.
            </EmptyState>
          ) : (
            <ul className="grid grid-cols-1 gap-2 lg:grid-cols-2">
              {list
                .filter((t) => !t.recording)
                .map((t) => (
                  <li key={t.id}>
                    <Link to={`/analyse/strecken/${t.id}`} className="px-card flex min-h-16 items-center gap-3 p-4 transition hover:border-accent/50">
                      <Icon name="map" className="shrink-0 text-accent-2" />
                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold break-words">{t.name}</span>
                        <span className="block text-xs text-muted">
                          {formatDateTime(t.startedAt)} · {t.pointCount} Punkte
                        </span>
                      </span>
                      <Badge tone="muted">{t.source === 'gpx' ? 'GPX' : 'GPS'}</Badge>
                    </Link>
                  </li>
                ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

export function TrackDetailPage() {
  const { id } = useParams();
  const track = useTrack(id);
  if (track === undefined) return <Loading />;
  if (track === null) return <EmptyState icon="map" title="Strecke nicht gefunden">Sie wurde eventuell gelöscht.</EmptyState>;
  return <TrackView key={track.id + track.updatedAt} track={track} />;
}

function TrackView({ track }: { track: Track }) {
  const navigate = useNavigate();
  const toast = useToast();
  const [name, setName] = useState(track.name);
  const [confirm, setConfirm] = useState(false);
  const gap = gapFor(track.source);
  const stats = useMemo(() => trackStats(track.points, gap), [track.points, gap]);
  const view = useMemo(() => projectTrack(track.points, 600, 400, { gapMs: gap }), [track.points, gap]);
  const profile = useMemo(() => downsample(elevationProfile(track.points, gap), 600).map((p) => ({ x: p.km, y: p.ele })), [track.points, gap]);
  return (
    <div>
      <PageHeader eyebrow={track.source === 'gpx' ? 'GPX-Import' : 'GPS-Aufzeichnung'} title={track.name}>
        {formatDateTime(track.startedAt)}
        {track.sessionId && (
          <>
            {' · '}
            <Link to={`/training/einheit/${track.sessionId}`} className="text-accent-2">
              zur Einheit
            </Link>
          </>
        )}
      </PageHeader>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card className="min-w-0 xl:col-span-2">
          {view.segments.length === 0 ? (
            <p className="text-sm text-faint">Zu wenige genaue Punkte zum Zeichnen.</p>
          ) : (
            <figure className="m-0">
              <svg viewBox="0 0 600 400" className="h-auto w-full rounded-2xl bg-bg/50" role="img" aria-label={`Streckenverlauf, ${stats.distanceKm.toLocaleString('de-DE')} km${stats.gaps.length ? `, ${stats.gaps.length} GPS-Lücken` : ''}`}>
                {view.segments.map((s, i) => (
                  <polyline key={i} points={s} fill="none" stroke="var(--px-accent-2)" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
                ))}
                {view.gapLines.map(([x1, y1, x2, y2], i) => (
                  <line key={`g${i}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke="var(--px-warning)" strokeWidth="2" strokeDasharray="6 6" />
                ))}
                {view.start && <circle cx={view.start[0]} cy={view.start[1]} r="7" fill="var(--px-success)" stroke="var(--px-bg)" strokeWidth="2" />}
                {view.end && <circle cx={view.end[0]} cy={view.end[1]} r="7" fill="var(--px-danger)" stroke="var(--px-bg)" strokeWidth="2" />}
              </svg>
              <figcaption className="mt-2 flex flex-wrap gap-4 text-xs text-faint">
                <span className="flex items-center gap-1.5">
                  <span className="size-2.5 rounded-full bg-success" /> Start
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="size-2.5 rounded-full bg-danger" /> Ziel
                </span>
                {stats.gaps.length > 0 && (
                  <span className="flex items-center gap-1.5">
                    <span className="h-0.5 w-4 border-t-2 border-dashed border-warning" /> GPS-Lücke (nicht gezählt)
                  </span>
                )}
                <span>Ohne Kartenhintergrund – Norden ist oben.</span>
              </figcaption>
            </figure>
          )}
        </Card>
        <div className="flex min-w-0 flex-col gap-4">
          <Card>
            <dl className="grid grid-cols-2 gap-2">
              <Stat label="Strecke" value={`${stats.distanceKm.toLocaleString('de-DE', { maximumFractionDigits: 2 })} km`} />
              <Stat label="Ø Tempo" value={stats.avgKmh === null ? '–' : `${stats.avgKmh.toLocaleString('de-DE')} km/h`} />
              <Stat label="Dauer" value={stats.durationMs === null ? '–' : formatDuration(stats.durationMs)} />
              <Stat label="In Bewegung" value={stats.movingMs === null ? '–' : formatDuration(stats.movingMs)} />
              <Stat label="Anstieg" value={stats.elevationGainM === null ? '–' : `${stats.elevationGainM} m`} />
              <Stat label="Abstieg" value={stats.elevationLossM === null ? '–' : `${stats.elevationLossM} m`} />
            </dl>
            {stats.gaps.length > 0 && <p className="mt-3 text-xs text-warning">{stats.gaps.length} GPS-Lücke(n), zusammen {formatDuration(stats.gaps.reduce((n, g) => n + g.ms, 0))} – nicht als Strecke gezählt.</p>}
            <p className="mt-3 text-xs text-faint">Punkte mit einer Genauigkeit schlechter als ± 50 m werden ignoriert. Höhenwerte vom Handy sind oft ungenau.</p>
          </Card>
          <Card>
            <div className="flex flex-col gap-2">
              <TextField label="Name" value={name} onChange={setName} maxLength={100} />
              <Button variant="secondary" disabled={!name.trim() || name === track.name} onClick={() => void renameTrack(track.id, name.trim()).then(() => toast('Umbenannt.', 'success'))}>
                Umbenennen
              </Button>
              <Button variant="ghost" icon="trash" onClick={() => setConfirm(true)}>
                Strecke löschen
              </Button>
              <ButtonLink to="/analyse/strecken" variant="ghost" icon="chevronLeft">
                Alle Strecken
              </ButtonLink>
            </div>
          </Card>
        </div>
        <Card className="min-w-0 xl:col-span-3">
          <CardHeader icon="analysis" title="Höhenprofil" />
          {profile.length >= 2 ? <LineChart points={profile} title="Höhe über Strecke" xUnit="km" yUnit="m" /> : <p className="text-sm text-faint">Keine Höhendaten vorhanden.</p>}
        </Card>
      </div>
      <Dialog
        open={confirm}
        onClose={() => setConfirm(false)}
        title="Strecke löschen?"
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirm(false)}>
              Abbrechen
            </Button>
            <Button variant="danger" onClick={() => void deleteTrack(track.id).then(() => navigate('/analyse/strecken'))}>
              Löschen
            </Button>
          </>
        }
      >
        <p className="text-sm text-muted">„{track.name}“ wird dauerhaft gelöscht.</p>
      </Dialog>
    </div>
  );
}
