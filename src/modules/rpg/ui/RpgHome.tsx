import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { useRpgProfile, useXpLedger } from '@/db/rpgHooks';
import { setTitle } from '@/db/rpgRepository';
import type { XpTransaction } from '@/validation/rpg';
import { Badge, Card, CardHeader } from '@/ui/Card';
import { Icon, type IconName } from '@/ui/Icon';
import { PageHeader } from '@/ui/PageHeader';
import { ProgressBar } from '@/ui/Progress';
import { useToast } from '@/ui/Toast';
import { evaluateAchievements } from '../achievements';
import { attributes } from '../attributes';
import { currentStreak } from '../engine';
import { availableTitles, DEFAULT_LOOK, effectiveLook } from '../inventory';
import { levelForXp, nextRank, rankForLevel } from '../progression';
import { useRpgData } from '../useRpg';
import { levelHistory, totalXp, XP_RULES } from '../xp';
import { CharacterView } from './CharacterView';

const Loading = () => <div className="h-40 animate-pulse rounded-3xl bg-surface/60" aria-busy="true" aria-label="Lädt" />;
const fmtDay = (k: string) => new Date(`${k}T12:00:00`).toLocaleDateString('de-DE');

const LINKS: { to: string; icon: IconName; label: string }[] = [
  { to: '/rpg/missionen', icon: 'flag', label: 'Missionen' },
  { to: '/rpg/skills', icon: 'sparkle', label: 'Skill Tree' },
  { to: '/rpg/erfolge', icon: 'trophy', label: 'Erfolge' },
  { to: '/rpg/charakter', icon: 'edit', label: 'Charakter & Inventar' },
];

