import type { EquipmentId } from '@/validation/profile';
import type { Checkin, Exercise, Session, TemplateItem, WorkoutTemplate } from '@/validation/training';
import { findAlternatives, isAvailable } from '@/modules/exercises/library';
import { estimateMinutes } from './generator';

/**
 * Adaptation rules (V2). Rules only PROPOSE changes with a reason; the user
 * confirms them and every applied change lands in the change log (undoable).
 * Conservative by design: less volume when tired, nothing is ever added
 * because of a "good day", and pain never gets trained through.
 */

export interface Proposal {
  title: string;
  reason: string;
}

export interface CheckinAdvice {
  template: WorkoutTemplate;
  changes: Proposal[];
  /** Pain or several warning signs → recommend mobility / rest instead. */
  recommendRecovery: boolean;
  hints: string[];
}

export function adviseForCheckin(tpl: WorkoutTemplate, c: Checkin, index: Map<string, Exercise>, equipment: readonly EquipmentId[]): CheckinAdvice {
  let items = tpl.items.map((i) => ({ ...i }));
  const changes: Proposal[] = [];
  const hints: string[] = [];

  const strain = [c.energy === 'low', c.soreness === 'strong', c.hardWorkday === true].filter(Boolean).length;
  const recommendRecovery = c.pain === true || strain >= 2;

  if (c.pain) {
    hints.push('Du hast Schmerzen angegeben. Trainiere nicht durch den Schmerz: Lass betroffene Übungen weg, wähle eine Mobility-Einheit oder mach Pause. Bei anhaltenden Schmerzen ärztlich abklären lassen.');
  }

  // 1) Missing equipment → replace or drop.
  const have = equipment.filter((e) => !c.missingEquipment.includes(e));
  const replaced: TemplateItem[] = [];
  for (const it of items) {
    const ex = index.get(it.exerciseId);
    if (!ex || isAvailable(ex, have)) {
      replaced.push(it);
      continue;
    }
    const alt = findAlternatives(ex, index.values(), have, 1)[0];
    if (alt) {
      replaced.push({ ...it, exerciseId: alt.id, reps: alt.measure === 'reps' ? (it.reps ?? [8, 12]) : null, seconds: alt.measure === 'time' ? (it.seconds ?? 30) : null });
      changes.push({ title: `${ex.name} → ${alt.name}`, reason: 'Benötigte Ausrüstung heute nicht verfügbar.' });
    } else {
      changes.push({ title: `${ex.name} entfällt`, reason: 'Benötigte Ausrüstung fehlt und es gibt keine passende Alternative.' });
    }
  }
  items = replaced;

  // 2) Tired / sore / hard workday → one set less per main exercise (min. 2).
  if (strain >= 1) {
    const reasons = [c.energy === 'low' && 'wenig Energie', c.soreness === 'strong' && 'starker Muskelkater', c.hardWorkday && 'harter Arbeitstag'].filter(Boolean).join(', ');
    let touched = 0;
    items = items.map((it) => {
      if (it.block === 'main' && it.sets > 2) {
        touched++;
        return { ...it, sets: it.sets - 1 };
      }
      return it;
    });
    if (touched) changes.push({ title: `${touched} Übung${touched === 1 ? '' : 'en'} mit einem Satz weniger`, reason: `Weniger Umfang wegen: ${reasons}.` });
  }

  // 3) Less time → fit the template.
  if (c.minutesAvailable !== null) {
    const before = estimateMinutes(items, index, tpl.interval);
    let guard = 0;
    while (estimateMinutes(items, index, tpl.interval) > c.minutesAvailable && guard++ < 40) {
      const mains = items.filter((i) => i.block === 'main');
      const reducible = [...mains].reverse().find((i) => i.sets > 2);
      if (reducible) {
        items = items.map((i) => (i.id === reducible.id ? { ...i, sets: i.sets - 1 } : i));
        continue;
      }
      const cool = items.filter((i) => i.block === 'cooldown');
      if (cool.length > 1) {
        items = items.filter((i) => i.id !== cool[cool.length - 1]!.id);
        continue;
      }
      if (mains.length > 2) {
        items = items.filter((i) => i.id !== mains[mains.length - 1]!.id);
        continue;
      }
      break;
    }
    const after = estimateMinutes(items, index, tpl.interval);
    if (after < before) changes.push({ title: `Auf ca. ${after} min gekürzt`, reason: `Du hast heute etwa ${c.minutesAvailable} min Zeit. Aufwärmen bleibt erhalten.` });
    if (after > c.minutesAvailable) hints.push(`Kürzer als ca. ${after} min geht diese Einheit nicht sinnvoll. Für sehr wenig Zeit eignet sich Quick Training.`);
  }

  return { template: { ...tpl, items }, changes, recommendRecovery, hints };
}

