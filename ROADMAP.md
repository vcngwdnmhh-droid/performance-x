# Roadmap – PERFORMANCE X

Zehn funktionsfähige, einzeln getestete Versionen. **Jede Version beginnt erst nach ausdrücklicher Freigabe der vorherigen.** Prioritäten: (1) Funktion, Datensicherheit, Zuverlässigkeit, Erweiterbarkeit → (2) Trainingsqualität, Bedienbarkeit, Motivation, iPhone → (3) Design, Animation, RPG, Personalisierung → (4) KI, 3D, Kamera, Zusatzintegrationen.

Technische Grenzen und Alternativen je Integration: [docs/FEASIBILITY.md](docs/FEASIBILITY.md).

---

## V1 – FOUNDATION ✅ umgesetzt, wartet auf Abnahme
Projektstruktur · Dev-Umgebung · Architektur · Designsystem · Logo · App-Icon · Splashscreen · Navigation (Bottom-Nav/Sidebar) · Home-Dashboard (anpassbar) · Onboarding (inkl. privatem Profil-Import) · Profil · Einstellungen (Themes, Akzente, Kartenstil, Animationen, Grafikstufe, Coach-Name) · Daten & Speicher (JSON-Export, Persistenz, Löschen) · IndexedDB · PWA · Offline · Kanäle · GitHub Actions · Tests.

**Abnahme:** fehlerfreier Start · Mobil + Desktop · Profil/Einstellungen gespeichert · PWA installierbar · Offline-Start nach erstem Laden · keine funktionslosen Bedienelemente in implementierten Bereichen.

## V2 – TRAINING ENGINE ✅ umgesetzt (0.3.0, zusammen mit V3), wartet auf Abnahme – offene Punkte: TASKS.md
- DB v2: `exercises` (Basisset für Startplan), `programs`, `workoutPlans`, `workoutSessions`, `workoutSets`, `calendarEvents`, `activeSession` (Wiederherstellung).
- Startplan aus Onboarding-Daten erzeugen (Mo Push/Schultern/Beine, Mi Pull/Rücken/Rumpf, Fr Ganzkörper/Skills; Aufwärmen, Pausen, Cooldown; 2–3 RIR) – als bearbeitbare Vorlage.
- Trainingsmodi: Standard, Zirkel, Supersatz, Isometrisch, HIIT, Skill, Frei, Quick, Mobility, Outdoor (Datenmodell + Live-Modus).
- Live-Training: Start/Pause/Fortsetzen/Beenden, aktuelle/nächste/verbleibende Übung, Sätze abhaken, Wdh./Haltezeit/Gewicht/Tempo/RPE/RIR, Pausen-, Intervall- und Countdown-Timer **auf Zeitstempelbasis**, optionale Töne/Vibration, Übung überspringen/ersetzen/hinzufügen, Sätze/Wdh. ändern, Notizen, Wake Lock, Autosave nach jeder Eingabe, Zusammenfassung.
- Wiederherstellung nach App-Schließen; idempotentes Abschließen (keine Doppel-Einträge, Session-ID).
- Bei Zeitmangel: Umfang reduzieren, nie Pausen kürzen.
- Plan-Editor, Wochen-/Monatskalender (Grundsystem), Verschieben, Ersatztraining, Pausen (Krankheit/Urlaub).
- Regelbasierte Anpassung (Steigerung nach mehrfach problemlosem Abschluss, Reduktion bei hoher Anstrengung/Müdigkeit/Schmerz, Ersatz bei fehlender Ausrüstung) – mit Begründung, Bestätigung, Undo.
- Historie, Korrektur von Sätzen/Wdh., Rekorde aus echten Sätzen.
**Abnahme:** vollständiges Training durchführbar · Wiederherstellung nach Unterbrechung · Timer korrekt nach Sperren/Wechseln · zuverlässige Speicherung · Korrekturen möglich.

## V3 – EXERCISE LIBRARY ✅ umgesetzt (0.3.0), wartet auf Abnahme – offene Punkte: TASKS.md
- ≥ 300 echte, unterscheidbare Übungen/Varianten mit allen Feldern (ID, DE/EN-Name, Beschreibung, Schwierigkeit, Kategorie, Bewegungsmuster, primäre/sekundäre Muskeln, Ausrüstung, Schritte, Fehler, Sicherheit, leichter/schwerer, Progressionen, Wdh./Zeit, Quellen). Datensätze als versionierte JSON-Dateien mit Schema-Test (Eindeutigkeit, Referenzen).
- Suche, Filter (Muskel, Ausrüstung, Schwierigkeit, Modus), Favoriten, persönliche Historie/Rekorde je Übung.
- Übungseditor: eigene Übungen inkl. Bild/Video-Import (lokal, Größenlimit), Duplizieren, Export, Löschen mit Referenzschutz.
- Programmbibliothek (Anfänger, Fortgeschritten, Push/Pull, Handstand-, L-Sit-, Muscle-up-, Front-Lever-Vorbereitung, Mobilität, Ausdauer, Jogging, MTB-Ergänzung, ohne Ausrüstung) – nur passend zu Ausrüstung/Leistungsstand.
- Workout Generator (offline, regelbasiert), Quick Training (5/10/15/20/30/x min, Ruhetag als Option), Travel Mode, Ausrüstungsverwaltung, Leistungstests (ohne Maximalzwang, Testhistorie, Intervalle).
- Fehlende Medien sichtbar kennzeichnen.

