import type { ReactNode } from 'react';

export function PageHeader({ eyebrow, title, children, action }: { eyebrow?: string; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <header className="mb-6 flex items-end justify-between gap-4">
      <div className="min-w-0">
        {eyebrow && <p className="px-eyebrow mb-2">{eyebrow}</p>}
        <h1 className="px-display text-4xl sm:text-5xl">{title}</h1>
        {children && <div className="mt-2 max-w-2xl text-sm text-muted">{children}</div>}
      </div>
      {action}
    </header>
  );
}
