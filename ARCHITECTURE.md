# Architektur – PERFORMANCE X

Stand: V9 3D Body Lab (0.9.0)

## Überblick

```
┌──────────────────────────── Browser / iOS Home-Screen-Web-App ────────────────────────────┐
│  React UI (src/app, src/ui, src/modules/*)                                                │
│        │ Hooks (useLiveQuery)            │ Repositories (validiert mit Zod)               │
│        ▼                                 ▼                                                │
│  Dexie ──► IndexedDB  "performance-x-<kanal>"   (alle persönlichen Daten, lokal)          │
│                                                                                           │
│  Service Worker (Workbox, generateSW) ──► Cache "performance-x-<kanal>-…" (App-Dateien)   │
└───────────────────────────────────────────────────────────────────────────────────────────┘
          │ nur App-Dateien & Updates (V1)          später, optional & gekennzeichnet:
          ▼                                         Open Food Facts (V7), Kartenkacheln (V4),
   GitHub Pages (statisch, HTTPS)                   eigener PC-KI-Gateway im privaten Netz (V8)
```

Keine eigenen Server, keine Konten. Die App ist vollständig statisch; alle Logik läuft im Browser.

## Technologie-Stack (geprüft am 17.12.2026)

| Technologie | Version | Zweck | Lizenz |
|---|---|---|---|
| React | 19.3 | UI | MIT |
| React Router | 8.5 (Declarative Mode, `HashRouter`) | Routing | MIT |
| Vite | 8.4 | Build/Dev | MIT |
| TypeScript | 6.0 (strict) | Typen | Apache-2.0 |
| Tailwind CSS | 4.3 | Designsystem (Tokens via CSS-Variablen) | MIT |
| Dexie + dexie-react-hooks | 4.4 | IndexedDB | Apache-2.0 |
| Zod | 4.6 | Validierung | MIT |
| vite-plugin-pwa / Workbox | 2.0 / 7.4 | Manifest, Service Worker | MIT |
| zxing-wasm | 3.1 | Barcode (Worker, bei Bedarf geladen) | MIT (ZXing-C++ Apache-2.0) |
| tesseract.js + Sprachdaten Deutsch | 7.0 | OCR (bei Bedarf geladen) | Apache-2.0 |
| @mediapipe/tasks-vision | **0.10.21, angeheftet** | Pose-Erkennung (bei Bedarf geladen) | Apache-2.0 |
| Vitest + Testing Library + fake-indexeddb | 5.1 | Unit/Integration | MIT / Apache-2.0 |
| Playwright | 1.66 | E2E | Apache-2.0 |
| ESLint + typescript-eslint | 10 / 8.76 | Lint | MIT |
| Barlow Condensed (Fontsource) | 5.3 | Display-Schrift (lokal gebündelt) | OFL-1.1 |

Bewusst noch **nicht** installiert (erst in ihrer Version, um Bundle und Angriffsfläche klein zu halten): ECharts (V4), Leaflet/MapLibre (V4). Begründung: ADR-003. TypeScript 7 (nativer Compiler) wird noch nicht von typescript-eslint unterstützt → TS 6.0 (ADR-004).

## Verzeichnisstruktur

```
src/
  app/            App-Rahmen: Router, Gate (Onboarding vs. App), AppShell (Sidebar/Bottom-Nav),
                  Update-Prompt, Fehlergrenze, Splash-Steuerung, Appearance-Hook
  core/           Modul-unabhängige Bausteine: env (Version/Kanal), dates, ids, Modulregister
  db/             Dexie-Datenbank, Repositories, Backup, Storage-Status, React-Hooks
  validation/     Zod-Schemas + Kataloge (Ziele, Ausrüstung, Aktivitäten, Themes …)
  ui/             Designsystem-Komponenten (Button, Card, Form, Icon, Logo, Progress, Toast)
  styles/         Tailwind-Einstieg + Design-Tokens (Themes, Akzente, Motion)
  modules/
    onboarding/   Ersteinrichtung (Schritte, Profil-Import)
    dashboard/    Home-Dashboard, Widget-Register, Layout-Logik
    profile/      Profilseite + wiederverwendbare Formularabschnitte
    settings/     Einstellungen, Daten & Speicher, App-Info
    menu/         „Alle Bereiche“
    planned/      Ehrliche Seite für noch nicht gebaute Module
    rpg/          Progression (XP-Kurve, Ränge) – reine Logik
tests/unit        Vitest (jsdom + fake-indexeddb)
tests/e2e         Playwright gegen den Produktions-Build (inkl. Service Worker & Offline)
public/           Statische Assets (Icons, Favicon)
scripts/          Icon-Generator, Lizenzprüfung
integrations/     apple-health / shortcuts / scriptable (Anleitungen & Skripte ab V6/V10)
ai-server/        Lokaler, abgesicherter KI-Gateway (ab V8)
assets/           Quell-Assets (3D-Modelle, Animationen, Sounds) – siehe docs/ASSETS.md
docs/             Entscheidungen, Machbarkeit, Release Reports, Testanleitungen
```