## V4 – PERFORMANCE CENTER ✅ umgesetzt (0.4.0), wartet auf Abnahme – Abweichungen: ADR-019 (SVG statt ECharts), ADR-020 (PDF über Druck), ADR-021 (Strecken ohne Online-Karte)
- Statistikzentrum mit ECharts (lazy geladen): Einheiten, Dauer, Häufigkeit, Wdh., Sätze, Haltezeiten, Volumen, Muskelgruppenverteilung, Skills, Outdoor, XP, Belastung; Zeiträume 7/30/90/365/individuell/gesamt; konfigurierbare Karten; fehlende Daten ≠ 0.
- Rekordarchiv (Historie, manuelle Rekorde, Korrektur → Neuberechnung).
- Kalender mit Heatmap, Nachtragen, Zuständen (geplant/erledigt/Ruhe/Krank/Urlaub).
- Goal Manager (Ziele, Zwischenziele, Meilensteine, Zeitrahmen, Historie – keine Gewichtsziele).
- Performance Wrapped (Woche/Monat/Jahr, animiert, nur echte Daten).
- Exporte: PDF (clientseitig), CSV, JSON.
- GPS im Vordergrund (Geolocation API), Karte (Leaflet/MapLibre + lizenzkonforme Kacheln), Strecken ohne Kacheln darstellbar, GPS-Lücken markiert, GPX-Import, Höhenprofil.

## V5 – RPG SYSTEM ✅ umgesetzt (0.5.0), wartet auf Abnahme – Details: ADR-024 bis ADR-029
- `xpTransactions` als Ledger mit eindeutigem Quellschlüssel (z. B. `workout:<id>`) → keine Doppelbuchung; Level/Rang berechnet (`modules/rpg/progression.ts`).
- Ränge Rookie…Ascendant, konfigurierbare Kurve, Rangaufstiegsanimation, Level-Historie.
- Erfolge, Abzeichen, Titel, Wochen-/Monatsmissionen, saisonale Events, Streak nach Wochenroutine (Ruhe/Krankheit/Pause neutral).
- Skill Tree (Push/Pull/Core/Balance/Mobility/Endurance) mit Voraussetzungen, Progressionen, Sicherheitsinfos, manueller Leistungsbestätigung.
- 3D-Charakter (Three.js/R3F, lazy): Erstellung, Drehen, Kleidung/Farben, Abzeichen/Titel, Inventar, Idle-/Level-up-/Sieg-Animationen, Effekte; Grafikstufen. Spielwerte (Kraft, Ausdauer, Balance, Mobilität, Technik) nur aus Trainingsdaten, nie aus Körpermerkmalen.

## V6 – HEALTH CENTER ✅ umgesetzt (0.6.0), wartet auf Abnahme – ADR-033 bis ADR-039
- Apple-Health-Import: ZIP/XML **streamend im Web Worker** (große Exporte), Vorschau, Kategorienauswahl, Duplikaterkennung (Quelle+Typ+Zeitraum+Wert), Quellenpriorität Watch vs. iPhone (keine Doppelzählung), Zeitzonen, Einheiten, Abbruch, Transaktionen, Importhistorie, Workout-Routen (GPX).
- Kurzbefehle-Export (dokumentierte Kurzbefehle → JSON-Datei/Zwischenablage → Import).
- Manuelle Eingabe; Health Center; Sleep Lab (Phasen als Schätzung, Regelmäßigkeit, Trends, Jugend-Schlafempfehlung); Regenerationsanalyse gegen persönliche Baselines, ohne Scheinpräzision; Gesundheitstagebuch (alles optional); Analyselabor (frei kombinierbare Messwerte, getrennte Achsen, Datenquellen, keine Kausalaussagen); Gesundheitsberichte.

## V7 – NUTRITION CENTER ✅ umgesetzt (0.7.0), wartet auf Abnahme – ADR-040 bis ADR-045
- Barcode (ZXing im Browser, da iOS Safari kein `BarcodeDetector` hat) + manuelle Eingabe; Open Food Facts (ODbL, Attribution, Rate-Limits, lokaler Cache, unsichere Daten gekennzeichnet); eigene Produkte.
- OCR (Tesseract.js, lokal) für Zutaten/Nährwerttabellen mit Korrektur & Bestätigung.
- Kochbuch (Suche, Filter, Favoriten, Portionen, Zeiten, Alternativen, Timer), eigene Rezepte, regelbasierter Rezeptgenerator; Wochen-/Monatsplanung, Meal Prep, einfache Einkaufsliste, Kochmodus.
- Schnittstelle für KI-Essensscanner (Umsetzung V8). Keine Diäten, kein Ernährungstagebuch, keine Vorratsverwaltung.

