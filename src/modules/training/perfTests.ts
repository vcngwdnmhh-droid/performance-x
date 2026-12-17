import type { EquipmentId } from '@/validation/profile';
import type { TestResult } from '@/validation/training';

/**
 * Voluntary performance tests (V3). No maximal attempts are forced: each test
 * ends at the first unclean repetition, not at exhaustion. Results are only
 * compared with the user's own earlier results – no norms, no scores.
 */
export interface PerfTestDef {
  id: string;
  name: string;
  unit: 'Wdh.' | 's';
  exerciseId: string;
  needs: EquipmentId[];
  instructions: string[];
}

export const PERF_TESTS: readonly PerfTestDef[] = [
  {
    id: 'push-ups-clean',
    name: 'Saubere Liegestütze',
    unit: 'Wdh.',
    exerciseId: 'push-up',
    needs: [],
    instructions: ['Gut aufwärmen.', 'Zähle nur Wiederholungen mit ganzer Körperlinie und vollem Bewegungsumfang.', 'Beende den Test bei der ersten unsauberen Wiederholung – nicht erst bei völliger Erschöpfung.'],
  },
  {
    id: 'pull-ups-clean',
    name: 'Saubere Klimmzüge',
    unit: 'Wdh.',
    exerciseId: 'pull-up',
    needs: ['pullup-bar'],
    instructions: ['Gut aufwärmen.', 'Jede Wiederholung aus gestreckten Armen, Kinn über die Stange, ohne Schwung.', 'Beende den Test bei der ersten unsauberen Wiederholung.'],
  },
  {
    id: 'plank-hold',
    name: 'Unterarmstütz halten',
    unit: 's',
    exerciseId: 'plank',
    needs: [],
    instructions: ['Starte die Zeit, sobald die Position steht.', 'Beende, sobald die Hüfte absinkt oder hochgeht.'],
  },
  {
    id: 'squats-60',
    name: 'Kniebeugen in 60 Sekunden',
    unit: 'Wdh.',
    exerciseId: 'bodyweight-squat',
    needs: [],
    instructions: ['Nur Wiederholungen mit sauberer Tiefe zählen.', 'Eigenes, kontrolliertes Tempo – kein Wettlauf.'],
  },
  {
    id: 'dead-hang',
    name: 'Hängen an der Stange',
    unit: 's',
    exerciseId: 'dead-hang',
    needs: ['pullup-bar'],
    instructions: ['Kontrolliert hängen und kontrolliert loslassen – nicht bis zum Abrutschen.'],
  },
  {
    id: 'hollow-hold',
    name: 'Hollow Hold halten',
    unit: 's',
    exerciseId: 'hollow-hold',
    needs: [],
    instructions: ['Beende, sobald der untere Rücken vom Boden abhebt.'],
  },
];

/** Own best and change versus the first result. Null when no data – never 0. */
export function testProgress(results: readonly TestResult[], testId: string) {
  const list = results.filter((r) => r.testId === testId).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.createdAt < b.createdAt ? -1 : 1));
  if (!list.length) return { count: 0, first: null, last: null, best: null };
  return {
    count: list.length,
    first: list[0]!,
    last: list[list.length - 1]!,
    best: list.reduce((b, r) => (r.value > b.value ? r : b), list[0]!),
  };
}
