import { useState } from 'react';
import { Link } from 'react-router';
import { useExerciseIndex } from '@/db/exerciseHooks';
import { Card, EmptyState } from '@/ui/Card';
import { TextField } from '@/ui/Form';
import { Icon } from '@/ui/Icon';
import { PageHeader } from '@/ui/PageHeader';
import { animatedExerciseIds } from '../motion/motions';

/** All exercises that have an animation. The player itself sits on the exercise page. */
export function MotionListPage() {
  const index = useExerciseIndex();
  const [query, setQuery] = useState('');
  if (!index) return <div className="h-40 animate-pulse rounded-3xl bg-surface/60" aria-busy="true" aria-label="Lädt" />;
  const all = animatedExerciseIds()
    .flatMap((id) => index.get(id) ?? [])
    .sort((a, b) => a.name.localeCompare(b.name, 'de'));
  const q = query.trim().toLowerCase();
  const list = q ? all.filter((e) => `${e.name} ${e.nameEn}`.toLowerCase().includes(q)) : all;
  const total = [...index.values()].filter((e) => !e.custom).length;
  return (
    <div>
      <PageHeader eyebrow="Body Lab" title="Übungsanimationen">
        {all.length} von {total} Übungen haben eine 3D-Animation. Die übrigen bleiben bei der Textanleitung, bis es eine geprüfte Bewegung gibt.
      </PageHeader>
      <Card className="mb-4">
        <TextField label="Suche" value={query} onChange={setQuery} maxLength={40} />
      </Card>
      {list.length === 0 ? (
        <EmptyState icon="search" title="Keine Animation gefunden">
          Vielleicht gibt es die Übung in der Bibliothek mit Textanleitung.
        </EmptyState>
      ) : (
        <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
          {list.map((e) => (
            <li key={e.id}>
              <Link to={`/uebungen/${e.id}`} className="px-card flex min-h-14 items-center gap-3 px-4 py-2 transition hover:border-accent/50">
                <Icon name="play" size={18} className="text-accent-2" />
                <span className="min-w-0 flex-1 font-medium break-words">{e.name}</span>
                <Icon name="chevronRight" size={18} className="text-faint" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
