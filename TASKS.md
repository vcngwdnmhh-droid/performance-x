# Tasks – tatsächlicher Entwicklungsstand

Legende: [x] erledigt & getestet · [~] erledigt, Praxistest ausstehend · [ ] offen

## V1 – Foundation (Version 0.1.0) — Status: umgesetzt, wartet auf Abnahme

### Projekt & Infrastruktur
- [x] Vite 8 + React 19 + TypeScript 6 (strict) + Tailwind 4
- [x] Ordnerstruktur (core, db, validation, ui, modules, tests, docs, integrations, ai-server, assets)
- [x] ESLint, Vitest, Playwright, Lizenzprüfung, Icon-Generator
- [x] GitHub Actions: CI (Typen, Lint, Tests, Lizenzen, Audit, Build, E2E)
- [x] GitHub Actions: manuelles Pages-Deployment für 3 Kanäle
- [x] Repository https://github.com/vcngwdnmhh-droid/performance-x (öffentlich, Commits mit GitHub-noreply-Adresse)
- [x] GitHub Pages (Quelle: GitHub Actions), Development live unter https://vcngwdnmhh-droid.github.io/performance-x/dev/
- [x] CI auf GitHub grün; Live-Seite: Service Worker + Offline-Start mit Chromium geprüft
- [x] GitHub Actions auf aktuelle Hauptversionen (Node-24-Laufzeit)

### Design & Identität
- [x] Design-Tokens, 3 Themes, 5 Akzentfarben, 2 Kartenstile, Motion-Modi
- [x] Logo (geteiltes X), Wortmarke, App-Icons (192/512/maskable/Apple-Touch)
- [x] Splashscreen (statisch in index.html, sofort sichtbar)
- [x] Eigenes Icon-Set, UI-Komponenten (Button, Card, Form, Progress, Toast, Badge)

### App
- [x] Navigation: Bottom-Nav (iPhone), Sidebar (Desktop), Top-Bar, „Alle Bereiche“
- [x] Onboarding (5 Schritte, Validierung, Profil-Import aus Datei, Jugendhinweis)
- [x] Profil anzeigen/bearbeiten
- [x] Einstellungen (Theme, Akzent, Kartenstil, Animationen, Grafikstufe, Coach-Name)
- [x] Dashboard mit 10 Karten, Anpassen (Reihenfolge, ein-/ausblenden), ehrliche Leerzustände
- [x] Daten & Speicher: Persistenzstatus/-anfrage, JSON-Backup, vollständiges Löschen
- [x] App-Info: Version, Kanal, Offline-Übersicht, Netzwerk/Datenschutz
- [x] Ehrliche Platzhalter für Training, Coach, Analyse
- [x] Fehlergrenze, 404-Seite, Offline-Anzeige, Update-Prompt

### Daten & Offline
- [x] Dexie-Schema v1 (profiles, settings, meta), Kanal-spezifische DB
- [x] Zod-Schemas mit Versionen, tolerantes Lesen/striktes Schreiben
- [x] Service Worker (Precache), Offline-Start (E2E getestet)
- [x] Kanaltrennung (Pfad, DB, Cache, SW-Denylist)

### Tests
- [x] 42 Unit-/Integrationstests
- [x] 16 E2E-Tests (8 Szenarien × Desktop/Mobil)
- [ ] iPhone-Praxistests P1–P8 (durch Nutzer, siehe docs/TESTANLEITUNG-V1.md)

## Wartung
- [ ] TypeScript 7 sobald typescript-eslint es unterstützt (ADR-004)
- [ ] Bundle: Zod-Import prüfen (`zod/mini`) falls Hauptbundle > 200 KB gzip

## V2 – Training Engine — Status: nicht begonnen (wartet auf Freigabe von V1)
Aufgaben siehe ROADMAP.md → V2.