**Abweichung vom Vorschlag des Master-Prompts:** kein npm-Workspace-Monorepo (`apps/`, `packages/`), sondern *ein* Paket mit klaren Ordnergrenzen. Begründung in ADR-001: Für eine einzelne App ohne zweiten Konsumenten bringt ein Monorepo nur Build-Komplexität. Die Grenzen (`core`, `db`, `validation`, `ui`, `modules/*`) entsprechen den vorgeschlagenen Paketen und können später ohne Umbau in Workspaces ausgelagert werden.

## Modularität

- **Modulregister** (`src/core/modules.ts`): Jedes Fachmodul hat ein Manifest (id, Titel, Icon, Release-Version, Status, Route). Navigation, „Alle Bereiche“ und Platzhalterseiten werden daraus abgeleitet. Kein sichtbarer Module Manager.
- **Widget-Register** (`src/modules/dashboard/widgets.tsx`): Ein Widget = `{ id, title, icon, span, render(ctx) }`. Neue Widgets erscheinen automatisch im Dashboard (an das gespeicherte Layout angehängt, `normalizeLayout`), ohne Nutzeranpassungen zu verlieren.
- **Kataloge** (`src/validation/profile.ts`, `settings.ts`): stabile IDs + deutsche Labels; erweiterbar durch Anhängen.
- **Abhängigkeitsrichtung:** `modules → (db, validation, core, ui)`; `db → validation, core`; `ui → core` (nur Typen). Module importieren voneinander nur öffentliche Funktionen/Typen.
- **Training (V2/V3):** reine Logik ohne React in `src/modules/training/` (`session.ts` Live-Engine, `calendar.ts` Kalender/Serie, `plan.ts` Startplan, `generator.ts`, `rules.ts` Anpassungen, `programs.ts`, `perfTests.ts`), alle Funktionen mit `now`-Parameter und Unit-Tests; Oberfläche in `ui/`. Übungsdaten (311) in `src/modules/exercises/data/` – nur über Lazy-Routen geladen, damit das Start-Bundle klein bleibt (`calendar.ts` und `trainingHooks.ts` importieren keine Übungsdaten).
- **Performance Center (V4):** reine Logik in `src/modules/performance/` (`stats.ts`, `records.ts` – Rekorde werden berechnet, nicht gespeichert, `goals.ts`, `wrapped.ts`, `gps.ts`, `exportData.ts`), GPS-Recorder als Singleton (`gpsRecorder.ts`, läuft über Seitenwechsel weiter). Diagramme als eigene SVG-Komponenten (`src/ui/charts.tsx`, ADR-019). Routen unter `/analyse/…`.
- **RPG (V5):** reine Regeln in `src/modules/rpg/` (`engine.ts` Wochen/Serien, `xp.ts` XP-Regeln + Ledger-Abgleich, `missions.ts`, `achievements.ts`, `skillTree.ts`, `attributes.ts`, `inventory.ts`, `progression.ts`). `XpSync` läuft global (lazy) und gleicht den Ledger idempotent mit den Daten ab. 3D-Charakter: Three.js ohne Wrapper (`ui/characterScene.ts`), nur auf Charakterseiten nachgeladen; 2D-SVG-Fallback.
- **Health (V6):** `src/modules/health/` – `zip.ts` (ZIP/ZIP64-Leser mit DecompressionStream), `appleXml.ts` (Streaming-Parser, kein DOM), `aggregate.ts` (Tageswerte, Quellenpriorität, Schlafnächte), `importRun.ts` + `importWorker.ts` (Web Worker), `analysis.ts` (Sleep Lab, Erholung, Labor). Geschrieben wird erst nach Bestätigung im Hauptthread (`healthRepository.commitHealthImport`).
- **Nutrition (V7):** `src/modules/nutrition/` – `logic.ts` (Filter, Mengen, Allergen-Hinweise, Einkauf, Prüfziffer), `catalog.ts` (Rezepte), `generator.ts` (Regeln), `off.ts` (Open Food Facts), `scan.ts` + `barcodeWorker.ts` (Barcode, OCR), `ocrParse.ts` (Etikett-Text), `mealAnalyzer.ts` (Schnittstelle V8). Die OCR-Dateien legt das Vite-Plugin `px-ocr-assets` unter `ocr/<version>/` ab; der Service Worker speichert sie und die Scanner-WASM erst bei der ersten Nutzung.
- **Body Lab (V9):** `src/modules/bodylab/` – `structures.ts` (Anatomie-Texte), `anatomyFile.ts` (Leser für `public/bodylab/*.bin`, erzeugt von `scripts/build-anatomy.mjs`), `muscleMap.ts`, `motion/` (`rig.ts` inverse Kinematik, `motions.ts` Bewegungen, `player.ts` Zeitachse), `technique/` (`analyzer.ts` reine Auswertung, `landmarker.ts` MediaPipe). `ui/stage.ts` ist die gemeinsame 3D-Bühne: zeichnet nur bei Bedarf und gibt beim Verlassen allen Speicher frei. Das Vite-Plugin `px-runtime-assets` liefert OCR- und Pose-Dateien aus.
- **Erweiterungspunkte für spätere Versionen:** Sportarten/Übungen/Programme als Daten mit Schema; Gesundheitsmesswerte als generische `healthSamples` mit Typ-Katalog und Einheit; KI-Anbieter hinter einer Provider-Schnittstelle; i18n über Text-Kataloge (UI ist bereits zentral formuliert, Datum via `Intl`).

