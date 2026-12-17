import { useMemo, useState } from 'react';
import { useProfile, useSettings } from '@/db/hooks';
import { useActivePlan, useCalendarEvents, useCompletedSessions, useTestResults } from '@/db/trainingHooks';
import { useExerciseIndex } from '@/db/exerciseHooks';
import { useGoals, useTracks } from '@/db/performanceHooks';
import { useSkillConfirmations } from '@/db/rpgHooks';
import { facts, type RpgData, type RpgFacts } from './engine';

/** Collects all inputs of the RPG rules; undefined while anything is loading. */
export function useRpgData(): { d: RpgData; f: RpgFacts } | undefined {
  const sessions = useCompletedSessions();
  const plan = useActivePlan();
  const events = useCalendarEvents();
  const tests = useTestResults();
  const goals = useGoals();
  const tracks = useTracks();
  const confirmations = useSkillConfirmations();
  const index = useExerciseIndex();
  const profile = useProfile();
  const [now] = useState(() => new Date());
  return useMemo(() => {
    if (!sessions || plan === undefined || !events || !tests || !goals || !tracks || !confirmations || !index || !profile) return undefined;
    const d: RpgData = { sessions, plan, events, tests, goals, tracks, confirmations, index, sessionsPerWeek: profile.sessionsPerWeek, now };
    return { d, f: facts(d) };
  }, [sessions, plan, events, tests, goals, tracks, confirmations, index, profile, now]);
}

/** Animations allowed? Respects the app setting and the OS "reduce motion" preference. */
export function useMotionAllowed(): boolean {
  const settings = useSettings();
  const [reduced] = useState(() => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);
  return settings.motion === 'on' || (settings.motion === 'system' && !reduced);
}
