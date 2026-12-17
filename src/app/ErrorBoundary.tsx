import { Component, type ErrorInfo, type ReactNode } from 'react';
import { hideSplash } from './splash';

interface State {
  error: Error | null;
}

/**
 * Last line of defence. Shows a calm error screen instead of a blank page.
 * Never logs personal data – only the error message and component stack.
 */
export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  override state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  override componentDidCatch(error: Error, info: ErrorInfo) {
    hideSplash();
    console.error('PERFORMANCE X Fehler:', error.message, info.componentStack);
  }

  override render() {
    if (!this.state.error) return this.props.children;
    const storageHint = /indexeddb|database|dexie|quota/i.test(this.state.error.message);
    return (
      <div className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-4 p-6">
        <h1 className="px-display text-4xl">Etwas ist schiefgelaufen</h1>
        <p className="text-sm text-muted">
          {storageHint
            ? 'Der lokale Speicher konnte nicht geöffnet werden. Im privaten Modus mancher Browser ist IndexedDB nicht verfügbar.'
            : 'Ein unerwarteter Fehler ist aufgetreten. Deine gespeicherten Daten wurden nicht verändert.'}
        </p>
        <pre className="overflow-auto rounded-xl bg-surface p-3 text-xs text-faint">{this.state.error.message}</pre>
        <button type="button" className="min-h-12 rounded-2xl bg-accent px-5 font-semibold text-accent-ink" onClick={() => window.location.reload()}>
          Neu laden
        </button>
      </div>
    );
  }
}
