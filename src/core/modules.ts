import type { IconName } from '@/ui/Icon';

/**
 * Module registry – single source of truth for every functional area.
 * Navigation, the "Bereiche" overview and the planned-area pages are derived
 * from it. Adding a module = adding a manifest entry + its route.
 * (No visible module manager – this is internal architecture only.)
 */
export interface ModuleManifest {
  id: string;
  title: string;
  description: string;
  icon: IconName;
  /** Roadmap version in which the module becomes usable. */
  release: `V${number}`;
  status: 'available' | 'planned';
  /** Route of an available module. */
  route?: string;
}

export const MODULES: readonly ModuleManifest[] = [
  { id: 'dashboard', title: 'Home-Dashboard', description: 'Persönliche Übersicht, frei anpassbar.', icon: 'home', release: 'V1', status: 'available', route: '/' },
  { id: 'profile', title: 'Profil', description: 'Persönliche Angaben, Ausrüstung, Ausgangswerte und Ziele.', icon: 'profile', release: 'V1', status: 'available', route: '/profil' },
  { id: 'settings', title: 'Einstellungen', description: 'Erscheinungsbild, Dashboard, Grafik und Coach-Name.', icon: 'settings', release: 'V1', status: 'available', route: '/einstellungen' },
  { id: 'data', title: 'Daten & Speicher', description: 'JSON-Export, Speicherstatus und vollständiges Zurücksetzen.', icon: 'shield', release: 'V1', status: 'available', route: '/einstellungen/daten' },
  { id: 'about', title: 'App-Info', description: 'Version, Kanal, Offline-Status und Netzwerkverbindungen.', icon: 'info', release: 'V1', status: 'available', route: '/info' },
  { id: 'training', title: 'Training Engine', description: 'Startplan, Live-Training, Timer, Historie und Kalender.', icon: 'training', release: 'V2', status: 'planned' },
  { id: 'calendar', title: 'Trainingskalender', description: 'Wochen- und Monatsplanung, Pausen, Verschieben.', icon: 'calendar', release: 'V2', status: 'planned' },
  { id: 'exercises', title: 'Übungsbibliothek', description: '300+ Übungen, Filter, eigener Übungseditor.', icon: 'grid', release: 'V3', status: 'planned' },
  { id: 'programs', title: 'Programme & Generator', description: 'Programmbibliothek, Workout Generator, Quick Training, Travel Mode.', icon: 'bolt', release: 'V3', status: 'planned' },
  { id: 'performance', title: 'Performance Center', description: 'Statistiken, Rekorde, Goal Manager, Rückblicke, GPS.', icon: 'analysis', release: 'V4', status: 'planned' },
  { id: 'rpg', title: 'RPG & Skill Tree', description: 'XP, Ränge, Missionen, Charakter, Inventar, Skill Tree.', icon: 'trophy', release: 'V5', status: 'planned' },
  { id: 'health', title: 'Health Center & Sleep Lab', description: 'Apple-Health-Import, Schlaf, Regeneration, Tagebuch.', icon: 'heart', release: 'V6', status: 'planned' },
  { id: 'nutrition', title: 'Nutrition Center', description: 'Barcode, OCR, Kochbuch, Planung, Einkaufsliste, Kochmodus.', icon: 'food', release: 'V7', status: 'planned' },
  { id: 'coach', title: 'Coach & KI-Control-Center', description: 'Regelbasierter Offline Coach und optionale lokale PC-KI.', icon: 'coach', release: 'V8', status: 'planned' },
  { id: 'bodylab', title: 'Body Lab & Techniklabor', description: '3D-Anatomie, Muskelkarte, Animationen, Pose-Erkennung.', icon: 'sparkle', release: 'V9', status: 'planned' },
  { id: 'widgets', title: 'Widgets & Erinnerungen', description: 'Scriptable-Widgets, Kurzbefehle, Erinnerungen, Backups.', icon: 'sliders', release: 'V10', status: 'planned' },
];

export const moduleById = (id: string) => MODULES.find((m) => m.id === id);
