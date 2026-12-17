# CLAUDE.md – Dauerhafte Entwicklungsregeln für PERFORMANCE X

Diese Regeln gelten für jede Arbeit an diesem Repository. Bei Konflikten gilt: ausdrückliche Anweisung des Nutzers > diese Datei > sonstige Konventionen.

## Projekt in einem Satz
Private, modulare Fitness-PWA (React + TypeScript + Vite + Dexie), lokal-first, deutsch, Schwarz/Blau-Premium-Design, ausgeliefert über GitHub Pages. Details: ARCHITECTURE.md, ROADMAP.md.

## Arbeitsweise
1. Es wird **immer nur die freigegebene Version** (V1…V10) bearbeitet. Die nächste Version beginnt erst nach ausdrücklicher Freigabe des Nutzers.
2. Ablauf je Version: Anforderungen lesen → Bestand prüfen → Entscheidungen in `docs/DECISIONS.md` → Aufgaben in `TASKS.md` → Akzeptanzkriterien → Umsetzung → Tests → Fehler beheben → Performance prüfen → Doku → `docs/RELEASE-REPORT.md` → Testanleitung → auf Freigabe warten.
3. Kleine, nachvollziehbare Git-Commits. Keine Neuanfänge, keine funktionierenden Teile ohne Grund entfernen.
4. Rückfragen nur bei sicherheitsrelevanten, irreversiblen oder wirklich offenen Entscheidungen.
5. **Nichts veröffentlichen** (GitHub Pages, Stable-Branch, Releases) ohne ausdrückliche Zustimmung.

## Ehrlichkeit (nicht verhandelbar)
- Keine funktionslosen Buttons, keine vorgetäuschten Funktionen, keine erfundenen Gesundheits-, Trainings- oder Leistungsdaten.
- Fehlende Daten sind `null`/„nicht verfügbar“ – **niemals 0**.
- Beispieldaten nur deutlich gekennzeichnet.
- Geplante Bereiche zeigen ehrlich „geplant für Vx“ (`PlannedPage`), keine Attrappen.
- Kein Praxistest gilt als bestanden, der nicht tatsächlich durchgeführt wurde. Release Reports kennzeichnen ungetestete Punkte.
- Keine medizinischen Diagnosen, keine scheinpräzisen Werte („87 % regeneriert“), Korrelation ≠ Kausalität.

## Nutzer & Inhalte
- Nutzer ist minderjährig (Jugendalter): keine Diäten, Kaloriendefizite, Gewichts-/Körperfettziele, Körperbewertungen, keine aggressive Progression, keine erzwungenen Maximaltests. Erholung und Technik vor Belastung.
- Ruhetage, Krankheit und Pausen werden in Streaks/RPG nie bestraft. Keine XP für Übertraining oder ignorierte Schmerzen.
- KI wird nur auf Nachfrage aktiv; keine ungefragten KI-Nachrichten; kein Sprachassistent.
- Ausdrücklich nicht gewünschte Funktionen: siehe ROADMAP.md → „Nicht umsetzen“.

## Daten & Datenschutz
- Persönliche Daten (Profil, Gesundheit, Training, Fotos, Videos, KI-Gespräche, GPS, Zugangsdaten) **nie** ins Repository. `private/` ist ignoriert.
- Keine Tracker, keine Analytics, keine versteckten Netzwerkzugriffe. Jede neue externe Verbindung: in `SECURITY.md` dokumentieren, CSP (`vite.config.ts`) gezielt erweitern, in der App kennzeichnen.
- Keine personenbezogenen Daten in URLs/Query-Strings oder Logs.
- Importierte Dateien und KI-Antworten sind **nicht vertrauenswürdig**: immer mit Zod validieren, nie als HTML rendern.

## Code-Regeln
- TypeScript **strict** (+ `noUncheckedIndexedAccess`). Kein `any` ohne Begründung.
- Jede persistierte Struktur hat ein Zod-Schema in `src/validation/` und `schemaVersion`.
- Datenbank: Released `db.version(n)`-Blöcke nie ändern, nur neue Versionen anhängen; Migrationen verlustfrei; jede Migration bekommt einen Test.
- Stabile IDs: Katalog-IDs (Ziele, Ausrüstung, Übungen …) werden nie umbenannt; Labels dürfen sich ändern.
- Module unter `src/modules/<name>/`; Registrierung in `src/core/modules.ts`. Module greifen auf andere Module nur über deren exportierte Funktionen/Typen zu, nie auf interne Dateien.
- Reine Logik (Berechnungen, Regeln) als pure Funktionen mit `now`-Parameter → testbar.
- UI-Texte deutsch; Code, Kommentare zu Technik dürfen englisch sein.
- Barrierefreiheit: echte Buttons/Links, Labels, `aria-*`, Fokus sichtbar, Touch-Ziele ≥ 44 px, Reduced Motion respektieren.
- Keine neuen Abhängigkeiten ohne Prüfung von Lizenz, Größe, Wartung; Eintrag in `THIRD_PARTY_NOTICES.md`.

## Qualitätstor vor jedem Abschluss
```powershell
npm run check
npm run test:e2e
npm run licenses
```
Alles grün, sonst ist die Aufgabe nicht fertig. Ergebnisse ehrlich im Release Report.