## V8 – AI COACH ⏸ auf Wunsch übersprungen (ADR-046)
- Offline Coach (regelbasiert, als solcher gekennzeichnet).
- Chat-Bereich; Provider-Schnittstelle; Ollama über **eigenen Gateway** (`ai-server/`): Token-Auth, CORS-Allowlist, HTTPS im privaten Netz (z. B. Tailscale Serve oder eigene CA), nie öffentlich.
- KI-Control-Center: Status, Server, Verbindungstest, Modelle, Fähigkeiten (Text/Bild/Dokument/Video), Kontext, Parameter, Timeout, Abbruch, Fehler, Offline-Modus.
- Langzeitgedächtnis (ansehen/bearbeiten/löschen/exportieren/deaktivieren, Herkunft + Datum), Datenfreigaben je Kategorie.
- Wissensdatenbank mit echten Quellen. Dokument-/Bildanalyse, KI-Essensscanner (nur Vorschläge, keine Mengen/Allergene aus Fotos).
- Action-System: KI-Vorschlag → typisiertes JSON → Zod + Berechtigung → Vorschau → Bestätigung → Ausführung → Protokoll → Undo. Keine Code-/Shell-/SQL-Ausführung.

## V9 – 3D BODY LAB ✅ umgesetzt (0.9.0), wartet auf Abnahme – ADR-047 bis ADR-051
- Anatomiemodell (lizenziert, z. B. Z-Anatomy/BodyParts3D, CC BY-SA) – reduziert & komprimiert (Draco/Meshopt, KTX2), lazy, LOD; Ebenen Muskeln/Skelett/Sehnen/Gelenke; Auswahl, Isolation, Erklärungen, passende Übungen, persönliche Historie.
- Dynamische Muskelkarte aus dokumentierten Sätzen (keine Aussagen über Aktivierung/Regeneration).
- Übungsanimationen auf eigenem Rig (Play/Pause/Loop/Zeitlupe/Phasen/Kamera/Muskelhighlight); fehlende Animationen ehrlich kennzeichnen.
- Techniklabor: MediaPipe Pose (lokal, WASM), Skelett-Overlay, Wdh.-Zählung, Haltezeiten, Winkel (als Schätzung), Tempo, Videoimport, Zeitlupe, Vergleich, manuelle Korrektur, Erkennungsqualität sichtbar; Start mit Liegestütz, Kniebeuge, Klimmzug, Pike Push-up, Plank, Ausfallschritt. Aufnahmen standardmäßig weder gespeichert noch übertragen.
- Grafikstufen Performance/Balanced/Ultra wirksam, Speicherfreigabe.

## V10 – FINAL RELEASE
- Hinweis: Die JSON-Wiederherstellung wurde mit 0.5.2 vorgezogen (ADR-032); in V10 folgen Medien im Backup und der Rest.
- Widget-Bibliothek in der App; iOS-Homescreen-/Sperrbildschirm-Widgets über Scriptable + Kurzbefehle (Daten per exportierter Widget-Datei, standardmäßig ohne Gesundheitsdaten, mit Aktualisierungszeit).
- Erinnerungen: In-App, ICS-Kalenderexport (zuverlässigster kostenloser Weg), Kurzbefehle-Automationen; Web Push nur, falls ohne kostenpflichtigen Server praktikabel.
- Backup-Wiederherstellung (Vorschau, Validierung, Duplikate, Konflikte, Versionen), optional ZIP inkl. Medien.
- Kanäle Development/Testing/Stable vollständig, Update-Hinweise, kontrollierte Aktivierung (nicht während aktivem Training), Migrationen, Rollback, Release Notes.
- Sicherheits-, Performance-, Integrations- und iPhone-Abnahme; vollständige Doku.

---

## Nicht umsetzen
Adventure Mode · Story-Kampagne · Athlete Passport · Training Locations · separates Performance Comparison · Smart Schedule · separates Athlete Journal · Theme Studio · Training Experiments · Time Capsule · sichtbarer Module Manager · Biomechanik-Labor · Kraftvektor-/Drehmoment-Simulation · anatomisches Lernsystem · Quiz · Prüfungen · Vorratsverwaltung · Kühlschrank-/Kassenzettelscanner · Ernährungstagebuch · umfangreiche Einkaufsverwaltung · Sprachassistent · soziale Funktionen · Freunde · Online-Ranglisten · Multiplayer · ungefragte KI-Nachrichten · automatische Cloud-Backups · Jahres-Trainingsplanung · Lootboxen · Echtgeldkäufe.

Ausdrücklich **Bestandteil**: freiwilliges Gesundheitstagebuch, Trainingsnotizen, App-Themes, modulare Architektur, historische Leistungsdiagramme.
