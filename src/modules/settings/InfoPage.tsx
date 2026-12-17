import { APP_CHANNEL, APP_VERSION, BUILD_TIME, CHANNEL_LABEL } from '@/core/env';
import { formatDateTime } from '@/core/dates';
import { DB_NAME } from '@/db/database';
import { useOnline } from '@/app/useOnline';
import { Badge, Card, CardHeader } from '@/ui/Card';
import { PageHeader } from '@/ui/PageHeader';
import { LogoMark } from '@/ui/Logo';

const OFFLINE_ROWS: [string, boolean][] = [
  ['Dashboard, Profil, Einstellungen', true],
  ['Daten-Export', true],
  ['Training, Bibliothek, Statistiken (ab V2–V4)', true],
  ['Barcode-Abfragen, neue Kartenkacheln (ab V4/V7)', false],
  ['Lokale PC-KI (ab V8, PC muss erreichbar sein)', false],
];

export function InfoPage() {
  const online = useOnline();
  return (
    <div>
      <PageHeader eyebrow="App-Info" title="Performance X" />
      <div className="grid gap-4 xl:grid-cols-2">
        <Card>
          <div className="flex items-center gap-4">
            <LogoMark size={56} />
            <div>
              <p className="px-display text-2xl">Version {APP_VERSION}</p>
              <p className="text-sm text-muted">
                Kanal: {CHANNEL_LABEL[APP_CHANNEL]} · Build {formatDateTime(BUILD_TIME)}
              </p>
              <p className="mt-1 text-xs text-faint">Datenbank: {DB_NAME}</p>
            </div>
          </div>
          <p className="mt-4">{online ? <Badge tone="success">Online</Badge> : <Badge tone="warning">Offline</Badge>}</p>
        </Card>
        <Card>
          <CardHeader icon="wifiOff" title="Offline verfügbar" />
          <ul className="flex flex-col gap-2 text-sm">
            {OFFLINE_ROWS.map(([label, ok]) => (
              <li key={label} className="flex items-center justify-between gap-3">
                <span className="text-muted">{label}</span>
                <Badge tone={ok ? 'success' : 'muted'}>{ok ? 'offline' : 'benötigt Netz'}</Badge>
              </li>
            ))}
          </ul>
        </Card>
        <Card className="xl:col-span-2">
          <CardHeader icon="shield" title="Datenschutz & Netzwerk" />
          <ul className="list-disc space-y-1.5 pl-5 text-sm text-muted">
            <li>Keine Konten, keine Tracker, keine Analytics, keine Werbung.</li>
            <li>Alle persönlichen Daten werden lokal in IndexedDB gespeichert.</li>
            <li>Version {APP_VERSION} baut ausschließlich Verbindungen zur eigenen Adresse auf (App-Dateien und Updates). Eine Content Security Policy blockiert alle anderen Ziele.</li>
            <li>Künftige externe Verbindungen (Open Food Facts, Kartenkacheln, eigener KI-Server) werden in SECURITY.md dokumentiert und in der App gekennzeichnet.</li>
          </ul>
        </Card>
      </div>
    </div>
  );
}
