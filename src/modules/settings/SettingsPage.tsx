import { useState } from 'react';
import { useSettings } from '@/db/hooks';
import { updateSettings } from '@/db/settingsRepository';
import { ButtonLink, Button } from '@/ui/Button';
import { Card, CardHeader } from '@/ui/Card';
import { Segmented, TextField } from '@/ui/Form';
import { Icon } from '@/ui/Icon';
import { PageHeader } from '@/ui/PageHeader';
import { useToast } from '@/ui/Toast';
import { ACCENTS, CARD_STYLES, GRAPHICS_LEVELS, MOTION_MODES, THEMES, type SettingsPatch } from '@/validation/settings';

function Swatches<T extends string>({ label, options, value, onChange }: { label: string; options: readonly { id: T; label: string; swatch: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-3">
      {options.map((o) => {
        const active = o.id === value;
        return (
          <button key={o.id} type="button" role="radio" aria-checked={active} onClick={() => onChange(o.id)} className="group flex flex-col items-center gap-1.5">
            <span
              className={`flex size-12 items-center justify-center rounded-2xl ring-2 transition ${active ? 'ring-text' : 'ring-line-strong group-hover:ring-muted'}`}
              style={{ background: o.swatch }}
            >
              {active && <Icon name="check" size={18} className="text-white drop-shadow" strokeWidth={2.5} />}
            </span>
            <span className={`text-xs ${active ? 'text-text' : 'text-faint'}`}>{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}

function CoachNameField({ value, onSave }: { value: string; onSave: (v: string) => void }) {
  const [name, setName] = useState(value);
  const trimmed = name.trim();
  return (
    <form
      className="flex flex-col gap-3 sm:flex-row sm:items-end"
      onSubmit={(e) => {
        e.preventDefault();
        if (trimmed) onSave(trimmed);
      }}
    >
      <div className="flex-1">
        <TextField label="Name des Coaches" value={name} onChange={setName} maxLength={30} error={trimmed ? undefined : 'Der Name darf nicht leer sein.'} />
      </div>
      <Button type="submit" variant="secondary" disabled={!trimmed || trimmed === value}>
        Übernehmen
      </Button>
    </form>
  );
}

export function SettingsPage() {
  const settings = useSettings();
  const toast = useToast();
  const patch = (p: SettingsPatch) => void updateSettings(p).catch(() => toast('Einstellung konnte nicht gespeichert werden.', 'error'));

  return (
    <div>
      <PageHeader eyebrow="Einstellungen" title="Anpassen">
        Alle Einstellungen werden sofort lokal auf diesem Gerät gespeichert.
      </PageHeader>
      <div className="grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader icon="sparkle" title="Erscheinungsbild" />
          <div className="flex flex-col gap-6">
            <div>
              <p className="mb-3 text-sm font-medium">Theme</p>
              <Swatches label="Theme" options={THEMES} value={settings.theme} onChange={(theme) => patch({ theme })} />
            </div>
            <div>
              <p className="mb-3 text-sm font-medium">Akzentfarbe</p>
              <Swatches label="Akzentfarbe" options={ACCENTS} value={settings.accent} onChange={(accent) => patch({ accent })} />
            </div>
            <div>
              <p className="mb-2 text-sm font-medium">Kartenstil</p>
              <Segmented label="Kartenstil" options={CARD_STYLES} value={settings.cardStyle} onChange={(cardStyle) => patch({ cardStyle })} />
            </div>
          </div>
        </Card>
        <Card>
          <CardHeader icon="bolt" title="Bewegung & Grafik" />
          <div className="flex flex-col gap-6">
            <div>
              <p className="mb-2 text-sm font-medium">Animationen</p>
              <Segmented label="Animationen" options={MOTION_MODES} value={settings.motion} onChange={(motion) => patch({ motion })} />
              <p className="mt-2 text-xs text-faint">„System“ folgt der Einstellung „Bewegung reduzieren“ deines Geräts.</p>
            </div>
            <div>
              <p className="mb-2 text-sm font-medium">Grafikstufe</p>
              <Segmented label="Grafikstufe" options={GRAPHICS_LEVELS} value={settings.graphics} onChange={(graphics) => patch({ graphics })} />
              <p className="mt-2 text-xs text-faint">Wird von den 3D-Funktionen (Charakter ab V5, Body Lab ab V9) verwendet. Bis dahin hat sie keine sichtbare Wirkung.</p>
            </div>
          </div>
        </Card>
        <Card>
          <CardHeader icon="coach" title="Coach" />
          <CoachNameField key={settings.coachName} value={settings.coachName} onSave={(coachName) => patch({ coachName })} />
        </Card>
        <Card>
          <CardHeader icon="grid" title="Dashboard & Daten" />
          <div className="flex flex-col gap-3">
            <ButtonLink to="/" icon="home" iconRight="chevronRight" className="justify-between">
              Dashboard über „Anpassen“ einrichten
            </ButtonLink>
            <ButtonLink to="/einstellungen/daten" icon="shield" iconRight="chevronRight" className="justify-between">
              Daten & Speicher
            </ButtonLink>
            <ButtonLink to="/info" icon="info" iconRight="chevronRight" className="justify-between">
              App-Info & Datenschutz
            </ButtonLink>
          </div>
        </Card>
      </div>
    </div>
  );
}
