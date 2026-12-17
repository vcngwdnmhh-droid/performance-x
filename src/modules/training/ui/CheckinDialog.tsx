import { useState } from 'react';
import { EQUIPMENT, type EquipmentId } from '@/validation/profile';
import { checkinSchema, type Checkin, type Exercise, type WorkoutTemplate } from '@/validation/training';
import { Button } from '@/ui/Button';
import { Dialog } from '@/ui/Dialog';
import { ChipGroup, Segmented, toggleIn } from '@/ui/Form';
import { adviseForCheckin } from '../rules';
import { estimateMinutes, estimateLevels, generateWorkout } from '../generator';
import { useEquipment, useStartTraining } from './common';
import { useProfile } from '@/db/hooks';

type Tri = 'yes' | 'no' | 'skip';
const triOptions = [
  { id: 'skip' as const, label: 'Keine Angabe' },
  { id: 'no' as const, label: 'Nein' },
  { id: 'yes' as const, label: 'Ja' },
];
const toBool = (t: Tri) => (t === 'skip' ? null : t === 'yes');

/**
 * Short, optional check-in before a planned session. Every answer is optional;
 * proposals are shown with their reason and only applied on confirmation.
 */
export function CheckinDialog({ tpl, index, planned, date, onClose }: { tpl: WorkoutTemplate; index: Map<string, Exercise>; planned: boolean; date: string; onClose: () => void }) {
  const equipment = useEquipment();
  const profile = useProfile();
  const start = useStartTraining();
  const [energy, setEnergy] = useState<'skip' | 'good' | 'normal' | 'low'>('skip');
  const [soreness, setSoreness] = useState<'skip' | 'none' | 'some' | 'strong'>('skip');
  const [work, setWork] = useState<Tri>('skip');
  const [pain, setPain] = useState<Tri>('skip');
  const [minutes, setMinutes] = useState<'skip' | '15' | '20' | '30' | '45' | '60'>('skip');
  const [missing, setMissing] = useState<EquipmentId[]>([]);

  const checkin: Checkin = checkinSchema.parse({
    energy: energy === 'skip' ? null : energy,
    soreness: soreness === 'skip' ? null : soreness,
    hardWorkday: toBool(work),
    pain: toBool(pain),
    painNote: '',
    minutesAvailable: minutes === 'skip' ? null : Number(minutes),
    missingEquipment: missing,
  });
  const advice = adviseForCheckin(tpl, checkin, index, equipment);
  const ownEquipment = EQUIPMENT.filter((e) => equipment.includes(e.id) && e.id !== 'none');

  const startWith = (t: WorkoutTemplate, note?: string) => {
    void start({ template: t, index }, { planned, checkin, date, ...(note ? { note } : {}) }).then((ok) => ok && onClose());
  };
  const startRecovery = () => {
    const mob = generateWorkout({ focus: 'mobility', minutes: 20, mode: 'mobility', equipment, levels: estimateLevels(profile?.baseline ?? null), seed: `recovery:${date}`, name: 'Mobility statt Training', now: new Date() });
    void start({ template: { ...mob, id: `recovery-${date}` }, index }, { planned: false, checkin, date }).then((ok) => ok && onClose());
  };

  return (
    <Dialog
      open
      onClose={onClose}
      title="Kurzer Check-in"
      footer={
        <>
          {advice.recommendRecovery && (
            <Button variant="secondary" icon="heart" onClick={startRecovery}>
              Mobility statt Training
            </Button>
          )}
          {advice.changes.length > 0 && (
            <Button variant="ghost" onClick={() => startWith(tpl)}>
              Ohne Anpassung
            </Button>
          )}
          <Button icon="play" onClick={() => startWith(advice.template, advice.changes.length ? `Angepasst nach Check-in: ${advice.changes.map((c) => c.title).join('; ')}` : undefined)}>
            {advice.changes.length ? 'Mit Anpassungen starten' : 'Training starten'}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <p className="text-sm text-muted">Alle Fragen sind freiwillig. Deine Antworten passen nur diese eine Einheit an – die Vorlage bleibt unverändert.</p>
        <Segmented label="Energie heute" options={[{ id: 'skip', label: 'k. A.' }, { id: 'good', label: 'Gut' }, { id: 'normal', label: 'Normal' }, { id: 'low', label: 'Müde' }]} value={energy} onChange={setEnergy} />
        <Segmented label="Muskelkater" options={[{ id: 'skip', label: 'k. A.' }, { id: 'none', label: 'Keiner' }, { id: 'some', label: 'Leicht' }, { id: 'strong', label: 'Stark' }]} value={soreness} onChange={setSoreness} />
        <Segmented label="Harter Arbeitstag?" options={triOptions} value={work} onChange={setWork} />
        <Segmented label="Schmerzen (nicht Muskelkater)?" options={triOptions} value={pain} onChange={setPain} />
        <Segmented label="Zeit heute" options={[{ id: 'skip', label: 'Wie geplant' }, { id: '15', label: '15' }, { id: '20', label: '20' }, { id: '30', label: '30' }, { id: '45', label: '45' }, { id: '60', label: '60' }]} value={minutes} onChange={setMinutes} />
        {ownEquipment.length > 0 && <ChipGroup label="Heute nicht verfügbar" options={ownEquipment} selected={missing} onToggle={(id) => setMissing((m) => toggleIn(m, id))} />}

        <section aria-live="polite" className="rounded-2xl border border-line bg-bg/40 p-4 text-sm">
          <p className="font-semibold">
            {tpl.name} · ca. {estimateMinutes(advice.template.items, index, tpl.interval)} min
          </p>
          {advice.changes.length === 0 ? (
            <p className="mt-1 text-muted">Keine Anpassung nötig.</p>
          ) : (
            <ul className="mt-2 flex flex-col gap-2">
              {advice.changes.map((c, i) => (
                <li key={i}>
                  <span className="font-medium">{c.title}</span>
                  <span className="block text-xs text-muted">{c.reason}</span>
                </li>
              ))}
            </ul>
          )}
          {advice.hints.map((h, i) => (
            <p key={i} className="mt-3 rounded-xl bg-warning/10 p-3 text-warning">
              {h}
            </p>
          ))}
        </section>
      </div>
    </Dialog>
  );
}
