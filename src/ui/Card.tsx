import type { ReactNode } from 'react';
import { Icon, type IconName } from './Icon';

export function Card({ children, className = '', as: Tag = 'section', label }: { children: ReactNode; className?: string; as?: 'section' | 'div' | 'article'; label?: string }) {
  return (
    <Tag className={`px-card p-5 ${className}`} aria-label={label}>
      {children}
    </Tag>
  );
}

export function CardHeader({ icon, title, meta, action }: { icon?: IconName; title: string; meta?: ReactNode; action?: ReactNode }) {
  return (
    <header className="mb-4 flex items-center gap-3">
      {icon && (
        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-accent/12 text-accent-2 ring-1 ring-accent/25">
          <Icon name={icon} size={19} />
        </span>
      )}
      <div className="min-w-0 flex-1">
        <h2 className="px-eyebrow !text-text/90">{title}</h2>
        {meta && <p className="mt-0.5 text-xs text-faint">{meta}</p>}
      </div>
      {action}
    </header>
  );
}

/** Honest empty state: says what is missing and when/how it becomes available. */
export function EmptyState({ icon, title, children }: { icon: IconName; title: string; children?: ReactNode }) {
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-dashed border-line-strong/80 bg-bg/40 p-4">
      <span className="mt-0.5 text-faint">
        <Icon name={icon} size={20} />
      </span>
      <div className="text-sm">
        <p className="font-medium text-text/90">{title}</p>
        {children && <div className="mt-1 text-muted">{children}</div>}
      </div>
    </div>
  );
}

export function Badge({ children, tone = 'accent' }: { children: ReactNode; tone?: 'accent' | 'muted' | 'success' | 'warning' }) {
  const tones = {
    accent: 'bg-accent/15 text-accent-2 ring-accent/30',
    muted: 'bg-surface-2 text-muted ring-line-strong',
    success: 'bg-success/12 text-success ring-success/30',
    warning: 'bg-warning/12 text-warning ring-warning/30',
  } as const;
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[0.7rem] font-semibold tracking-wide ring-1 ${tones[tone]}`}>
      {children}
    </span>
  );
}
