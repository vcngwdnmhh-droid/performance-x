# Architekturentscheidungen (ADRs)

Format: Kontext → Entscheidung → Konsequenzen. Neue Entscheidungen anhängen, alte nicht löschen (bei Änderung: „ersetzt durch ADR-x“).

## ADR-001 – Ein Paket statt Monorepo (17.12.2026)
**Kontext:** Der Master-Prompt schlägt `apps/` + `packages/` vor. Es gibt genau eine App und keinen zweiten Konsumenten der Pakete.
**Entscheidung:** Ein npm-Paket mit strikten Ordnergrenzen (`core`, `db`, `validation`, `ui`, `modules/*`), Pfad-Alias `@/`.
**Konsequenzen:** Einfacher Build/CI, schnellere Tests. Grenzen werden per Konvention (CLAUDE.md) gehalten; Auslagerung in Workspaces ist später ohne Codeänderung an den Modulen möglich. `ai-server/` wird in V8 ein eigenes Paket.

## ADR-002 – HashRouter (17.12.2026)
**Kontext:** GitHub Pages unterstützt keine SPA-Rewrites; Deep Links auf `/profil` würden 404 liefern. Der Service Worker muss Navigationen offline beantworten.
**Entscheidung:** `HashRouter` aus React Router 8 (Declarative Mode).
**Konsequenzen:** Deep Links (`…/#/profil`) funktionieren überall, auch offline; URLs etwas weniger schön. Keine personenbezogenen Daten in Hash/Query.

## ADR-003 – Abhängigkeiten erst mit ihrer Funktion (17.12.2026)
**Kontext:** Three.js, MediaPipe, ECharts, Leaflet, Tesseract sind groß.
**Entscheidung:** Installation erst in der Version, die sie nutzt, und dann per Code-Splitting (lazy).
**Konsequenzen:** V1-Bundle ~153 KB gzip; keine ungenutzte Angriffsfläche. Jede spätere Aufnahme wird in THIRD_PARTY_NOTICES.md und ARCHITECTURE.md dokumentiert.

## ADR-004 – TypeScript 6.0 statt 7.0 (17.12.2026)
**Kontext:** TypeScript 7 (nativer Compiler) ist aktuell, typescript-eslint unterstützt jedoch nur `<6.1`.
**Entscheidung:** TypeScript `~6.0.3`, strict + `noUncheckedIndexedAccess`.
**Konsequenzen:** Upgrade auf 7, sobald typescript-eslint es unterstützt (TASKS.md → Wartung).

## ADR-005 – Dexie + Zod, tolerant lesen, strikt schreiben (17.12.2026)
**Entscheidung:** Alle Schreibzugriffe validieren vollständig (ungültig → nicht gespeichert). Lesen von Einstellungen fällt feldweise auf Standardwerte zurück; ein ungültiges Profil wird nicht überschrieben, sondern gemeldet.
**Konsequenzen:** Beschädigte/alte Datensätze bringen die App nicht zum Absturz und werden nie stillschweigend gelöscht.

## ADR-006 – Release-Kanäle über Pfad, DB-Name und Cache-Präfix (17.12.2026)
**Kontext:** Development/Testing/Stable sollen getrennte Daten, Caches und Service-Worker-Scopes haben, kostenlos auf *einer* GitHub-Pages-Site.
**Entscheidung:** Stable unter `/<repo>/`, Testing unter `/<repo>/testing/`, Development unter `/<repo>/dev/`; IndexedDB `performance-x-<kanal>`; Workbox `cacheId` je Kanal; der Stable-SW schließt die Unterpfade per `navigateFallbackDenylist` aus; Builds über Vite-Modes `pages-*`. Deployment nur manuell; Stable wird nur aus dem Branch `stable` gebaut, den ausschließlich der Nutzer aktualisiert.
**Konsequenzen:** Testversionen können keine Stable-Daten verändern. Hinweis: Alle Kanäle teilen sich eine Origin – Speicherkontingent wird geteilt (in „Daten & Speicher“ sichtbar).

## ADR-007 – Updates nur nach Bestätigung (17.12.2026)
**Entscheidung:** `registerType: 'prompt'`; neue Versionen werden erst nach Klick auf „Jetzt aktualisieren“ aktiv.
**Konsequenzen:** Kein Update unterbricht ein laufendes Training. Ab V2 wird der Button während eines aktiven Trainings zusätzlich gesperrt.

## ADR-008 – Keine Geburtsdaten, nur Alter mit Erfassungsdatum (17.12.2026)
**Entscheidung:** Gespeichert werden `age` und `ageRecordedAt`; das aktuelle Alter wird geschätzt (±1 Jahr).
**Konsequenzen:** Datenminimierung; ausreichend für altersgerechte Empfehlungen (Jugendmodus < 18).

## ADR-009 – Eigene Schrift lokal gebündelt (17.12.2026)
**Entscheidung:** Barlow Condensed (OFL) über Fontsource lokal; Fließtext in der Systemschrift.
**Konsequenzen:** Keine Verbindung zu Google Fonts (Datenschutz, offline), eigenständiger sportlich-technischer Look, native Lesbarkeit.

## ADR-010 – Ehrliche Platzhalter statt Attrappen (17.12.2026)
**Entscheidung:** Navigationsziele noch nicht gebauter Module zeigen `PlannedPage` (Beschreibung + Version, keine Bedienelemente außer Navigation). Dashboard-Karten zeigen leere Zustände mit Versionshinweis.
**Konsequenzen:** Die vorgegebene Navigation (Home/Training/Coach/Analyse/Profil) ist ab V1 stabil; kein Bedienelement täuscht eine Funktion vor.
