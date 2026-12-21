import { useEffect, useRef, useState } from 'react';
import { useSettings } from '@/db/hooks';
import { useMotionAllowed } from '@/modules/rpg/useRpg';
import type { Exercise } from '@/validation/training';
import { MUSCLES } from '@/validation/training';
import { Button, IconButton } from '@/ui/Button';
import { Segmented } from '@/ui/Form';
import { duration } from '../motion/player';
import type { Motion } from '../motion/motions';
import type { MotionScene } from './motionScene';
import { resolveQuality } from './quality';

const SPEEDS = [
  { id: '0.25', label: '¼×' },
  { id: '0.5', label: '½×' },
  { id: '1', label: '1×' },
  { id: '1.5', label: '1½×' },
] as const;
const names = (ids: readonly string[]) => ids.map((i) => MUSCLES.find((m) => m.id === i)?.label ?? i).join(', ');

/** Player for one exercise animation: play, slow motion, single phases, free camera. */
export function MotionViewer({ motion, exercise }: { motion: Motion; exercise: Pick<Exercise, 'name' | 'primary' | 'secondary'> }) {
  const settings = useSettings();
  const allowed = useMotionAllowed();
  const canvas = useRef<HTMLCanvasElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const scene = useRef<MotionScene | null>(null);
  // With "reduce motion" the figure waits until the user starts it.
  const [playing, setPlaying] = useState(allowed);
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]['id']>('1');
  const [phase, setPhase] = useState(0);
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const live = useRef({ playing, speed });
  const { primary, secondary } = exercise;

  useEffect(() => {
    live.current = { playing, speed };
    scene.current?.setSpeed(Number(speed));
    scene.current?.setPlaying(playing);
  }, [playing, speed]);

  useEffect(() => {
    let gone = false;
    let observer: ResizeObserver | null = null;
    import('./motionScene')
      .then((m) => {
        if (gone || !canvas.current || !box.current) return;
        const el = box.current;
        const s = m.createMotionScene(canvas.current, motion, primary, secondary, resolveQuality(settings.graphics), setPhase, () => setFailed(true));
        scene.current = s;
        const size = () => s.stage.resize(el.clientWidth, el.clientHeight);
        size();
        s.reset();
        s.setSpeed(Number(live.current.speed));
        s.setPlaying(live.current.playing);
        observer = new ResizeObserver(size);
        observer.observe(el);
        setReady(true);
      })
      .catch(() => !gone && setFailed(true));
    return () => {
      gone = true;
      observer?.disconnect();
      scene.current?.dispose();
      scene.current = null;
    };
  }, [motion, primary, secondary, settings.graphics]);

  if (failed) return <p className="rounded-xl bg-bg/40 p-4 text-sm text-muted">Die 3D-Animation läuft auf diesem Gerät gerade nicht. Die Ausführung steht als Text dabei.</p>;
  const jump = (i: number) => {
    setPlaying(false);
    scene.current?.toPhase((i + motion.phases.length) % motion.phases.length);
  };
  return (
    <div className="min-w-0">
      <div ref={box} className="relative h-72 overflow-hidden rounded-2xl bg-bg/50 sm:h-96">
        <canvas ref={canvas} role="img" aria-label={`Animation: ${exercise.name}. Ziehen zum Drehen, zwei Finger zum Zoomen.`} className={`h-full w-full touch-none ${ready ? '' : 'opacity-0'}`} />
        {!ready && (
          <p className="absolute inset-0 flex items-center justify-center text-sm text-muted" role="status">
            Animation wird geladen …
          </p>
        )}
      </div>
      <p className="mt-3 min-h-10 text-sm font-medium" aria-live={playing ? 'off' : 'polite'}>
        <span className="text-faint">
          {phase + 1}/{motion.phases.length}
        </span>{' '}
        {motion.phases[phase]?.name}
      </p>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <Button icon={playing ? 'pause' : 'play'} onClick={() => setPlaying(!playing)}>
          {playing ? 'Pause' : 'Abspielen'}
        </Button>
        <IconButton icon="chevronLeft" label="Vorherige Phase" onClick={() => jump(phase - 1)} />
        <IconButton icon="chevronRight" label="Nächste Phase" onClick={() => jump(phase + 1)} />
        <IconButton icon="history" label="Ansicht zurücksetzen" onClick={() => scene.current?.reset()} />
        <span className="text-xs text-faint">{duration(motion).toLocaleString('de-DE', { maximumFractionDigits: 1 })} s je Durchlauf</span>
      </div>
      <div className="mt-3 max-w-sm">
        <Segmented label="Geschwindigkeit" options={SPEEDS} value={speed} onChange={setSpeed} />
      </div>
      {motion.hint && <p className="mt-3 text-sm text-muted">{motion.hint}</p>}
      <ul className="mt-3 flex flex-col gap-1 text-xs text-muted">
        <li className="flex items-start gap-2">
          <span className="mt-0.5 size-3 shrink-0 rounded-full bg-[#ff5a3c]" aria-hidden="true" />
          Hauptmuskeln: {names(primary)}
        </li>
        {secondary.length > 0 && (
          <li className="flex items-start gap-2">
            <span className="mt-0.5 size-3 shrink-0 rounded-full bg-[#ffb14a]" aria-hidden="true" />
            Unterstützend: {names(secondary)}
          </li>
        )}
      </ul>
      <p className="mt-2 text-xs text-faint">Vereinfachte Figur mit eigenen Bewegungsdaten, nicht aus einer Bewegungsmessung. Die Schritte im Text gehen vor.</p>
    </div>
  );
}
