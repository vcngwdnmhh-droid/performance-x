# Changelog

Format angelehnt an „Keep a Changelog“. Versionen: 0.x = Entwicklungsversionen V1–V9, 1.0.0 = V10 Final Release.

## [0.9.0] – 2026-12-21 – V9 3D Body Lab
V8 (KI) wurde auf Wunsch übersprungen, deshalb gibt es keine Version 0.8.
### Neu
- **3D-Anatomie:** 47 Muskeln und Muskelgruppen, 20 Knochen, 5 Sehnen und Bänder, 8 Gelenkbereiche. Drehen, zoomen, antippen, Ebenen, allein zeigen, Erklärungen, passende Übungen und dein Verlauf.
- **Muskelkarte:** Verteilung deiner eingetragenen Sätze in 3D für 7, 30, 90 Tage oder alles.
- **Übungsanimationen** für 82 Übungen direkt auf der Übungsseite: Zeitlupe, einzelne Phasen, freie Kamera, Hauptmuskeln farbig.
- **Techniklabor** für Liegestütz, Kniebeuge, Klimmzug, Pike Push-up, Ausfallschritt und Plank: zählt über Kamera oder eigenes Video, schätzt Winkel und Tempo, Ergebnis korrigierbar, zwei Videos vergleichen. Nichts wird aufgenommen oder übertragen.
- Datenbank-Schema v7, im Backup enthalten.

## [0.7.0] – 2026-12-18 – V7 Nutrition Center
### Neu
- **Kochbuch** mit 26 Rezepten: Suche, Filter (Anlass, Dauer, Zubereitung), Favoriten, Portionen umrechnen, Alternativen, mögliche Allergene. Eigene Rezepte anlegen, vorhandene als Kopie anpassen.
- **Kochmodus:** großer Text Schritt für Schritt, Zutaten je Schritt, mehrere Timer, Bildschirm bleibt an, macht nach dem Neuöffnen dort weiter.
- **Mahlzeitenplan** für Woche und Monat, **Meal Prep** mit Haltbarkeitshinweis, Vorwoche übernehmen.
- **Einkaufsliste:** abhaken, bearbeiten, aus Rezepten oder der ganzen Woche befüllen (gleiche Zutaten werden addiert), als Text kopieren.
- **Barcode-Scanner** (Kamera, Foto oder Ziffern) und **Produktsuche** über Open Food Facts, offline gespeichert; eigene Produkte.
- **Etikett lesen:** Texterkennung auf dem Gerät für Zutaten und Nährwerttabelle, Text korrigierbar.
- **Rezeptgenerator** nach festen Regeln (keine KI), **Vorlieben** für Ernährungsweise, Unverträglichkeiten und Abneigungen.
- Startseite zeigt die heute geplanten Mahlzeiten. Datenbank-Schema v6, Backup enthält alle Ernährungsdaten.
### Bewusst nicht enthalten
Kalorienziele, Diäten, Ernährungstagebuch, Bewertung von Lebensmitteln, Vorratsverwaltung (ADR-040). Gerichte per Foto erkennen folgt mit V8.

## [0.6.0] – 2026-12-18 – V6 Health Center
### Neu
- **Apple-Health-Import** (ZIP oder export.xml) im Hintergrund mit Fortschritt und Abbruch, Vorschau und Auswahl der Bereiche; Schritte/Distanz ohne Doppelzählung von Uhr und iPhone; erneuter Import ohne Duplikate; Workouts mit Routen (erscheinen unter Strecken); Importhistorie mit „Entfernen“.
- **Kurzbefehle-Format** zum Einfügen oder als Datei.
- **Health Center:** Erholung gegen die eigenen Werte (gut erholt / normal / eher erschöpft / zu wenig Daten) mit Begründungen, Werte, manuelle Einträge.
- **Sleep Lab:** Dauer, Zeiten, Regelmäßigkeit, Empfehlung 8–10 h (13–17 J.), Phasen als Schätzung.
- **Gesundheitstagebuch:** Energie, Stimmung, Stress, Muskelkater, krank – alles freiwillig.
- **Analyselabor** (zwei Messwerte, getrennte Skalen, keine Kausalaussagen) und **Gesundheitsbericht** (Druck/PDF).
- Startseite: Karte „Gesundheit & Regeneration“ mit echten Daten. Datenbank-Schema v5.
### Behoben
- Dialoge auf dem Handy: bei langem Inhalt konnten die Knöpfe unten verdeckt sein.
### Bewusst nicht importiert
Gewicht, Körperfett, BMI, Kalorien, Geburtsdatum u. a. (ADR-034).

