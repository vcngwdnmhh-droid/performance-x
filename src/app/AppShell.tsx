import type { ReactNode } from 'react';
import { NavLink, Link } from 'react-router';
import { PRIMARY_NAV } from './navigation';
import { Icon } from '@/ui/Icon';
import { Wordmark, LogoMark } from '@/ui/Logo';
import { APP_CHANNEL, APP_VERSION, CHANNEL_LABEL } from '@/core/env';
import { useOnline } from './useOnline';

function OfflineBadge() {
  const online = useOnline();
  if (online) return null;
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-warning/12 px-3 py-1 text-xs font-semibold text-warning ring-1 ring-warning/30" role="status">
      <Icon name="wifiOff" size={14} /> Offline – lokale Daten verfügbar
    </span>
  );
}

function Sidebar() {
  const secondary = [
    { to: '/bereiche', label: 'Alle Bereiche', icon: 'grid' as const },
    { to: '/einstellungen', label: 'Einstellungen', icon: 'settings' as const },
    { to: '/info', label: 'App-Info', icon: 'info' as const },
  ];
  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `group flex min-h-11 items-center gap-3 rounded-xl px-3 text-[0.95rem] font-medium transition ${
      isActive ? 'bg-accent/14 text-text ring-1 ring-accent/30' : 'text-muted hover:bg-surface-2/70 hover:text-text'
    }`;
  return (
    <aside className="px-no-print sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-line bg-bg-2/60 px-4 py-6 backdrop-blur-xl lg:flex">
      <Link to="/" className="mb-8 px-2" aria-label="PERFORMANCE X – Home">
        <Wordmark />
      </Link>
      <nav aria-label="Hauptnavigation" className="flex flex-col gap-1">
        {PRIMARY_NAV.map((item) => (
          <NavLink key={item.to} to={item.to} end={item.to === '/'} className={linkClass}>
            <Icon name={item.icon} size={20} />
            {item.label}
          </NavLink>
        ))}
      </nav>
      <p className="px-eyebrow mt-8 mb-2 px-3 !text-[0.65rem]">Mehr</p>
      <nav aria-label="Weitere Bereiche" className="flex flex-col gap-1">
        {secondary.map((item) => (
          <NavLink key={item.to} to={item.to} className={linkClass}>
            <Icon name={item.icon} size={20} />
            {item.label}
          </NavLink>
        ))}
      </nav>
      <div className="mt-auto px-3 text-xs text-faint">
        <p className="px-display text-sm tracking-[0.2em] text-muted">Train. Evolve. Perform.</p>
        <p className="mt-1">
          v{APP_VERSION} · {CHANNEL_LABEL[APP_CHANNEL]}
        </p>
      </div>
    </aside>
  );
}

function BottomNav() {
  return (
    <nav
      aria-label="Hauptnavigation"
      className="px-no-print px-safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-line bg-bg/80 backdrop-blur-2xl lg:hidden"
    >
      <ul className="mx-auto grid max-w-lg grid-cols-5">
        {PRIMARY_NAV.map((item) => (
          <li key={item.to}>
            <NavLink
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `relative flex min-h-16 flex-col items-center justify-center gap-1 text-[0.68rem] font-semibold tracking-wide transition ${
                  isActive ? 'text-text' : 'text-faint hover:text-muted'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className={`absolute top-0 h-0.5 w-8 rounded-full bg-gradient-to-r from-accent to-accent-2 transition-opacity ${isActive ? 'opacity-100' : 'opacity-0'}`}
                    aria-hidden="true"
                  />
                  <Icon name={item.icon} size={23} className={isActive ? 'text-accent-2' : ''} />
                  {item.label}
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function MobileTopBar() {
  return (
    <div className="px-no-print px-safe-top sticky top-0 z-20 border-b border-line/60 bg-bg/70 backdrop-blur-2xl lg:hidden">
      <div className="flex h-14 items-center justify-between px-4">
        <Link to="/" aria-label="PERFORMANCE X – Home" className="flex items-center gap-2">
          <LogoMark size={24} />
          <span className="px-display text-lg tracking-[0.1em]">
            Performance<span className="px-gradient-text ml-0.5">X</span>
          </span>
        </Link>
        <div className="flex items-center gap-1">
          <NavLink to="/bereiche" aria-label="Alle Bereiche" className="inline-flex size-11 items-center justify-center rounded-xl text-muted hover:text-text">
            <Icon name="grid" size={21} />
          </NavLink>
          <NavLink to="/einstellungen" aria-label="Einstellungen" className="inline-flex size-11 items-center justify-center rounded-xl text-muted hover:text-text">
            <Icon name="settings" size={21} />
          </NavLink>
        </div>
      </div>
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-accent focus:px-4 focus:py-2 focus:text-accent-ink">
        Zum Inhalt springen
      </a>
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <MobileTopBar />
        <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 pt-6 pb-[calc(env(safe-area-inset-bottom)+96px)] sm:px-6 lg:px-10 lg:pt-10 lg:pb-12">
          <div className="mb-4 flex justify-end empty:hidden">
            <OfflineBadge />
          </div>
          {children}
        </main>
      </div>
      <BottomNav />
    </div>
  );
}
