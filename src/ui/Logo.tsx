import { useId } from 'react';

/** PERFORMANCE X mark: a split "X" – one solid blade, one interrupted blade (motion / evolution). */
export function LogoMark({ size = 32, className = '' }: { size?: number; className?: string }) {
  const id = useId();
  return (
    <svg
      width={size}
      height={size}
      viewBox="112 112 288 288"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={`${id}-b`} x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="var(--px-accent)" />
          <stop offset="1" stopColor="var(--px-accent-2)" />
        </linearGradient>
      </defs>
      <polygon points="112,112 184,112 247,196 175,196" fill="#e8f0ff" />
      <polygon points="265,316 337,316 400,400 328,400" fill="#e8f0ff" />
      <polygon points="112,400 184,400 400,112 328,112" fill={`url(#${id}-b)`} />
    </svg>
  );
}

export function Wordmark({ compact = false }: { compact?: boolean }) {
  return (
    <span className="flex items-center gap-2.5" aria-label="PERFORMANCE X">
      <LogoMark size={compact ? 26 : 30} />
      <span className="px-display text-[1.35rem] tracking-[0.08em]" aria-hidden="true">
        Performance<span className="px-gradient-text ml-1">X</span>
      </span>
    </span>
  );
}
