import { moduleById } from '@/core/modules';
import { ButtonLink } from '@/ui/Button';
import { Badge } from '@/ui/Card';
import { Icon } from '@/ui/Icon';
import { PageHeader } from '@/ui/PageHeader';

/**
 * Honest placeholder for navigation targets whose module is not built yet.
 * It shows no fake controls – only what is planned and when.
 */
export function PlannedPage({ moduleId, related = [] }: { moduleId: string; related?: string[] }) {
  const module = moduleById(moduleId);
  if (!module) return null;
  const others = related.map(moduleById).filter((m) => m !== undefined);
  return (
    <div>
      <PageHeader eyebrow={`Geplant für ${module.release}`} title={module.title}>
        {module.description}
      </PageHeader>
      <div className="px-card relative overflow-hidden p-6 sm:p-8">
        <div className="pointer-events-none absolute -top-20 -right-20 size-64 rounded-full bg-accent/15 blur-3xl" aria-hidden="true" />
        <span className="flex size-14 items-center justify-center rounded-2xl bg-accent/12 text-accent-2 ring-1 ring-accent/25">
          <Icon name={module.icon} size={28} />
        </span>
        <h2 className="px-display mt-5 text-2xl">Dieser Bereich ist noch nicht verfügbar</h2>
        <p className="mt-2 max-w-xl text-sm text-muted">
          PERFORMANCE X wird in zehn getesteten Versionen aufgebaut. Statt unfertiger Attrappen erscheint dieser Bereich erst, wenn er vollständig funktioniert und geprüft ist.
        </p>
        {others.length > 0 && (
          <ul className="mt-6 flex flex-col gap-2">
            {others.map((m) => (
              <li key={m.id} className="flex items-center gap-3 text-sm text-muted">
                <Icon name={m.icon} size={18} className="text-faint" />
                <span className="flex-1">{m.title}</span>
                <Badge tone="muted">{m.release}</Badge>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-8 flex flex-wrap gap-3">
          <ButtonLink to="/" icon="home">
            Zum Dashboard
          </ButtonLink>
          <ButtonLink to="/bereiche" variant="ghost" icon="grid">
            Alle Bereiche
          </ButtonLink>
        </div>
      </div>
    </div>
  );
}
