import { Link } from 'react-router';
import { MODULES } from '@/core/modules';
import { Badge } from '@/ui/Card';
import { Icon } from '@/ui/Icon';
import { PageHeader } from '@/ui/PageHeader';

export function AreasPage() {
  const available = MODULES.filter((m) => m.status === 'available');
  const planned = MODULES.filter((m) => m.status === 'planned');
  return (
    <div>
      <PageHeader eyebrow="Menü" title="Alle Bereiche">
        Verfügbare Bereiche sind direkt erreichbar. Geplante Bereiche zeigen, in welcher Version sie erscheinen.
      </PageHeader>
      <h2 className="px-eyebrow mb-3">Verfügbar</h2>
      <ul className="mb-8 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {available.map((m) => (
          <li key={m.id}>
            <Link to={m.route ?? '/'} className="px-card flex min-h-20 items-center gap-4 p-4 transition hover:border-accent/50">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-accent/12 text-accent-2 ring-1 ring-accent/25">
                <Icon name={m.icon} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{m.title}</span>
                <span className="block text-xs text-muted">{m.description}</span>
              </span>
              <Icon name="chevronRight" size={18} className="text-faint" />
            </Link>
          </li>
        ))}
      </ul>
      <h2 className="px-eyebrow mb-3">In Entwicklung</h2>
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {planned.map((m) => (
          <li key={m.id} className="flex min-h-20 items-center gap-4 rounded-[22px] border border-dashed border-line-strong p-4">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-surface-2 text-faint">
              <Icon name={m.icon} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-semibold text-text/80">{m.title}</span>
              <span className="block text-xs text-faint">{m.description}</span>
            </span>
            <Badge tone="muted">{m.release}</Badge>
          </li>
        ))}
      </ul>
    </div>
  );
}