## Routing

`HashRouter` (`#/profil`). Grund (ADR-002): GitHub Pages kennt keine SPA-Rewrites; Hash-Routen funktionieren mit Deep Links, Offline-Start und Service-Worker-Scope ohne 404-Tricks. Routen: `/`, `/training` (+ `/live`, `/verlauf`, `/nachtrag`, `/einheit/:id`, `/kalender`, `/vorlagen`, `/vorlagen/:id`, `/programme`, `/generator`, `/tests`), `/uebungen` (+ `/neu`, `/:id`, `/:id/bearbeiten`), `/analyse` (+ `/rekorde`, `/ziele`, `/rueckblick`, `/strecken`, `/strecken/:id`, `/export`, `/bericht`), `/rpg` (+ `/missionen`, `/erfolge`, `/skills`, `/charakter`), `/coach`, `/analyse`, `/profil`, `/einstellungen`, `/einstellungen/daten`, `/info`, `/bereiche`, `*` (404).

## Datenbank

- Eine IndexedDB **pro Kanal**: `performance-x-development|testing|stable`.
- Schema v1: `profiles` (id = `primary`), `settings` (id = `app`), `meta` (key/value).
- Schema v2 (V2/V3, additiv, Migration getestet): `customExercises`, `media` (Blobs eigener Übungen), `templates`, `plans`, `sessions` (inkl. der einen aktiven Einheit), `calendarEvents` (Pause/Verschieben/Auslassen/Zusatz), `testResults`, `changeLog` (übernommene Vorschläge mit Vorher-Zustand für Undo). Aktiver Plan: `meta.activePlanId`.
- Schema v3 (V4, additiv, Migration getestet): `goals`, `manualRecords`, `tracks` (GPS/GPX-Punkte). Layout der Analyse-Karten: `meta.statsLayout` (JSON, Zod, tolerant gelesen).
- Schema v4 (V5, additiv, Migration getestet): `xpTransactions` (Ledger, Primärschlüssel = eindeutiger Quellschlüssel), `skillConfirmations`, `rpgProfile` (Charakter, Titel, zuletzt gefeiertes Level).
- Schema v5 (V6, additiv, Migration getestet): `healthDays` (Tageswerte je Messwert, Schlüssel `metric:date`), `sleepNights` (je Aufwachtag), `healthWorkouts`, `healthImports`, `diary`.
- Schema v6 (V7, additiv, Migration getestet): `products` (Open-Food-Facts-Cache und eigene), `recipes` (nur eigene/generierte), `recipeFavorites`, `foodPrefs`, `mealPlans`, `shoppingItems`. Der Kochstand liegt in `meta` und wird nicht wiederhergestellt.
- Schema v7 (V9, additiv, Migration getestet): `techniqueResults` (nur Zahlen, keine Bilder oder Videos).
- Zugriff ausschließlich über `src/db/trainingRepository.ts`, `healthRepository.ts`, `rpgRepository.ts`, `performanceRepository.ts` (validiert jeden Schreibvorgang) und Hooks (`trainingHooks.ts`, `exerciseHooks.ts`).
- Jeder Datensatz: Zod-Schema, `schemaVersion`, ISO-Zeitstempel. Lesen ist tolerant (`coerceSettings` fällt feldweise auf Standardwerte zurück), Schreiben ist strikt (ungültige Daten werden nicht gespeichert).
- Schreibzugriffe in Transaktionen (`db.transaction('rw', …)`), Lesen-Ändern-Schreiben atomar → keine verlorenen Updates (getestet).
- **Migrationen:** neue Tabellen/Indizes nur über `this.version(n+1).stores({...}).upgrade(tx => …)`. Released Versionen werden nie geändert. Geplante Tabellen (V2+): `workouts`, `workoutSessions`, `workoutSets`, `exercises`, `programs`, `calendarEvents`, `xpTransactions`, `healthSamples`, `sleepSessions`, `recipes`, `aiMemories` … (vollständige Liste: ROADMAP.md).
- Abgeleitete Werte (Level, Rekorde, Streaks) werden **berechnet**, nicht redundant gespeichert. Ausnahme nur mit Cache-Invalidierung und Begründung.

