import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { dayKey } from '@/core/dates';
import { useProfile } from '@/db/hooks';
import { getActiveSession, saveSession } from '@/db/trainingRepository';
import type { EquipmentId } from '@/validation/profile';
import { TRAINING_MODES, type Checkin, type Exercise, type Session, type SessionItem, type SetEntry, type WorkoutTemplate } from '@/validation/training';
import { availableEquipment } from '@/modules/exercises/library';
import { useToast } from '@/ui/Toast';
import { startEmpty, startFromTemplate } from '../session';

export const modeLabel = (id: string) => TRAINING_MODES.find((m) => m.id === id)?.label ?? id;

export function formatClock(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const mm = String(m).padStart(h ? 2 : 1, '0');
  return h ? `${h}:${mm}:${String(s).padStart(2, '0')}` : `${mm}:${String(s).padStart(2, '0')}`;
}

export function formatMinutes(min: number | null): string {
  if (min === null) return 'nicht verfügbar';
  if (min < 1) return '< 1 min';
  if (min < 60) return `${min} min`;
  return `${Math.floor(min / 60)} h ${min % 60} min`;
}

export function targetText(it: Pick<SessionItem, 'measure' | 'targetReps' | 'targetSeconds' | 'perSide'> & { sets: number | unknown[] }): string {
  const sets = Array.isArray(it.sets) ? it.sets.length : it.sets;
  const side = it.perSide ? ' je Seite' : '';
  if (it.measure === 'time') return `${sets} × ${it.targetSeconds ?? '–'} s${side}`;
  const r = it.targetReps;
  return `${sets} × ${r ? (r[0] === r[1] ? r[0] : `${r[0]}–${r[1]}`) : '–'} Wdh.${side}`;
}

export function setText(x: SetEntry, measure: 'reps' | 'time'): string {
  const parts: string[] = [];
  if (measure === 'reps') parts.push(x.reps !== null ? `${x.reps} Wdh.` : 'Wdh. nicht erfasst');
  else parts.push(x.seconds !== null ? `${x.seconds} s` : 'Zeit nicht erfasst');
  if (x.weightKg !== null) parts.push(`${x.weightKg} kg`);
  if (x.distanceKm !== null) parts.push(`${x.distanceKm} km`);
  if (x.rpe !== null) parts.push(`RPE ${x.rpe}`);
  if (x.rir !== null) parts.push(`RIR ${x.rir}`);
  if (x.tempo) parts.push(`Tempo ${x.tempo}`);
  return parts.join(' · ');
}

/** Re-renders every `intervalMs` while `active` (timers, clocks). */
export function useNow(active: boolean, intervalMs = 250): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    const id = window.setInterval(() => setNow(Date.now()), intervalMs);
    const onVis = () => setNow(Date.now());
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [active, intervalMs]);
  return now;
}

/** Equipment of the profile + always-available items. */
export function useEquipment(): EquipmentId[] {
  const profile = useProfile();
  return useMemo(() => availableEquipment(profile?.equipment ?? []), [profile?.equipment]);
}

/** Starts a session; refuses while another session is still active. */
export function useStartTraining() {
  const navigate = useNavigate();
  const toast = useToast();
  return async function start(
    source: { template: WorkoutTemplate; index: Map<string, Exercise> } | { empty: { mode: Session['mode']; name: string } },
    opts: { planned?: boolean; checkin?: Checkin | null; date?: string; note?: string } = {},
  ): Promise<boolean> {
    const active = await getActiveSession();
    if (active) {
      toast('Es läuft bereits ein Training. Beende oder verwirf es zuerst.', 'error');
      navigate('/training/live');
      return false;
    }
    const now = new Date();
    const o = { now, date: opts.date ?? dayKey(now), planned: opts.planned ?? false, checkin: opts.checkin ?? null };
    let session: Session;
    if ('template' in source) {
      const r = startFromTemplate(source.template, source.index, o);
      session = r.session;
      if (r.missing.length) toast(`${r.missing.length} Übung(en) der Vorlage gibt es nicht mehr und wurden ausgelassen.`, 'info');
    } else {
      session = startEmpty(source.empty.mode, source.empty.name, o);
    }
    if (opts.note) session = { ...session, notes: opts.note };
    try {
      await saveSession(session);
    } catch {
      toast('Training konnte nicht gestartet werden.', 'error');
      return false;
    }
    navigate('/training/live');
    return true;
  };
}

/** Minimal wake lock wrapper (keeps the screen on during training where supported). */
export function useWakeLock(enabled: boolean): 'unsupported' | 'active' | 'off' {
  const supported = typeof navigator !== 'undefined' && 'wakeLock' in navigator;
  const [active, setActive] = useState(false);
  useEffect(() => {
    if (!enabled || !supported) return;
    let lock: WakeLockSentinel | null = null;
    let cancelled = false;
    const acquire = async () => {
      try {
        lock = await navigator.wakeLock.request('screen');
        if (cancelled) {
          void lock.release();
          return;
        }
        setActive(true);
        lock.addEventListener('release', () => setActive(false));
      } catch {
        setActive(false);
      }
    };
    void acquire();
    const onVis = () => {
      if (document.visibilityState === 'visible' && !cancelled) void acquire();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVis);
      void lock?.release();
      setActive(false);
    };
  }, [enabled, supported]);
  if (!supported) return 'unsupported';
  return enabled && active ? 'active' : 'off';
}

/** Short beep via Web Audio (no files, no network). Only after a user gesture. */
let audioCtx: AudioContext | null = null;
export function unlockAudio() {
  try {
    audioCtx ??= new AudioContext();
    if (audioCtx.state === 'suspended') void audioCtx.resume();
  } catch {
    audioCtx = null;
  }
}
export function beep(times = 1) {
  if (!audioCtx) return;
  const ctx = audioCtx;
  for (let i = 0; i < times; i++) {
    const t = ctx.currentTime + i * 0.25;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = 880;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.25, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.2);
  }
}

const SOUND_KEY = 'px-training-sound';
export function useSoundSetting(): [boolean, (v: boolean) => void] {
  const [on, setOn] = useState(() => {
    try {
      return localStorage.getItem(SOUND_KEY) !== 'off';
    } catch {
      return true;
    }
  });
  const set = (v: boolean) => {
    setOn(v);
    try {
      localStorage.setItem(SOUND_KEY, v ? 'on' : 'off');
    } catch {
      /* storage unavailable – keep in memory */
    }
    if (v) unlockAudio();
  };
  return [on, set];
}
