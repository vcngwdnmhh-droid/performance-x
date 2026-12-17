import { useMemo, useState } from 'react';
import { useRpgProfile, useXpLedger } from '@/db/rpgHooks';
import { newRpgProfile, saveCharacter } from '@/db/rpgRepository';
import { HAIR_COLORS, HAIR_STYLES, SKIN_TONES, type CharacterLook, type HairStyle, type RpgProfile } from '@/validation/rpg';
import { Button } from '@/ui/Button';
import { Card, CardHeader } from '@/ui/Card';
import { Segmented } from '@/ui/Form';
import { Icon } from '@/ui/Icon';
import { PageHeader } from '@/ui/PageHeader';
import { useToast } from '@/ui/Toast';
import { evaluateAchievements } from '../achievements';
import { DEFAULT_LOOK, effectiveLook, isUnlocked, ITEMS, SLOTS, unlockText, type Slot } from '../inventory';
import { levelForXp } from '../progression';
import { useRpgData } from '../useRpg';
import { totalXp } from '../xp';
import { CharacterView } from './CharacterView';

const Loading = () => <div className="h-40 animate-pulse rounded-3xl bg-surface/60" aria-busy="true" aria-label="Lädt" />;

export function CharacterEditor() {
  const data = useRpgData();
  const ledger = useXpLedger();
  const profile = useRpgProfile();
  if (!data || !ledger || profile === undefined) return <Loading />;
  return <Editor key={profile?.updatedAt ?? 'new'} initial={profile?.character ?? DEFAULT_LOOK} level={levelForXp(totalXp(ledger)).level} achieved={new Set(evaluateAchievements(data.d, data.f).filter((a) => a.done).map((a) => a.def.id))} profile={profile} />;
}

function Swatch({ color, selected, label, onClick }: { color: string; selected: boolean; label: string; onClick: () => void }) {
  return (
    <button type="button" role="radio" aria-checked={selected} aria-label={label} onClick={onClick} className={`size-11 rounded-full border-2 transition ${selected ? 'border-accent-2 ring-2 ring-accent/40' : 'border-line-strong'}`} style={{ background: color }} />
  );
}

function Editor({ initial, level, achieved, profile }: { initial: CharacterLook; level: number; achieved: Set<string>; profile: RpgProfile | null }) {
  const toast = useToast();
  const [look, setLook] = useState(initial);
  const [slot, setSlot] = useState<Slot>('top');
  const shown = useMemo(() => effectiveLook(look, level, achieved), [look, level, achieved]);
  const dirty = JSON.stringify(look) !== JSON.stringify(initial);
  const save = async () => {
    try {
      await saveCharacter(look, profile ?? newRpgProfile(look));
      toast('Charakter gespeichert.', 'success');
    } catch {
      toast('Speichern fehlgeschlagen.', 'error');
    }
  };
  return (
    <div>
      <PageHeader eyebrow="RPG" title="Charakter & Inventar">
        Ein stilisierter Charakter – kein Abbild deines Körpers. Neue Teile schaltest du mit Level und Erfolgen frei, nie per Zufall oder Kauf.
      </PageHeader>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card className="min-w-0">
          <CharacterView look={shown} label="Vorschau deines Charakters" />
          <div className="mt-3 flex flex-col gap-2">
            <Button icon="check" disabled={!dirty} onClick={() => void save()}>
              {dirty ? 'Speichern' : 'Gespeichert'}
            </Button>
            {dirty && (
              <Button variant="ghost" onClick={() => setLook(initial)}>
                Änderungen verwerfen
              </Button>
            )}
          </div>
        </Card>
        <div className="flex min-w-0 flex-col gap-4 xl:col-span-2">
          <Card>
            <CardHeader icon="profile" title="Aussehen" />
            <p className="mb-2 text-sm font-medium">Hautton</p>
            <div role="radiogroup" aria-label="Hautton" className="flex flex-wrap gap-2">
              {SKIN_TONES.map((c, i) => (
                <Swatch key={c} color={c} label={`Hautton ${i + 1}`} selected={look.skin === c} onClick={() => setLook({ ...look, skin: c })} />
              ))}
            </div>
            <div className="mt-4">
              <Segmented label="Frisur" options={HAIR_STYLES} value={look.hairStyle} onChange={(v: HairStyle) => setLook({ ...look, hairStyle: v })} />
            </div>
            <p className="mt-4 mb-2 text-sm font-medium">Haarfarbe</p>
            <div role="radiogroup" aria-label="Haarfarbe" className="flex flex-wrap gap-2">
              {HAIR_COLORS.map((c, i) => (
                <Swatch key={c} color={c} label={`Haarfarbe ${i + 1}`} selected={look.hairColor === c} onClick={() => setLook({ ...look, hairColor: c })} />
              ))}
            </div>
          </Card>
          <Card>
            <CardHeader icon="grid" title="Inventar" meta={`Level ${level}`} />
            <Segmented label="Kategorie" options={SLOTS} value={slot} onChange={setSlot} />
            <ul className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {ITEMS.filter((i) => i.slot === slot).map((it) => {
                const unlocked = isUnlocked(it, level, achieved);
                const selected = look[slot] === it.id;
                return (
                  <li key={it.id}>
                    <button
                      type="button"
                      disabled={!unlocked}
                      aria-pressed={selected}
                      onClick={() => setLook({ ...look, [slot]: it.id })}
                      className={`flex min-h-14 w-full items-center gap-3 rounded-2xl border px-3 py-2 text-left transition disabled:cursor-not-allowed ${selected ? 'border-accent-2 bg-accent/10' : 'border-line bg-bg/40 hover:border-accent/50'} ${unlocked ? '' : 'opacity-60'}`}
                    >
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-line-strong" style={{ background: it.color ?? 'transparent' }}>
                        {!unlocked && <Icon name="lock" size={16} className="text-white mix-blend-difference" />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold">{it.label}</span>
                        <span className="block text-xs text-muted">{unlocked ? (selected ? 'ausgewählt' : 'freigeschaltet') : unlockText(it.unlock)}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}
