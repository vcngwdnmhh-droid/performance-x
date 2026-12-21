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

## V2 + V3 – Training Engine & Übungsbibliothek (Version 0.3.0) — Status: umgesetzt, wartet auf Abnahme

### Daten
- [x] Schema v2 (8 Tabellen), Migration v1→v2 getestet, Zod-Schemas mit `schemaVersion`
- [x] Repository mit Validierung, Hooks; Backup enthält Trainingsdaten, Medien nur als Metadaten (ADR-016)

### Training (V2)
- [x] Startplan aus Profil (Vorschau, neu erstellen, übernehmen, Begründungen)
- [x] Trainingsmodi: Standard, Zirkel, Supersatz, Isometrisch, HIIT, Skill, Frei, Quick, Mobility, Outdoor
- [x] Live-Training: Sätze (Wdh./Zeit/kg/RPE/RIR/Tempo/Strecke), Satzpausen-, Halte- und Intervall-Timer auf Zeitstempelbasis, Pause/Fortsetzen, Ersetzen/Überspringen/Hinzufügen/Verschieben/Entfernen, Notizen, Schmerz melden, Signalton, Wake Lock, Autosave, Wiederherstellung, Zusammenfassung
- [x] Check-in mit begründeten Anpassungen (nur diese Einheit), Mobility-Empfehlung bei Schmerzen
- [x] Fortschrittsvorschläge mit Bestätigung, Änderungsprotokoll, Undo
- [x] Kalender: Monat, Pausen, Verschieben, Auslassen, Zusatztraining; Plan nicht rückwirkend
- [x] Verlauf, Details, Löschen, Nachtragen; Korrektur erledigter Sätze im Live-Modus
- [x] Vorlagen-Editor, Wochenplan-Editor (mind. 1 Ruhetag)
- [x] Dashboard-Karten mit echten Daten, Wochenserie ohne Strafe für Pausen
- [~] Timer bei gesperrtem iPhone, Signalton im Hintergrund, Wake Lock – Praxistest P9 ausstehend
- [ ] Vibration (iOS Safari unterstützt die Vibration API nicht – erneut prüfen)
- [x] Korrektur von Sätzen nach Abschluss einer Einheit (mit V4)
- [x] Rekorde aus echten Sätzen (mit V4)

### Bibliothek & Programme (V3)
- [x] 311 Übungen mit allen Pflichtfeldern, Progressionsketten, Schema-Test
- [x] Suche (DE/EN, Umlaute), Filter (Kategorie, Muskel, Schwierigkeit, Messung, Ausrüstung, eigene)
- [x] Persönlicher Verlauf je Übung, Hinweis auf fehlende Medien
- [x] Eigene Übungen mit Fotos/Videos (lokal, 50 MB), Löschen mit Referenzschutz (Archiv)
- [x] 8 Programme (nur passend zur Ausrüstung), Generator, Travel Mode, Quick Training (5/10/15/20/30 min + Generator für jede Dauer), Leistungstests ohne Maximalzwang
- [ ] Favoriten
- [ ] Eigene Übung duplizieren / einzeln exportieren
- [ ] Weitere Programme: Handstand-, L-Sit-, Muscle-up-, Front-Lever-Vorbereitung, Jogging, MTB-Ergänzung (Übungen sind vorhanden, Programme noch nicht)
- [x] Rekorde je Übung (mit V4)

### Tests
- [x] 101 Unit-/Integrationstests
- [x] 30 E2E-Tests (15 Szenarien × Desktop/Mobil)
- [ ] iPhone-Praxistests (durch Nutzer, siehe docs/TESTANLEITUNG-V2-V3.md)

## V4 – Performance Center (Version 0.4.0) — Status: umgesetzt, wartet auf Abnahme

### Daten
- [x] Schema v3 (goals, manualRecords, tracks), Migration v2→v3 getestet, Zod-Schemas
- [x] Rekorde berechnet statt gespeichert (ADR-022); Kartenlayout in `meta`

### Statistik
- [x] Zeiträume 7/30/90/365/Gesamt/frei; Übersicht, Verlauf, Muskelgruppen, Skills, Outdoor, Belastung, Heatmap, Rekorde, Ziele, XP-Hinweis (V5)
- [x] Karten ein-/ausblenden und sortieren
- [x] Eigene SVG-Diagramme mit Screenreader-Tabellen (ADR-019)
- [x] Fehlende Daten „–“, nie 0

