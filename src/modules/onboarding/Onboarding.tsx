import { useEffect, useRef, useState } from 'react';
import { Button } from '@/ui/Button';
import { Icon } from '@/ui/Icon';
import { LogoMark } from '@/ui/Logo';
import { ProgressBar } from '@/ui/Progress';
import { useToast } from '@/ui/Toast';
import { saveProfile } from '@/db/profileRepository';
import { updateSettings } from '@/db/settingsRepository';
import { requestPersistentStorage } from '@/db/storage';
import { emptyProfileInput, labelOf, EQUIPMENT, TRAINING_GOALS, WORKLOAD_LEVELS, type ProfileInput } from '@/validation/profile';
import { AboutSection, BaselineSection, GoalsSection, TrainingSection, PRIORITY_RANK } from '@/modules/profile/ProfileFields';
import { readProfileFile } from '@/modules/profile/importProfileFile';
import { clearOnboardingDraft, readOnboardingDraft, saveOnboardingDraft, type OnboardingDraft } from '@/db/onboardingDraft';
import { applyBackup, BackupError, readBackupFile } from '@/db/restore';
import { IosStorageHint } from '@/ui/IosStorageHint';

const STEPS = [
  { id: 'about', title: 'Über dich', subtitle: 'Damit PERFORMANCE X zu deinem Alltag passt.' },
  { id: 'training', title: 'Dein Training', subtitle: 'Zeit, Häufigkeit und Ausrüstung.' },
  { id: 'baseline', title: 'Ausgangswerte', subtitle: 'Freiwillig – als Startpunkt für deinen Fortschritt.' },
  { id: 'goals', title: 'Deine Ziele', subtitle: 'Mehrere Ziele gleichzeitig, individuell priorisiert.' },
  { id: 'summary', title: 'Bereit', subtitle: 'Prüfe deine Angaben. Alles bleibt später änderbar.' },
] as const;

function Welcome({ onStart, onImport, resume, onResume }: { onStart: () => void; onImport: (file: File) => void; resume: OnboardingDraft | null; onResume: () => void }) {
  const fileRef = useRef<HTMLInputElement>(null);
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-6 py-[max(2rem,env(safe-area-inset-top))] text-center">
      <div className="px-rise relative mb-10">
        <div className="absolute inset-0 -z-10 scale-150 rounded-full bg-accent/25 blur-3xl" aria-hidden="true" />
        <LogoMark size={96} />
      </div>
      <h1 className="px-display px-rise text-5xl sm:text-6xl" style={{ animationDelay: '80ms' }}>
        Performance<span className="px-gradient-text ml-2">X</span>
      </h1>
      <p className="px-display px-rise mt-3 text-lg tracking-[0.35em] text-muted" style={{ animationDelay: '160ms' }}>
        Train. Evolve. Perform.
      </p>
      <p className="px-rise mt-8 max-w-sm text-sm text-muted" style={{ animationDelay: '240ms' }}>
        Dein persönliches Trainingssystem. Keine Konten, keine Werbung, keine Abos – alle Daten bleiben lokal auf diesem Gerät.
      </p>
      <IosStorageHint className="mt-8 max-w-sm" />
      <div className="px-rise mt-10 flex w-full max-w-xs flex-col gap-3" style={{ animationDelay: '320ms' }}>
        {resume && (
          <Button onClick={onResume} iconRight="chevronRight" block>
            Einrichtung fortsetzen ({resume.step + 1}/{STEPS.length})
          </Button>
        )}
        <Button variant={resume ? 'secondary' : 'primary'} onClick={onStart} iconRight={resume ? undefined : 'chevronRight'} block>
          {resume ? 'Neu beginnen' : 'Einrichtung starten'}
        </Button>
        <Button variant="ghost" icon="upload" onClick={() => fileRef.current?.click()} block>
          Backup oder Profil importieren
        </Button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          aria-hidden="true"
          tabIndex={-1}
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) onImport(f);
            e.target.value = '';
          }}
        />
      </div>
      <p className="mt-10 flex items-center gap-2 text-xs text-faint">
        <Icon name="lock" size={14} /> Datenschutz: Keine Tracker, keine Analytics, keine Cloud.
      </p>
    </div>
  );
}

function Summary({ draft }: { draft: ProfileInput }) {
  const goals = [...draft.goals].sort((a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]);
  const rows: [string, string][] = [
    ['Name', draft.name || '–'],
    ['Alter', draft.age === null ? 'nicht angegeben' : `${draft.age} Jahre`],
    ['Alltag', [draft.occupation, `Belastung: ${labelOf(WORKLOAD_LEVELS, draft.workload)}`].filter(Boolean).join(' · ')],
    ['Training', `${draft.sessionsPerWeek}× pro Woche · ca. ${draft.sessionMinutes} min`],
    ['Ausrüstung', draft.equipment.length ? draft.equipment.map((e) => labelOf(EQUIPMENT, e)).join(', ') : 'keine angegeben'],
    ['Ziele', goals.length ? goals.map((g) => labelOf(TRAINING_GOALS, g.id)).join(', ') : 'noch keine'],
  ];
  return (
    <div className="flex flex-col gap-4">
      <dl className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-bg/40">
        {rows.map(([k, v]) => (
          <div key={k} className="grid grid-cols-[7rem_1fr] gap-3 px-4 py-3 text-sm">
            <dt className="text-faint">{k}</dt>
            <dd className="text-text/90">{v}</dd>
          </div>
        ))}
      </dl>
      {draft.age !== null && draft.age < 18 && (
        <p className="flex gap-3 rounded-2xl bg-accent/8 p-4 text-sm text-muted ring-1 ring-accent/20">
          <Icon name="shield" size={18} className="mt-0.5 shrink-0 text-accent-2" />
          Im Jugendalter berücksichtigt PERFORMANCE X ausreichend Schlaf und Erholung, setzt auf saubere Technik statt Maximalbelastung und macht keine Gewichts- oder Diätvorgaben.
        </p>
      )}
    </div>
  );
}

