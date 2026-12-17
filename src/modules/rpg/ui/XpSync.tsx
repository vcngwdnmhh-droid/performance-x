import { useEffect, useMemo, useState } from 'react';
import { useRpgProfile, useXpLedger } from '@/db/rpgHooks';
import { applyXpWrites, markLevelSeen, newRpgProfile } from '@/db/rpgRepository';
import { db } from '@/db/database';
import { Button, ButtonLink } from '@/ui/Button';
import { Dialog } from '@/ui/Dialog';
import { DEFAULT_LOOK } from '../inventory';
import { levelForXp, rankForLevel } from '../progression';
import { useMotionAllowed, useRpgData } from '../useRpg';
import { planXp, reconcile, totalXp } from '../xp';

/**
 * Keeps the XP ledger in sync with the data (idempotent, ADR-024) and
 * celebrates new levels once. Loaded lazily after the first paint.
 */
export default function XpSync() {
  const data = useRpgData();
  const ledger = useXpLedger();
  const profile = useRpgProfile();
  const motion = useMotionAllowed();
  const [error, setError] = useState(false);

  const writes = useMemo(() => (data && ledger ? reconcile(ledger, planXp(data.d, data.f), new Date()) : []), [data, ledger]);

  useEffect(() => {
    if (!writes.length) return;
    applyXpWrites(writes).catch(() => setError(true));
  }, [writes]);

  useEffect(() => {
    if (profile === null) void db.rpgProfile.put(newRpgProfile(DEFAULT_LOOK)).catch(() => undefined);
  }, [profile]);

  if (error || !ledger || !profile || writes.length) return null;
  const level = levelForXp(totalXp(ledger)).level;
  if (level <= profile.seenLevel) return null;
  const rank = rankForLevel(level);
  const rankUp = rankForLevel(profile.seenLevel).id !== rank.id;
  const close = () => void markLevelSeen(level, profile);
  return (
    <Dialog
      open
      onClose={close}
      title={rankUp ? 'Neuer Rang!' : 'Level aufgestiegen!'}
      footer={
        <>
          <Button variant="ghost" onClick={close}>
            Schließen
          </Button>
          <ButtonLink to="/rpg" icon="trophy" onClick={close}>
            Zum Charakter
          </ButtonLink>
        </>
      }
    >
      <div className="relative overflow-hidden py-6 text-center" role="status">
        <div className={`pointer-events-none absolute inset-0 m-auto size-56 rounded-full bg-accent/30 blur-3xl ${motion ? 'animate-pulse' : ''}`} aria-hidden="true" />
        <p className={`px-display relative text-8xl ${motion ? 'px-rise' : ''}`}>{level}</p>
        <p className="relative mt-2 text-lg font-semibold">{rankUp ? `Rang: ${rank.name}` : `Level ${level} erreicht`}</p>
        <p className="relative mt-2 text-sm text-muted">Verdient mit dokumentiertem Training – Erholung inklusive.</p>
      </div>
    </Dialog>
  );
}