### Rekorde, Ziele, Rückblick
- [x] Rekordarchiv mit Verlauf, manuelle Rekorde, Neuberechnung nach Korrektur
- [x] Goal Manager: Arten, Zwischenziele, Zeitrahmen ohne Druck, Verlauf, Archiv – keine Gewichtsziele
- [x] Rückblick Woche/Monat/Jahr, animiert, Reduced Motion respektiert

### GPS & Export
- [x] GPS-Aufzeichnung im Vordergrund, globaler Hinweis, Fortsetzen nach Neuladen
- [x] GPX-Import (validiert, Limits), Streckenbild ohne Kacheln, Lücken, Höhenprofil
- [x] CSV (Sätze, Einheiten), JSON, PDF über Druckansicht
- [~] GPS auf dem iPhone (Genauigkeit, Sperrbildschirm) – Praxistest P14 ausstehend
- [ ] Optionale Online-Karte (OpenStreetMap o. ä.) – wartet auf Entscheidung des Nutzers (neue externe Verbindung)
- [ ] Kalender-Heatmap im Trainingskalender selbst (derzeit in der Analyse)

### Tests
- [x] 136 Unit-/Integrationstests
- [x] 44 E2E-Tests (22 Szenarien × Desktop/Mobil)
- [ ] iPhone-Praxistests (docs/TESTANLEITUNG-V4.md)

## V5 – RPG-System (Version 0.5.0) — Status: umgesetzt, wartet auf Abnahme

- [x] Schema v4 (xpTransactions, skillConfirmations, rpgProfile), Migration v3→v4 getestet
- [x] XP-Ledger mit eindeutigen Quellschlüsseln, idempotenter Abgleich, Korrektur/Stornierung sichtbar
- [x] Level, Ränge, Level-Historie, Level-up-Feier (einmalig)
- [x] Jugend-Regeln: Deckel pro Tag/Woche, Schmerz → nur Grund-XP, keine Strafen für Pausen
- [x] Missionen Woche/Monat/Saison, deterministisch, nie mehr als der Plan
- [x] 19 Erfolge mit Datum, Titel
- [x] Skill Tree: 6 Zweige, 86 Knoten, Sicherheitsinfos, Selbstbestätigung, abgedeckte Stufen ohne XP
- [x] Spielwerte aus Trainingsdaten mit Erklärung (ohne Körpermerkmale)
- [x] 3D-Charakter (Three.js, lazy), Drehen, Idle/Level-up/Sieg, Reduced Motion, Grafikstufen, 2D-Fallback
- [x] Kosmetisches Inventar mit festen Freischalt-Bedingungen (keine Lootboxen/Käufe)
- [~] 3D-Leistung und Wärmeentwicklung auf dem iPhone – Praxistest P11 ausstehend
- [ ] Charakter mit Abzeichen auf der Kleidung (derzeit Rang-Emblem in Akzentfarbe)
- [ ] Rangaufstieg mit eigener, längerer Animation (derzeit gemeinsame Level-up-Feier)

### Tests
- [x] 152 Unit-/Integrationstests
- [x] 54 E2E-Tests (27 Szenarien × Desktop/Mobil)
- [ ] iPhone-Praxistests (docs/TESTANLEITUNG-V5.md)

## Korrekturen 0.5.1 (Nutzertest auf dem iPhone)
- [x] Zahlenfelder: freie Eingabe ohne Sofort-Begrenzung, Meldung beim Verlassen, Kommazahlen (ADR-030)
- [x] Einrichtung wird laufend gespeichert und lässt sich fortsetzen (ADR-031)
- [x] Hinweis auf getrennte Speicher Safari ↔ Home-Bildschirm-App (ADR-031)
- [~] Bestätigung auf dem iPhone durch den Nutzer ausstehend

## 0.5.2 – Backup-Wiederherstellung (aus V10 vorgezogen)
- [x] Prüfung (Format, Version, Zod je Zeile), Vorschau, Ergänzen/Ersetzen, eine Transaktion (ADR-032)
- [x] Import auf dem Startbildschirm, Sicherung vor dem Ersetzen
- [ ] Fotos/Videos im Backup → V10

