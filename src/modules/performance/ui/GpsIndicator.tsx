import { Link } from 'react-router';
import { useRecorder } from '../gpsRecorder';

/** Small global indicator while GPS is recording (shown in the app shell). */
export function GpsIndicator() {
  const rec = useRecorder();
  if (!rec.watching) return null;
  return (
    <Link to="/analyse/strecken" className="px-no-print fixed top-[calc(env(safe-area-inset-top)+64px)] right-3 z-30 flex min-h-11 items-center gap-2 rounded-full border border-danger/40 bg-bg/90 px-4 text-sm font-semibold backdrop-blur lg:top-4" aria-label={`GPS-Aufzeichnung läuft, ${rec.points} Punkte`}>
      <span className="size-2.5 animate-pulse rounded-full bg-danger" aria-hidden="true" />
      GPS · {rec.points}
    </Link>
  );
}
