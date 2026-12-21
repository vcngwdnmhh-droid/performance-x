# PERFORMANCE X

**TRAIN. EVOLVE. PERFORM.**

Persönliches Fitness-, Gesundheits- und Calisthenics-System als Progressive Web App – für iPhone und PC, ohne Abo, ohne Konto, ohne Werbung, ohne Tracker. Alle persönlichen Daten bleiben lokal auf dem Gerät.

> **Status:** V9 3D Body Lab (0.9.0, in Abnahme) auf Basis von V2–V7: Training, 311 Übungen, Statistik/GPS, RPG mit 3D-Charakter, dazu Apple-Health-Import, Sleep Lab, Erholung, Tagebuch, Analyselabor, Kochbuch, Mahlzeitenplan, Einkaufsliste, Produkt-Scanner, 3D-Anatomie, Übungsanimationen und Techniklabor. V8 (KI) ist auf Wunsch zurückgestellt, V10 folgt, siehe [ROADMAP.md](ROADMAP.md) und [TASKS.md](TASKS.md).

## Schnellstart (PC)

Voraussetzung: [Node.js](https://nodejs.org) ≥ 22.

```powershell
npm install
npm run dev
```

Dann <http://localhost:5173> öffnen.

| Befehl | Zweck |
|---|---|
| `npm run dev` | Entwicklungsserver mit Hot Reload |
| `npm run build` | Produktions-Build nach `dist/` (lokaler Pfad `/`) |
| `npm run preview` | Produktions-Build lokal unter <http://localhost:4173> (mit Service Worker) |
| `npm run check` | Typen + Lint + Unit-Tests + Build |
| `npm test` | Unit- und Integrationstests (Vitest) |
| `npm run test:e2e` | End-to-End-Tests (Playwright, Desktop + Mobil-Viewport) |
| `npm run licenses` | Lizenzprüfung der Produktionsabhängigkeiten |
| `npm run icons` | App-Icons aus `public/favicon.svg` neu rendern |
| `npm run build:pages` | Build für GitHub Pages (Stable-Pfad `/performance-x/`) |

Beim ersten E2E-Lauf einmalig: `npx playwright install chromium`.

## Auf dem iPhone installieren

Siehe [docs/TESTANLEITUNG-V1.md](docs/TESTANLEITUNG-V1.md), für Training und Bibliothek [docs/TESTANLEITUNG-V2-V3.md](docs/TESTANLEITUNG-V2-V3.md), für die Analyse [docs/TESTANLEITUNG-V4.md](docs/TESTANLEITUNG-V4.md), für das RPG [docs/TESTANLEITUNG-V5.md](docs/TESTANLEITUNG-V5.md), für Gesundheit [docs/TESTANLEITUNG-V6.md](docs/TESTANLEITUNG-V6.md), für Ernährung [docs/TESTANLEITUNG-V7.md](docs/TESTANLEITUNG-V7.md), für das Body Lab [docs/TESTANLEITUNG-V9.md](docs/TESTANLEITUNG-V9.md). Kurz: Adresse in **Safari** öffnen → **Teilen** → **Zum Home-Bildschirm** → **Als Web-App öffnen** aktiviert lassen → **Hinzufügen**.

## Persönliches Profil

Persönliche Daten gehören **nie** ins Repository. Das Profil wird beim ersten Start im Onboarding eingegeben oder aus einer privaten JSON-Datei importiert (Format: [docs/profile.example.json](docs/profile.example.json)). Der Ordner `private/` ist per `.gitignore` ausgeschlossen.

## Dokumentation

| Datei | Inhalt |
|---|---|
| [CLAUDE.md](CLAUDE.md) | Dauerhafte Entwicklungsregeln |
| [ARCHITECTURE.md](ARCHITECTURE.md) | Architektur, Module, Datenbank, Offline-System |
| [ROADMAP.md](ROADMAP.md) | V1–V10 mit Aufgaben und Abnahmekriterien |
| [TASKS.md](TASKS.md) | Tatsächlicher Entwicklungsstand |
| [TESTPLAN.md](TESTPLAN.md) | Automatisierte Tests und iPhone-Praxistests |
| [SECURITY.md](SECURITY.md) | Datenschutz, Sicherheit, Netzwerkverbindungen |
| [CHANGELOG.md](CHANGELOG.md) | Änderungen je Version |
| [docs/FEASIBILITY.md](docs/FEASIBILITY.md) | Machbarkeitsprüfung der Integrationen (Apple Health, Widgets, GPS, KI, …) |
| [docs/DECISIONS.md](docs/DECISIONS.md) | Architekturentscheidungen (ADRs) |
| [docs/RELEASE-REPORT.md](docs/RELEASE-REPORT.md) | Release Report der aktuellen Version |
| [docs/ASSETS.md](docs/ASSETS.md) | Herkunft und Lizenzen aller Assets |
| [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) | Lizenzen verwendeter Bibliotheken |

## Lizenz

Quellcode: MIT, siehe [LICENSE](LICENSE). Drittanbieter-Lizenzen: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
