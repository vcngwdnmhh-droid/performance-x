# Release Report – V1 Foundation

| | |
|---|---|
| Version | 0.1.0 (V1 – Foundation) |
| Datum | 17.12.2026 |
| Kanal | Development – veröffentlicht unter https://vcngwdnmhh-droid.github.io/performance-x/dev/ |
| Status | **Automatisierte Tests bestanden. iPhone-Praxistests ausstehend. Wartet auf Abnahme.** |

## Implementierte Funktionen
- Projektgrundlage mit TypeScript strict, modularer Ordnerstruktur, Modul- und Widget-Register.
- Designsystem Schwarz/Blau: Tokens, 3 Themes, 5 Akzentfarben, 2 Kartenstile, Animationen System/An/Aus, eigene Icons, Display-Schrift lokal.
- Logo, Wortmarke, App-Icons (192, 512, maskable, Apple Touch), Splashscreen.
- Navigation: Bottom-Navigation (Home, Training, Coach, Analyse, Profil) + Top-Bar auf dem iPhone, Sidebar auf dem PC, „Alle Bereiche“ mit Versionsstatus.
- Onboarding (Über dich, Training & Ausrüstung, Ausgangswerte, Ziele mit Priorität, Zusammenfassung), Import einer privaten Profildatei, Jugendhinweis.
- Home-Dashboard mit 10 Karten (Nächstes Training, Woche, Rang & Level, Ziele, Ausgangswerte, Serie, Letzte Einheiten, Gesundheit, Ernährung, Coach), anpassbar (Reihenfolge, Sichtbarkeit), ausschließlich echte Daten und ehrliche Leerzustände.
- Profil bearbeiten, Einstellungen, Daten & Speicher (Persistenz, JSON-Backup, Löschen mit Bestätigung), App-Info (Version, Kanal, Offline-Übersicht, Netzwerkverbindungen).
- IndexedDB (Dexie) mit Schema v1, Zod-Validierung, kanalgetrennte Datenbanken.
- PWA: Manifest, Service Worker mit Precache, Offline-Start, Update nur nach Bestätigung, kanalgetrennte Scopes/Caches.
- GitHub Actions: CI (Typen, Lint, Unit, Lizenzen, Audit, Build, E2E) und manuelles Pages-Deployment für Development/Testing/Stable.
- Dokumentation: README, CLAUDE.md, ARCHITECTURE, ROADMAP (V1–V10 mit Aufgaben), TASKS, TESTPLAN, SECURITY, CHANGELOG, LICENSE, THIRD_PARTY_NOTICES, DECISIONS (10 ADRs), FEASIBILITY, ASSETS, Testanleitung.

## Wichtige technische Entscheidungen
Ein Paket statt Monorepo (ADR-001), HashRouter für GitHub Pages (ADR-002), große Bibliotheken erst mit ihrer Funktion (ADR-003), TypeScript 6.0 wegen typescript-eslint (ADR-004), tolerant lesen/strikt schreiben (ADR-005), Kanäle über Pfad + DB + Cache + SW-Denylist (ADR-006), Updates nur nach Bestätigung (ADR-007), Alter statt Geburtsdatum (ADR-008). Details: docs/DECISIONS.md.

## Testergebnisse (17.12.2026, Windows 11, Node 26)
| Prüfung | Ergebnis |
|---|---|
| TypeScript strict (`npm run typecheck`) | ✅ 0 Fehler |
| ESLint | ✅ 0 Fehler, 0 Warnungen |
| Unit- & Integrationstests (Vitest) | ✅ 43/43 bestanden (6 Dateien) |
| E2E (Playwright, Chromium Desktop + Mobil-Viewport) | ✅ 16/16 bestanden |
| Produktions-Build | ✅ |
| Lizenzprüfung | ✅ 12 Produktionsabhängigkeiten, alle MIT/Apache-2.0/OFL-1.1 |
| npm audit (Produktion) | ✅ 0 Schwachstellen |
| Konsolenfehler im Produktions-Build (inkl. CSP) | ✅ keine |
| CI-Workflow auf GitHub (inkl. E2E) | ✅ grün |
| Pages-Deployment-Workflow | ✅ erfolgreich |
| Live-Seite (Chromium/Playwright): Service Worker, Offline-Start, Konsole | ✅ registriert, startet offline, keine Fehler |