## Offline-System

- `vite-plugin-pwa` (generateSW) precacht App-Shell, JS/CSS, Icons und Schriften (~0,9 MB).
- `registerType: 'prompt'`: Neue Versionen werden **nicht automatisch** aktiviert; der Nutzer bestätigt („Jetzt aktualisieren“). So kann ein Update kein laufendes Training unterbrechen.
- `navigateFallback: index.html`; der Stable-Service-Worker schließt `/testing/` und `/dev/` aus (`navigateFallbackDenylist`), damit sich Kanäle nicht überlagern.
- Daten liegen in IndexedDB und sind ohne Netz verfügbar. Anzeige „Offline – lokale Daten verfügbar“ bei fehlender Verbindung. `navigator.storage.persist()` wird nach dem Onboarding angefragt.

## Release-Kanäle

| Kanal | Branch | Pfad auf GitHub Pages | DB | Cache-Präfix |
|---|---|---|---|---|
| Development | `main` | `/<repo>/dev/` | `performance-x-development` | `performance-x-development` |
| Testing | `testing` | `/<repo>/testing/` | `performance-x-testing` | `performance-x-testing` |
| Stable | `stable` | `/<repo>/` | `performance-x-stable` | `performance-x-stable` |

Gesteuert über Vite-Modes (`.env.pages-*`). Deployment nur manuell (`.github/workflows/deploy-pages.yml`). Update-System mit Rollback: V10.

## Designsystem

- Tokens als CSS-Variablen (`src/styles/index.css`), in Tailwind via `@theme inline` verfügbar (`bg-surface`, `text-accent-2` …).
- Themes: Performance, Midnight, OLED. Akzente: Electric Blue, Cyan, Ice, Violett, Smaragd. Kartenstil: Glas/Kompakt. Umschaltung über `data-*`-Attribute auf `<html>`.
- Typografie: Barlow Condensed (Display, Versalien) + System-UI (SF Pro auf iOS, Segoe auf Windows) für Fließtext, tabellarische Ziffern.
- Motion: `data-motion=system|on|off`; „system“ folgt `prefers-reduced-motion`.
- Layout: Bottom-Navigation + Top-Bar (< 1024 px), Sidebar (≥ 1024 px). Safe Areas via `env(safe-area-inset-*)`, `100dvh`, Eingaben ≥ 16 px (kein iOS-Zoom).

## Sicherheit

Siehe SECURITY.md. Kurz: CSP (nur `'self'`), keine Inline-Skripte, Referrer `no-referrer`, Zod-Validierung aller Importe, kein `dangerouslySetInnerHTML`, Fehlergrenze ohne personenbezogene Logs.