/* ───────────── Progression suggestions after training ───────────── */

export interface ProgressionSuggestion extends Proposal {
  itemId: string;
  kind: 'reps-up' | 'harder' | 'easier' | 'hold-up';
  apply: (item: TemplateItem) => TemplateItem;
}

const lastSessionsWith = (exerciseId: string, history: readonly Session[], n: number) =>
  history
    .filter((s) => s.status === 'completed' && s.items.some((i) => i.exerciseId === exerciseId && i.sets.some((x) => x.done)))
    .sort((a, b) => (a.startedAt < b.startedAt ? 1 : -1))
    .slice(0, n)
    .map((s) => s.items.find((i) => i.exerciseId === exerciseId)!);

/**
 * Conservative double progression: only when ALL planned sets were completed
 * at the top of the range in the last two sessions and no set was rated
 * RPE ≥ 9 (or RIR ≤ 1). Pain reported in a session blocks any increase.
 */
export function progressionSuggestions(tpl: WorkoutTemplate, history: readonly Session[], index: Map<string, Exercise>, equipment: readonly EquipmentId[]): ProgressionSuggestion[] {
  const out: ProgressionSuggestion[] = [];
  const painful = history.slice(0, 3).some((s) => s.painReported);
  for (const it of tpl.items) {
    if (it.block !== 'main') continue;
    const ex = index.get(it.exerciseId);
    if (!ex) continue;
    const recent = lastSessionsWith(it.exerciseId, history, 2);
    if (recent.length < 2) continue;
    const tooHard = (x: { rpe: number | null; rir: number | null }) => (x.rpe !== null && x.rpe >= 9) || (x.rir !== null && x.rir <= 1);
    if (ex.measure === 'reps' && it.reps) {
      const top = it.reps[1];
      const allTop = recent.every((r) => r.sets.length >= it.sets && r.sets.every((x) => x.done && x.reps !== null && x.reps >= top && !tooHard(x)));
      const allBelow = recent.every((r) => r.sets.filter((x) => x.done).length > 0 && r.sets.filter((x) => x.done).every((x) => x.reps !== null && x.reps < it.reps![0]));
      if (allTop && !painful) {
        const harder = ex.harder.map((id) => index.get(id)).find((h) => h && isAvailable(h, equipment));
        if (harder && top >= 12) {
          out.push({ itemId: it.id, kind: 'harder', title: `${ex.name} → ${harder.name}`, reason: `Zweimal alle Sätze mit ${top} sauberen Wiederholungen. Zeit für die nächste Variante – mit wieder niedrigeren Wiederholungen.`, apply: (i) => ({ ...i, exerciseId: harder.id, reps: [Math.max(3, it.reps![0] - 4), Math.max(5, it.reps![0])] }) });
        } else if (top < 20) {
          out.push({ itemId: it.id, kind: 'reps-up', title: `${ex.name}: ${it.reps[0]}–${top} → ${it.reps[0] + 1}–${top + 1} Wdh.`, reason: `Zweimal alle Sätze am oberen Ende des Bereichs, ohne Höchstanstrengung.`, apply: (i) => ({ ...i, reps: [it.reps![0] + 1, top + 1] }) });
        }
      } else if (allBelow) {
        const easier = ex.easier.map((id) => index.get(id)).find((h) => h && isAvailable(h, equipment));
        if (easier) out.push({ itemId: it.id, kind: 'easier', title: `${ex.name} → ${easier.name}`, reason: `Zweimal unter ${it.reps[0]} Wiederholungen. Eine leichtere Variante ermöglicht saubere Technik im Zielbereich.`, apply: (i) => ({ ...i, exerciseId: easier.id }) });
      }
    } else if (ex.measure === 'time' && it.seconds !== null && !painful) {
      const target = it.seconds;
      const allHeld = recent.every((r) => r.sets.length >= it.sets && r.sets.every((x) => x.done && x.seconds !== null && x.seconds >= target && !tooHard(x)));
      if (allHeld && target < 120) {
        const next = Math.min(120, target + (target < 30 ? 5 : 10));
        out.push({ itemId: it.id, kind: 'hold-up', title: `${ex.name}: ${target} s → ${next} s`, reason: 'Zweimal alle Sätze die volle Zeit gehalten.', apply: (i) => ({ ...i, seconds: next }) });
      }
    }
  }
  return out;
}
