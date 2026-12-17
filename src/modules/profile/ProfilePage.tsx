import { useEffect, useState } from 'react';
import { useProfile } from '@/db/hooks';
import { saveProfile } from '@/db/profileRepository';
import { Button, ButtonLink } from '@/ui/Button';
import { Card, CardHeader } from '@/ui/Card';
import { PageHeader } from '@/ui/PageHeader';
import { useToast } from '@/ui/Toast';
import { estimateCurrentAge, formatDateTime } from '@/core/dates';
import { profileInputSchema, type Profile, type ProfileInput } from '@/validation/profile';
import { AboutSection, BaselineSection, GoalsSection, TrainingSection } from './ProfileFields';

function toInput(p: Profile): ProfileInput {
  const { name, age, occupation, workload, sessionMinutes, sessionsPerWeek, equipment, activities, baseline, goals } = p;
  return { name, age: estimateCurrentAge(age, p.ageRecordedAt, new Date()), occupation, workload, sessionMinutes, sessionsPerWeek, equipment, activities, baseline, goals };
}

function ProfileEditor({ profile }: { profile: Profile }) {
  const toast = useToast();
  const [draft, setDraft] = useState<ProfileInput>(() => toInput(profile));
  const [saving, setSaving] = useState(false);
  const [nameError, setNameError] = useState<string>();
  const dirty = JSON.stringify(draft) !== JSON.stringify(toInput(profile));

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const save = async () => {
    const parsed = profileInputSchema.safeParse(draft);
    if (!parsed.success) {
      setNameError(parsed.error.issues.find((i) => i.path[0] === 'name')?.message ?? 'Bitte Eingaben prüfen.');
      return;
    }
    setNameError(undefined);
    setSaving(true);
    try {
      await saveProfile(parsed.data);
      toast('Profil gespeichert.', 'success');
    } catch {
      toast('Speichern fehlgeschlagen.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
      noValidate
      className="flex flex-col gap-4"
    >
      <div className="grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader icon="profile" title="Über dich" />
          <AboutSection draft={draft} onChange={setDraft} errors={{ name: nameError }} />
        </Card>
        <Card>
          <CardHeader icon="training" title="Training & Ausrüstung" />
          <TrainingSection draft={draft} onChange={setDraft} />
        </Card>
        <Card>
          <CardHeader icon="bolt" title="Ausgangswerte" />
          <BaselineSection draft={draft} onChange={setDraft} />
        </Card>
        <Card>
          <CardHeader icon="target" title="Ziele & Prioritäten" />
          <GoalsSection draft={draft} onChange={setDraft} />
        </Card>
      </div>
      <div className="sticky bottom-[calc(env(safe-area-inset-bottom)+76px)] z-10 flex items-center justify-between gap-3 rounded-2xl border border-line-strong bg-surface-2/90 p-3 backdrop-blur-xl lg:bottom-4">
        <p className="pl-2 text-xs text-faint">{dirty ? 'Ungespeicherte Änderungen' : `Zuletzt gespeichert: ${formatDateTime(profile.updatedAt)}`}</p>
        <div className="flex gap-2">
          {dirty && (
            <Button variant="ghost" onClick={() => setDraft(toInput(profile))}>
              Verwerfen
            </Button>
          )}
          <Button type="submit" icon="check" disabled={!dirty || saving}>
            Speichern
          </Button>
        </div>
      </div>
    </form>
  );
}

export function ProfilePage() {
  const profile = useProfile();
  if (!profile) return null;
  return (
    <div>
      <PageHeader eyebrow="Profil" title={profile.name} action={<ButtonLink to="/einstellungen" icon="settings" className="hidden sm:inline-flex">Einstellungen</ButtonLink>}>
        Alle Angaben sind jederzeit änderbar und werden ausschließlich lokal gespeichert.
      </PageHeader>
      {/* key: re-initialise the draft when the stored profile changes elsewhere */}
      <ProfileEditor key={profile.updatedAt} profile={profile} />
    </div>
  );
}