Fehlgeschlagene Tests: keine im finalen Lauf.

### Während der Entwicklung gefundene und behobene Fehler
1. **Kanal-Überlagerung:** Der Stable-Service-Worker hätte Navigationen nach `/testing/` und `/dev/` mit der Stable-App beantwortet → `navigateFallbackDenylist` ergänzt.
2. **Base-Pfad unter Windows:** Umgebungsvariablen-Ansatz wurde von Git Bash in einen Windows-Pfad umgeschrieben → Umstellung auf Vite-Modes mit `.env.pages-*`.
3. **E2E-Test-Race:** Test lud die Seite neu, bevor die letzte Einstellung geschrieben war. App-Logik geprüft (neuer Test für gleichzeitige Änderungen besteht), Test wartet jetzt auf den angewendeten Zustand.
4. Splash wurde im Render statt im Effect ausgeblendet → in Effect verschoben, Fehlergrenze ergänzt (kein hängender Splash bei DB-Fehlern).
5. Typ-Konfiguration für Tests mit Node-APIs getrennt (`tsconfig.test.json`).
6. GitHub Actions liefen mit veralteter Node-20-Laufzeit → auf aktuelle Hauptversionen aktualisiert.

Hinweis: Im in Claude eingebauten Browser schlägt die Service-Worker-Registrierung für die Live-Seite fehl („unknown error fetching the script“), obwohl die Datei korrekt ausgeliefert wird. In normalem Chromium funktioniert sie – Einschränkung dieses Vorschau-Browsers, kein App-Fehler.

## Performance (lokal, PC, Produktions-Build)
- Haupt-JS 492 KB (153 KB gzip), CSS 45 KB (8 KB gzip); Unterseiten per Code-Splitting je 2–6 KB.
- Precache gesamt ~0,9 MB (29 Dateien, inkl. Schriften und Icons).
- Warmstart aus dem Service Worker: DOMContentLoaded 23 ms, JS-Heap ~4 MB.
- Nicht gemessen: Startzeit auf dem iPhone.

## Sicherheit
- CSP ohne externe Ziele und ohne Inline-Skripte, `no-referrer`, keine externen Verbindungen.
- Alle gespeicherten Daten Zod-validiert; Importdatei mit Größenlimit; keine HTML-Ausgabe aus Daten.
- Persönliches Startprofil nur in `private/profile.json` (gitignored).

## Bekannte Einschränkungen
- Training, Coach und Analyse sind ehrliche Platzhalter (V2/V8/V4).
- Grafikstufe wird gespeichert, wirkt aber erst mit 3D-Funktionen (V5/V9) – in der App so beschriftet.
- Backup-**Wiederherstellung** folgt in V10 (Export ist schon versioniert).
- Keine iOS-Startbilder (`apple-touch-startup-image`): iOS zeigt beim Start kurz die Hintergrundfarbe, dann den HTML-Splash.
- E2E-Tests laufen in Chromium; WebKit/Safari-Verhalten wird manuell geprüft.
- GitHub Pages: CSP nur per Meta-Tag möglich (kein `frame-ancestors`).

## Nicht praktisch getestete Funktionen
- **Alle iPhone-Tests P1–P8** (Installation, Standalone, Safe Areas, Tastatur, Persistenz, Flugmodus, Update, Backup in „Dateien“).
- Installation als App in Chrome/Edge am PC.

## Offene Aufgaben
- iPhone-Praxistests P1–P8 durchführen.

## Starten
```powershell
npm install
npm run dev
```
Produktionsnah inkl. Offline: `npm run build` und danach `npm run preview` → <http://localhost:4173>.

## Testen
Automatisiert: `npm run check`, `npm run test:e2e`. Manuell: docs/TESTANLEITUNG-V1.md.

## Voraussetzungen für die Freigabe von V1
1. PC-Test (Testanleitung A) ohne blockierende Fehler.
2. iPhone-Test (Testanleitung B, P1–P8) – setzt das Deployment voraus.
3. Deine ausdrückliche Freigabe → danach Start von V2 – Training Engine.