## [0.5.2] – 2026-12-18 – Backup-Wiederherstellung
### Neu
- **Backup einspielen** unter Einstellungen → Daten & Speicher: Vorschau mit Anzahl je Bereich und fehlerhaften Einträgen, „Ergänzen“ oder „Ersetzen“ (mit Sicherung des aktuellen Stands).
- Ein vollständiges Backup lässt sich auch direkt auf dem Startbildschirm einspielen (z. B. neues Gerät oder Wechsel zur Stable-Version).

## [0.5.1] – 2026-12-17 – Korrekturen nach Nutzertest
### Behoben
- Alter (und alle anderen Zahlenfelder) ließ sich auf dem Handy nicht frei eingeben – es sprang auf 10 oder 99. Jetzt freie Eingabe, Prüfung beim Verlassen des Felds, Kommazahlen wo sinnvoll (z. B. 2,5 kg).
- Unfertige Einrichtung ging verloren, wenn das iPhone die App im Hintergrund schloss. Sie wird jetzt laufend gespeichert und lässt sich fortsetzen.
### Neu
- Hinweis in Safari auf iPhone/iPad: Safari und die App auf dem Home-Bildschirm speichern getrennt – immer über das Symbol öffnen.

## [0.5.0] – 2026-12-17 – V5 RPG-System
### Neu
- **XP-Ledger** mit eindeutigen Quellen (keine Doppelbuchung), sichtbarer Verlauf mit Begründung, Korrekturen und Stornierungen; Level, Ränge (Rookie … Ascendant), Level-Historie und Level-up-Feier.
- **Jugendgerechte Regeln:** max. 2 Einheiten pro Tag und 6 in 7 Tagen bringen XP, bei gemeldeten Schmerzen nur Grund-XP, Pausen kosten nie etwas.
- **Missionen:** Woche (Routine nach Plan + 2 wechselnde), Monat, Saison-Event; pausiert bei eingetragener Pause, abgelaufen ohne Strafe.
- **Erfolge** mit Datum, **Titel** zum Anzeigen.
- **Skill Tree** mit 86 Knoten in 6 Zweigen, Sicherheitshinweisen, Fortschritt und ehrlicher Selbstbestätigung.
- **Spielwerte** Kraft, Ausdauer, Balance, Mobilität, Technik – nur aus Trainingsdaten, mit Erklärung.
- **3D-Charakter** (Three.js, nur auf Charakterseiten geladen) mit Drehen, Idle-, Level-up- und Siegesanimation; Aussehen und kosmetisches Inventar; 2D-Fallback.
- Datenbank-Schema v4, verlustfreie Migration.

## [0.4.0] – 2026-12-17 – V4 Performance Center
### Neu
- **Analyse:** Zeiträume 7/30/90/365 Tage, Gesamt und frei wählbar; Karten Übersicht, Verlauf (Minuten/Einheiten/Sätze), Muskelgruppen, Skills, Outdoor & Ausdauer, Belastung (Session-RPE), Trainingstage-Heatmap, neueste Rekorde, Ziele; Karten ein-/ausblendbar und sortierbar.
- **Rekorde:** automatisch aus den besten Sätzen (Wiederholungen, Haltezeit, Zusatzgewicht) mit Verlauf, manuelle Rekorde.
- **Ziele:** Übungs-, Häufigkeits-, Test- und eigene Ziele mit Zwischenzielen, optionalem Zeitrahmen und Verlauf – ohne Gewichts- oder Körperziele.
- **Rückblick** für Woche, Monat und Jahr als animierte Folien.
- **Strecken & GPS:** Aufzeichnung im Vordergrund, GPX-Import, Streckenbild ohne Online-Karte, GPS-Lücken, Höhenprofil, Anstieg/Abstieg, Tempo.
- **Export:** CSV (Sätze, Einheiten), JSON (Leistungsdaten), PDF-Bericht über die Druckfunktion.
- Sätze lassen sich nach Abschluss einer Einheit korrigieren; Rekorde und Statistiken folgen sofort.
- Datenbank-Schema v3 (Ziele, manuelle Rekorde, Strecken), verlustfreie Migration.
### Behoben
- „Nachtragen“ konnte bei schnellem erneutem Aufruf den alten Inhalt zeigen (Gefahr doppelter Einträge).
- Auswahlfelder mit vielen Optionen werden auf dem Handy umgebrochen statt gequetscht.
- Onboarding: sehr schnelle Eingaben direkt nach „Weiter“ konnten verloren gehen (Fokuswechsel).