## V6 – Health Center (Version 0.6.0) — Status: umgesetzt, wartet auf Abnahme
- [x] Schema v5, Migration v4→v5, Zod-Schemas, Backup/Wiederherstellung inkl. Gesundheitsdaten
- [x] Apple-Health-Import: Web Worker, ZIP nativ (inkl. ZIP64), Streaming-XML, Vorschau, Kategorien, Abbruch, Transaktion, Importhistorie (ADR-033)
- [x] Datensparsamkeit (ADR-034), Tageswerte + Quellenpriorität + idempotent (ADR-035)
- [x] Workout-Routen → Strecken
- [x] Kurzbefehle-Format (ADR-038) + Anleitung (integrations/shortcuts)
- [x] Manuelle Eingabe (Schlaf, Ruhepuls, HRV), Tagebuch
- [x] Sleep Lab (ADR-036), Erholung gegen persönliche Basis (ADR-037), Analyselabor (ADR-039), Gesundheitsbericht
- [~] Große Exporte (mehrere hundert MB) auf dem iPhone – Praxistest P12 ausstehend
- [ ] Fertiger Kurzbefehl zum Herunterladen (nicht möglich ohne signierte Datei – nur Anleitung)

### Tests
- [x] 189 Unit-/Integrationstests
- [x] 76 E2E-Tests (38 Szenarien × Desktop/Mobil)
- [ ] iPhone-Praxistests (docs/TESTANLEITUNG-V6.md)

## V7 – Nutrition Center (Version 0.7.0) — Status: umgesetzt, wartet auf Abnahme
- [x] Schema v6, Migration v5→v6, Zod-Schemas, Backup/Wiederherstellung
- [x] Barcode: Kamera, Foto, manuell mit Prüfziffer (ADR-041)
- [x] Open Food Facts: Abfrage, Suche, Cache, Attribution, eigene Begrenzung; eigene Produkte (ADR-043)
- [x] OCR für Zutaten und Nährwerte mit Korrektur und Bestätigung (ADR-042)
- [x] Kochbuch (26 Rezepte), eigene Rezepte, Favoriten, Portionen, Alternativen, Kochmodus mit Timern
- [x] Wochen- und Monatsplan, Meal Prep, Einkaufsliste
- [x] Rezeptgenerator (Regeln), Vorlieben und Unverträglichkeiten (ADR-044/045)
- [x] Schnittstelle für den KI-Essensscanner, Alternative von Hand
- [ ] KI-Essensscanner, KI-Rezepte, Ernährungsassistent → V8
- [~] Scanner und OCR auf dem iPhone – Praxistest P10 ausstehend

### Tests
- [x] 249 Unit-/Integrationstests
- [x] 94 E2E-Tests (Desktop + Mobil)
- [ ] iPhone-Praxistests (docs/TESTANLEITUNG-V7.md)

## V9 – 3D Body Lab (Version 0.9.0) — Status: umgesetzt, wartet auf Abnahme
- [x] Anatomiemodell mit geklärter Lizenz, drei Detailstufen, bei Bedarf geladen (ADR-047)
- [x] Ebenen, Auswahl, Isolieren, Erklärungen, Übungen, Verlauf
- [x] Muskelkarte (ADR-048)
- [x] Animationssystem mit 67 Bewegungen für 82 Übungen (ADR-049)
- [~] Übrige Übungen ohne Animation, in der App gekennzeichnet
- [x] Techniklabor: Kamera, Video, Zählen, Haltezeit, Winkel, Tempo, Hinweise, Korrektur, Vergleich (ADR-050/051)
- [x] Grafikstufen wirken auf Modell, Auflösung und Bildrate; Speicher wird freigegeben
- [ ] Praxistest P11 auf dem iPhone (Bildrate, Wärme, Kamera)

### Tests
- [x] 341 Unit-/Integrationstests
- [x] 108 E2E-Tests (Desktop + Mobil)
- [ ] iPhone-Praxistests (docs/TESTANLEITUNG-V9.md)

## V8 – AI Coach — Status: auf Wunsch übersprungen (ADR-046), kann nachgeholt werden
Aufgaben siehe ROADMAP.md → V8.
