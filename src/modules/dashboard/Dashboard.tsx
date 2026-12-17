import { useMemo, useState } from 'react';
import { useProfile, useSettings } from '@/db/hooks';
import { updateSettings } from '@/db/settingsRepository';
import { estimateCurrentAge, formatLongDate, greeting } from '@/core/dates';
import { Button, IconButton } from '@/ui/Button';
import { Badge } from '@/ui/Card';
import { Icon } from '@/ui/Icon';
import { useToast } from '@/ui/Toast';
import { levelForXp, rankForLevel } from '@/modules/rpg/progression';
import { useTotalXp } from '@/db/rpgHooks';
import { IosStorageHint } from '@/ui/IosStorageHint';
import { moveItem, normalizeLayout, setVisibility } from './layout';
import { WIDGET_IDS, widgetById, type WidgetContext } from './widgets';
import type { DashboardItem } from '@/validation/settings';

function EditPanel({ layout, onChange }: { layout: DashboardItem[]; onChange: (next: DashboardItem[]) => void }) {
  return (
    <section aria-label="Dashboard anpassen" className="px-card mb-6 p-4">
      <p className="mb-3 text-sm text-muted">Reihenfolge ändern und Karten ein- oder ausblenden. Änderungen werden sofort lokal gespeichert.</p>
      <ol className="flex flex-col gap-1.5">
        {layout.map((item, index) => {
          const def = widgetById(item.id);
          if (!def) return null;
          return (
            <li key={item.id} className={`flex items-center gap-2 rounded-xl border border-line bg-bg/40 py-1 pr-1 pl-3 ${item.visible ? '' : 'opacity-55'}`}>
              <Icon name={def.icon} size={18} className="text-accent-2" />
              <span className="flex-1 text-sm font-medium">{def.title}</span>
              <IconButton icon="chevronUp" label={`${def.title} nach oben`} disabled={index === 0} onClick={() => onChange(moveItem(layout, item.id, -1))} />
              <IconButton icon="chevronDown" label={`${def.title} nach unten`} disabled={index === layout.length - 1} onClick={() => onChange(moveItem(layout, item.id, 1))} />
              <IconButton
                icon={item.visible ? 'eye' : 'eyeOff'}
                label={item.visible ? `${def.title} ausblenden` : `${def.title} einblenden`}
                aria-pressed={item.visible}
                onClick={() => onChange(setVisibility(layout, item.id, !item.visible))}
              />
            </li>
          );
        })}
      </ol>
    </section>
  );
}

export function Dashboard() {
  const profile = useProfile();
  const settings = useSettings();
  const toast = useToast();
  const [editing, setEditing] = useState(false);
  const now = useMemo(() => new Date(), []);
  const layout = useMemo(() => normalizeLayout(settings.dashboard, WIDGET_IDS), [settings.dashboard]);
  const xp = useTotalXp();

  if (!profile) return null;

  // Sum of the XP ledger (V5); 0 while loading or before the first training – never invented.
  const totalXp = xp ?? 0;
  const level = levelForXp(totalXp);
  const ctx: WidgetContext = { profile, settings, now, totalXp };
  const age = estimateCurrentAge(profile.age, profile.ageRecordedAt, now);
  const visible = layout.filter((i) => i.visible);

  const save = (next: DashboardItem[]) =>
    updateSettings({ dashboard: next }).catch(() => toast('Layout konnte nicht gespeichert werden.', 'error'));

  return (
    <div>
      <IosStorageHint className="mb-6" />
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div className="px-rise">
          <p className="px-eyebrow mb-2">{formatLongDate(now)}</p>
          <h1 className="px-display text-4xl sm:text-6xl">
            {greeting(now)}, <span className="px-gradient-text">{profile.name}</span>
          </h1>
          <div className="mt-3 flex flex-wrap gap-2">
            <Badge>
              <Icon name="trophy" size={13} /> {rankForLevel(level.level).name} · Level {level.level}
            </Badge>
            {age !== null && age < 18 && <Badge tone="muted">Jugend-Modus: Erholung zuerst</Badge>}
          </div>
        </div>
        <Button variant={editing ? 'primary' : 'secondary'} icon={editing ? 'check' : 'sliders'} onClick={() => setEditing((e) => !e)} aria-expanded={editing}>
          {editing ? 'Fertig' : 'Anpassen'}
        </Button>
      </header>

      {editing && <EditPanel layout={layout} onChange={(next) => void save(next)} />}

      {visible.length === 0 ? (
        <p className="text-sm text-muted">Alle Karten sind ausgeblendet. Über „Anpassen“ kannst du sie wieder einblenden.</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {visible.map((item, i) => {
            const def = widgetById(item.id);
            if (!def) return null;
            return (
              <div key={item.id} className={`px-rise ${def.span === 2 ? 'md:col-span-2' : ''}`} style={{ animationDelay: `${Math.min(i, 8) * 45}ms` }} data-widget={item.id}>
                {def.render(ctx)}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