## [0.3.0] – 2026-12-17 – V2 Training Engine + V3 Übungsbibliothek
### Neu
- **Training:** persönlicher Startplan aus dem Profil (Vorschau, neu würfeln, übernehmen), Wochenplan-Editor, Vorlagen mit Blöcken (Aufwärmen/Haupt/Cooldown), Sätzen, Wiederholungsbereichen, Pausen und Gruppen (Supersatz/Zirkel).
- **Live-Training:** Sätze mit Wdh./Zeit/Zusatzgewicht/RPE/RIR/Tempo/Strecke, Satzpausen- und Halte-Timer auf Zeitstempelbasis, HIIT-Intervalle, Pause/Fortsetzen, Übung ersetzen/überspringen/hinzufügen/verschieben, Notizen, Schmerz melden, Signalton, Bildschirm anlassen (Wake Lock), Speichern nach jeder Eingabe, Wiederherstellung nach Neustart, Zusammenfassung.
- **Check-in vor dem Training** (optional) mit begründeten Anpassungen nur für diese Einheit; Mobility-Empfehlung bei Schmerzen.
- **Fortschrittsvorschläge** nach der Einheit (konservativ, nur mit Bestätigung, Änderungsprotokoll mit Rückgängig).
- **Kalender:** Monatsansicht, Pausen (Krankheit/Urlaub/Pause), Verschieben, Auslassen, Zusatztraining.
- **Verlauf:** Einheiten mit Details, Löschen, Nachtragen vergangener Einheiten.
- **Übungsbibliothek:** 311 Übungen mit Ausführung, Fehlern, Sicherheit, Muskeln, Ausrüstung und Progressionsketten; Suche (DE/EN, umlauttolerant) und Filter; eigene Übungen mit Fotos/Videos (lokal).
- **Programme** (8), **Workout Generator** mit Travel Mode, **Quick Training**, freiwillige **Leistungstests** ohne Maximalzwang.
- Dashboard-Karten „Nächstes Training“, „Diese Woche“, „Trainingsserie“, „Letzte Einheiten“ zeigen echte Daten.
- Datenbank-Schema v2 (8 neue Tabellen), verlustfreie Migration von v1.
### Geändert
- Hinweis „Offline bereit“ schließt sich nach 6 s selbst (verdeckte auf dem Handy Bedienelemente).
- Update-Hinweis ist während eines laufenden Trainings gesperrt.
- Ausrüstungskatalog um Möbel, niedrige Stange, Stange/Pfosten und Langhantel erweitert (bestehende IDs unverändert).

## [0.1.0] – 2026-12-17 – V1 Foundation
### Neu
- Projektgrundlage: Vite, React, TypeScript (strict), Tailwind, Dexie, Zod, PWA (Workbox).
- PERFORMANCE-X-Identität: Logo, App-Icons, Splashscreen, Designsystem in Schwarz/Blau mit Themes und Akzentfarben.
- Navigation für iPhone (Bottom-Navigation) und PC (Sidebar).
- Onboarding mit Profil, Ausrüstung, Ausgangswerten und priorisierten Zielen; Import aus privater Profildatei.
- Anpassbares Home-Dashboard mit ehrlichen Leerzuständen.
- Profil- und Einstellungsseiten, Daten & Speicher (JSON-Backup, Löschen), App-Info.
- Offline-Start, Update-Hinweis mit Bestätigung, getrennte Kanäle Development/Testing/Stable.
- CI-Workflow und manuelles GitHub-Pages-Deployment.
- 42 Unit-/Integrationstests, 16 E2E-Tests.