export function RpgHome() {
  const data = useRpgData();
  const ledger = useXpLedger();
  const profile = useRpgProfile();
  const toast = useToast();
  const [cheer, setCheer] = useState(0);
  const achievements = useMemo(() => (data ? evaluateAchievements(data.d, data.f) : []), [data]);
  if (!data || !ledger || profile === undefined) return <Loading />;

  const total = totalXp(ledger);
  const state = levelForXp(total);
  const rank = rankForLevel(state.level);
  const upcoming = nextRank(state.level);
  const done = new Set(achievements.filter((a) => a.done).map((a) => a.def.id));
  const titleMap = new Map(achievements.filter((a) => a.done).map((a) => [a.def.id, a.def.unlocksTitle]));
  const titles = availableTitles(state.level, titleMap);
  const look = effectiveLook(profile?.character ?? DEFAULT_LOOK, state.level, done);
  const title = titles.find((t) => t.id === profile?.titleId)?.label ?? null;
  const attrs = attributes(data.d, data.f);
  const streak = currentStreak(data.f.weeks);
  const history = levelHistory(ledger).reverse();

  return (
    <div>
      <PageHeader eyebrow="RPG" title="Charakter">
        Fortschritt nur aus dokumentiertem Training. Ruhetage, Krankheit und Pausen kosten nie etwas.
      </PageHeader>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card className="min-w-0 xl:row-span-2">
          <CharacterView look={look} label={`Dein Charakter, Level ${state.level}, ${rank.name}`} celebrate={cheer} />
          <div className="mt-3 text-center">
            <p className="px-display text-3xl">{rank.name}</p>
            {title && <p className="text-sm text-accent-2">„{title}“</p>}
          </div>
          {titles.length > 0 && profile && (
            <label className="mt-4 flex flex-col gap-1.5 text-sm font-medium">
              Angezeigter Titel
              <select
                value={profile.titleId ?? ''}
                onChange={(e) => void setTitle(e.target.value || null, profile).catch(() => toast('Speichern fehlgeschlagen.', 'error'))}
                className="min-h-12 rounded-2xl border border-line-strong bg-bg/60 px-3 text-text"
              >
                <option value="">Kein Titel</option>
                {titles.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
            </label>
          )}
        </Card>

        <Card className="min-w-0 xl:col-span-2">
          <div className="flex flex-wrap items-end gap-4">
            <div>
              <p className="px-eyebrow">Level</p>
              <p className="px-display text-6xl">{state.level}</p>
            </div>
            <div className="min-w-48 flex-1">
              <ProgressBar value={state.progress} label={`${state.xpIntoLevel} von ${state.xpForNext} XP bis Level ${state.level + 1}`} />
              <p className="mt-1 text-sm text-muted">
                {state.xpIntoLevel} / {state.xpForNext} XP · gesamt {total.toLocaleString('de-DE')} XP
              </p>
              {upcoming && <p className="text-xs text-faint">Nächster Rang: {upcoming.name} ab Level {upcoming.minLevel}</p>}
            </div>
            <div className="text-right">
              <p className="px-eyebrow">Serie</p>
              <p className="px-display text-4xl">
                {streak} <span className="text-base text-muted">{streak === 1 ? 'Woche' : 'Wochen'}</span>
              </p>
            </div>
          </div>
          <button type="button" className="mt-2 min-h-11 text-sm font-semibold text-accent-2" onClick={() => setCheer((c) => c + 1)}>
            Level-up-Animation ansehen
          </button>
          <nav aria-label="RPG-Bereiche" className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {LINKS.map((l) => (
              <Link key={l.to} to={l.to} className="flex min-h-14 items-center gap-2 rounded-2xl border border-line bg-bg/40 px-3 text-sm font-semibold hover:border-accent/50">
                <Icon name={l.icon} size={18} className="shrink-0 text-accent-2" />
                {l.label}
              </Link>
            ))}
          </nav>
        </Card>

        <Card className="min-w-0 xl:col-span-2">
          <CardHeader icon="bolt" title="Spielwerte" meta="Nur aus Trainingsdaten – nie aus Körpermerkmalen" />
          <ul className="flex flex-col gap-3">
            {attrs.map((a) => (
              <li key={a.id}>
                <div className="flex items-center gap-3">
                  <span className="w-24 shrink-0 text-sm font-semibold">{a.label}</span>
                  <span className="flex flex-1 gap-1" aria-hidden="true">
                    {Array.from({ length: 10 }, (_, i) => (
                      <span key={i} className={`h-2.5 flex-1 rounded-full ${a.stage !== null && i < a.stage ? 'bg-gradient-to-r from-accent to-accent-2' : 'bg-bg/60'}`} />
                    ))}
                  </span>
                  <span className="w-12 text-right text-sm tabular-nums">{a.stage === null ? '–' : `${a.stage}/10`}</span>
                </div>
                <p className="mt-0.5 text-xs text-faint">{a.explanation}</p>
              </li>
            ))}
          </ul>
        </Card>

        <Card className="min-w-0 xl:col-span-2">
          <CardHeader icon="history" title="XP-Verlauf" meta="Jede Buchung mit Grund – auch Korrekturen und 0 XP" />
          <XpList ledger={ledger} />
        </Card>
        <div className="flex min-w-0 flex-col gap-4">
          <Card>
            <CardHeader icon="trophy" title="Level-Historie" />
            {history.length === 0 ? (
              <p className="text-sm text-faint">Noch kein Level-Aufstieg.</p>
            ) : (
              <ol className="flex flex-col gap-1 text-sm">
                {history.slice(0, 12).map((h) => (
                  <li key={h.level} className="flex justify-between gap-2">
                    <span>
                      Level {h.level}
                      {h.rankChanged && <Badge tone="accent">{h.rankChanged}</Badge>}
                    </span>
                    <span className="text-faint">{fmtDay(h.date)}</span>
                  </li>
                ))}
              </ol>
            )}
          </Card>
          <Card>
            <CardHeader icon="info" title="So entstehen XP" />
            <ul className="flex list-disc flex-col gap-1 pl-5 text-xs text-muted">
              <li>
                Einheit: {XP_RULES.workoutBase} + {XP_RULES.perSet} je Satz (max. {XP_RULES.maxSets}) + 1 je 3 Minuten (max. {XP_RULES.maxMinutes} min)
              </li>
              <li>Mit gemeldeten Schmerzen nur {XP_RULES.workoutBase} XP fürs Dokumentieren – Gesundheit geht vor</li>
              <li>Höchstens {XP_RULES.maxPerDay} Einheiten pro Tag und {XP_RULES.maxPer7Days} in 7 Tagen bringen XP – Erholung zählt mehr</li>
              <li>Verbesserter Rekord {XP_RULES.record} XP, Skill-Knoten {XP_RULES.skillData} XP (selbst bestätigt {XP_RULES.skillSelf}), Ziel {XP_RULES.goal} XP, Missionen und Erfolge laut Anzeige</li>
              <li>Ruhe, Krankheit und Pausen: nie Abzug</li>
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}

function XpList({ ledger }: { ledger: XpTransaction[] }) {
  const [all, setAll] = useState(false);
  if (ledger.length === 0) return <p className="text-sm text-faint">Noch keine XP – sie entstehen automatisch nach dem ersten Training.</p>;
  const shown = all ? ledger : ledger.slice(0, 12);
  return (
    <>
      <ul className="flex flex-col gap-1.5 text-sm">
        {shown.map((t) => (
          <li key={t.sourceKey} className="flex flex-wrap items-center gap-x-3 rounded-xl bg-bg/40 px-3 py-2">
            <span className="w-20 shrink-0 text-xs text-faint">{fmtDay(t.date)}</span>
            <span className="min-w-0 flex-1 break-words">
              {t.reason}
              {t.note && <span className="block text-xs text-faint">{t.note}</span>}
            </span>
            <span className={`font-semibold tabular-nums ${t.amount === 0 ? 'text-faint' : 'text-accent-2'}`}>+{t.amount} XP</span>
          </li>
        ))}
      </ul>
      {ledger.length > 12 && (
        <button type="button" className="mt-2 min-h-11 text-sm font-semibold text-accent-2" aria-expanded={all} onClick={() => setAll((v) => !v)}>
          {all ? 'Weniger anzeigen' : `Alle ${ledger.length} Buchungen`}
        </button>
      )}
    </>
  );
}