export function Onboarding() {
  const toast = useToast();
  const [started, setStarted] = useState(false);
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState<ProfileInput>(emptyProfileInput);
  const [nameError, setNameError] = useState<string>();
  const [saving, setSaving] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [saved, setSaved] = useState<OnboardingDraft | null>(null);

  // Restore an unfinished setup (e.g. after iOS closed the app in the background).
  useEffect(() => {
    let alive = true;
    readOnboardingDraft()
      .then((d) => {
        if (alive) setSaved(d);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);

  // Save every change of a started setup immediately.
  useEffect(() => {
    if (!started) return;
    saveOnboardingDraft(step, draft).catch(() => undefined);
  }, [started, step, draft]);

  const current = STEPS[step] ?? STEPS[0];

  const stepChanged = useRef(false);
  const go = (next: number) => {
    stepChanged.current = true;
    setStep(next);
  };
  // Move focus to the new step's heading as part of the render commit – a later
  // (animation-frame) focus could steal focus from a field the user already tapped.
  useEffect(() => {
    if (!stepChanged.current) return;
    stepChanged.current = false;
    headingRef.current?.focus();
  }, [step]);

  const handleImport = async (file: File) => {
    // A full backup (e.g. when moving to another device or to Stable) restores everything at once.
    try {
      const analysis = await readBackupFile(file);
      if (!analysis.tables.some((t) => t.name === 'profiles' && t.rows.length)) throw new BackupError('Das Backup enthält kein Profil.');
      const r = await applyBackup(analysis, 'replace');
      toast(`Backup eingespielt (${r.added} Einträge).`, 'success');
      setTimeout(() => window.location.reload(), 600);
      return;
    } catch (e) {
      if (e instanceof BackupError && e.message !== 'Das ist keine PERFORMANCE-X-Backup-Datei.') {
        toast(e.message, 'error');
        return;
      }
      // Not a backup → treat it as a profile file below.
    }
    try {
      const data = await readProfileFile(file);
      setDraft(data);
      setStarted(true);
      go(STEPS.length - 1);
      toast('Profil importiert – bitte prüfen und bestätigen.', 'success');
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Import fehlgeschlagen.', 'error');
    }
  };

  const next = async () => {
    if (current.id === 'about' && !draft.name.trim()) {
      setNameError('Bitte gib einen Namen an.');
      return;
    }
    setNameError(undefined);
    if (step < STEPS.length - 1) return go(step + 1);
    setSaving(true);
    try {
      await saveProfile(draft);
      await clearOnboardingDraft().catch(() => undefined);
      await updateSettings({});
      void requestPersistentStorage();
    } catch (e) {
      console.error(e);
      toast('Speichern fehlgeschlagen. Bitte erneut versuchen.', 'error');
      setSaving(false);
    }
  };

  if (!started)
    return (
      <Welcome
        resume={saved}
        onResume={() => {
          if (!saved) return;
          setDraft(saved.draft);
          setStep(Math.min(saved.step, STEPS.length - 1));
          setStarted(true);
        }}
        onStart={() => {
          void clearOnboardingDraft().catch(() => undefined);
          setSaved(null);
          setDraft(emptyProfileInput());
          setStep(0);
          setStarted(true);
        }}
        onImport={(f) => void handleImport(f)}
      />
    );

  return (
    <div className="mx-auto flex min-h-dvh max-w-2xl flex-col px-5 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
      <div className="mb-8 flex items-center gap-3">
        <LogoMark size={28} />
        <ProgressBar value={(step + 1) / STEPS.length} label={`Schritt ${step + 1} von ${STEPS.length}`} className="flex-1" />
        <span className="text-xs tabular-nums text-faint">
          {step + 1}/{STEPS.length}
        </span>
      </div>
      <form
        className="flex flex-1 flex-col"
        onSubmit={(e) => {
          e.preventDefault();
          void next();
        }}
        noValidate
      >
        <div key={current.id} className="px-rise flex-1">
          <p className="px-eyebrow mb-2">Einrichtung</p>
          <h1 ref={headingRef} tabIndex={-1} className="px-display text-4xl outline-none sm:text-5xl">
            {current.title}
          </h1>
          <p className="mt-2 mb-8 text-sm text-muted">{current.subtitle}</p>
          {current.id === 'about' && <AboutSection draft={draft} onChange={setDraft} errors={{ name: nameError }} />}
          {current.id === 'training' && <TrainingSection draft={draft} onChange={setDraft} />}
          {current.id === 'baseline' && <BaselineSection draft={draft} onChange={setDraft} />}
          {current.id === 'goals' && <GoalsSection draft={draft} onChange={setDraft} />}
          {current.id === 'summary' && <Summary draft={draft} />}
        </div>
        <div className="sticky bottom-0 mt-8 flex gap-3 bg-gradient-to-t from-bg via-bg/95 to-transparent pt-6">
          {step > 0 && (
            <Button variant="secondary" icon="chevronLeft" onClick={() => go(step - 1)}>
              Zurück
            </Button>
          )}
          <Button type="submit" className="flex-1" iconRight={current.id === 'summary' ? 'bolt' : 'chevronRight'} disabled={saving}>
            {current.id === 'summary' ? 'PERFORMANCE X starten' : 'Weiter'}
          </Button>
        </div>
      </form>
    </div>
  );
}
