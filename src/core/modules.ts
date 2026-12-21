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
  { id: 'training', title: 'Training Engine', description: 'Startplan, Live-Training, Timer, Check-in und Anpassungen.', icon: 'training', release: 'V2', status: 'available', route: '/training' },
  { id: 'calendar', title: 'Trainingskalender', description: 'Monatsansicht, Pausen, Verschieben, Zusatztrainings.', icon: 'calendar', release: 'V2', status: 'available', route: '/training/kalender' },
  { id: 'history', title: 'Trainingsverlauf', description: 'Abgeschlossene Einheiten, Details und Nachträge.', icon: 'history', release: 'V2', status: 'available', route: '/training/verlauf' },
  { id: 'templates', title: 'Vorlagen & Pläne', description: 'Einheiten bearbeiten, Wochenplan, Änderungsprotokoll.', icon: 'list', release: 'V2', status: 'available', route: '/training/vorlagen' },
  { id: 'exercises', title: 'Übungsbibliothek', description: '300+ Übungen, Filter, eigener Übungseditor mit Medien.', icon: 'grid', release: 'V3', status: 'available', route: '/uebungen' },
  { id: 'programs', title: 'Programme', description: 'Fertige Wochenstrukturen für deine Ausrüstung.', icon: 'bolt', release: 'V3', status: 'available', route: '/training/programme' },
  { id: 'generator', title: 'Generator & Travel Mode', description: 'Workouts nach Zeit, Schwerpunkt und Ausrüstung.', icon: 'sparkle', release: 'V3', status: 'available', route: '/training/generator' },
  { id: 'tests', title: 'Leistungstests', description: 'Freiwillige Tests, Vergleich nur mit dir selbst.', icon: 'target', release: 'V3', status: 'available', route: '/training/tests' },
  { id: 'performance', title: 'Performance Center', description: 'Statistiken, Heatmap, Belastung, Muskelgruppen.', icon: 'analysis', release: 'V4', status: 'available', route: '/analyse' },
  { id: 'records', title: 'Rekorde', description: 'Automatisch aus deinen Sätzen, plus manuelle Rekorde.', icon: 'trophy', release: 'V4', status: 'available', route: '/analyse/rekorde' },
  { id: 'goals', title: 'Ziele', description: 'Leistungsziele mit Zwischenzielen – ohne Gewichtsziele.', icon: 'target', release: 'V4', status: 'available', route: '/analyse/ziele' },
  { id: 'wrapped', title: 'Rückblick', description: 'Woche, Monat, Jahr – nur echte Daten.', icon: 'sparkle', release: 'V4', status: 'available', route: '/analyse/rueckblick' },
  { id: 'tracks', title: 'Strecken & GPS', description: 'GPS-Aufzeichnung, GPX-Import, Höhenprofil – ohne Online-Karte.', icon: 'map', release: 'V4', status: 'available', route: '/analyse/strecken' },
  { id: 'export', title: 'Export & Bericht', description: 'CSV, JSON und PDF-Bericht über die Druckfunktion.', icon: 'download', release: 'V4', status: 'available', route: '/analyse/export' },
  { id: 'rpg', title: 'Charakter & Rang', description: 'XP, Level, Ränge, Spielwerte, 3D-Charakter, Titel.', icon: 'trophy', release: 'V5', status: 'available', route: '/rpg' },
  { id: 'missions', title: 'Missionen', description: 'Wochen-, Monats- und Saison-Missionen ohne Strafen.', icon: 'flag', release: 'V5', status: 'available', route: '/rpg/missionen' },
  { id: 'skilltree', title: 'Skill Tree', description: 'Sechs Zweige mit Progressionen und Sicherheitsinfos.', icon: 'sparkle', release: 'V5', status: 'available', route: '/rpg/skills' },
  { id: 'achievements', title: 'Erfolge', description: 'Abzeichen und Titel mit festen Bedingungen.', icon: 'trophy', release: 'V5', status: 'available', route: '/rpg/erfolge' },
  { id: 'character', title: 'Charakter & Inventar', description: 'Aussehen anpassen, freigeschaltete Kleidung.', icon: 'edit', release: 'V5', status: 'available', route: '/rpg/charakter' },
  { id: 'health', title: 'Health Center', description: 'Erholung gegen deine eigenen Werte, Ruhepuls, HRV, Schritte.', icon: 'heart', release: 'V6', status: 'available', route: '/gesundheit' },
  { id: 'sleep', title: 'Sleep Lab', description: 'Schlafdauer, Zeiten, Regelmäßigkeit, Phasen als Schätzung.', icon: 'moon', release: 'V6', status: 'available', route: '/gesundheit/schlaf' },
  { id: 'diary', title: 'Gesundheitstagebuch', description: 'Energie, Stimmung, Stress, Muskelkater, Krankheit – alles freiwillig.', icon: 'edit', release: 'V6', status: 'available', route: '/gesundheit/tagebuch' },
  { id: 'healthImport', title: 'Apple Health & Kurzbefehle', description: 'Import im Hintergrund, Vorschau, keine Duplikate.', icon: 'upload', release: 'V6', status: 'available', route: '/gesundheit/import' },
  { id: 'lab', title: 'Analyselabor', description: 'Messwerte vergleichen – ohne Kausalbehauptungen.', icon: 'analysis', release: 'V6', status: 'available', route: '/gesundheit/labor' },
  { id: 'nutrition', title: 'Nutrition Center', description: 'Ideen, Vorlieben und alles rund ums Essen – ohne Kalorienzählen.', icon: 'food', release: 'V7', status: 'available', route: '/ernaehrung' },
  { id: 'cookbook', title: 'Kochbuch', description: 'Rezepte mit Portionen, Kochmodus und eigenen Rezepten.', icon: 'food', release: 'V7', status: 'available', route: '/ernaehrung/rezepte' },
  { id: 'mealplan', title: 'Mahlzeitenplan', description: 'Woche, Monat und Meal Prep.', icon: 'calendar', release: 'V7', status: 'available', route: '/ernaehrung/plan' },
  { id: 'shopping', title: 'Einkaufsliste', description: 'Einfache Liste, auf Wunsch aus Rezepten befüllt.', icon: 'list', release: 'V7', status: 'available', route: '/ernaehrung/einkauf' },
  { id: 'foodscan', title: 'Produkte & Scanner', description: 'Barcode, Produktsuche und Etikett lesen.', icon: 'search', release: 'V7', status: 'available', route: '/ernaehrung/scan' },
  { id: 'coach', title: 'Coach & KI-Control-Center', description: 'Regelbasierter Offline Coach und optionale lokale PC-KI.', icon: 'coach', release: 'V8', status: 'planned' },
  { id: 'bodylab', title: '3D Body Lab', description: 'Muskeln, Knochen, Sehnen und Gelenke zum Drehen und Antippen.', icon: 'sparkle', release: 'V9', status: 'available', route: '/bodylab' },
  { id: 'musclemap', title: 'Muskelkarte', description: 'Welche Muskelgruppen du wie oft trainiert hast.', icon: 'flame', release: 'V9', status: 'available', route: '/bodylab/muskelkarte' },
  { id: 'animations', title: 'Übungsanimationen', description: 'Bewegungen in 3D mit Zeitlupe und Phasen.', icon: 'play', release: 'V9', status: 'available', route: '/bodylab/animationen' },
  { id: 'technique', title: 'Techniklabor', description: 'Wiederholungen zählen und Winkel schätzen, ohne Aufnahme.', icon: 'target', release: 'V9', status: 'available', route: '/bodylab/technik' },
  { id: 'widgets', title: 'Widgets & Erinnerungen', description: 'Scriptable-Widgets, Kurzbefehle, Erinnerungen, Backups.', icon: 'sliders', release: 'V10', status: 'planned' },
];

export const moduleById = (id: string) => MODULES.find((m) => m.id === id);
