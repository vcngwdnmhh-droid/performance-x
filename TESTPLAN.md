# Testplan – PERFORMANCE X

## Automatisiert (jede Version, lokal und in CI)

| Stufe | Werkzeug | Befehl |
|---|---|---|
| Typen (strict) | TypeScript | `npm run typecheck` |
| Lint | ESLint + typescript-eslint + react-hooks | `npm run lint` |
| Unit & Integration | Vitest + jsdom + fake-indexeddb + Testing Library | `npm test` |
| End-to-End | Playwright (Chromium Desktop + Mobil-Viewport 390×844) gegen Produktions-Build | `npm run test:e2e` |
| Lizenzen | `scripts/check-licenses.mjs` | `npm run licenses` |
| Sicherheit | npm audit (Produktion) | `npm audit --omit=dev` |
| Build | Vite + Workbox | `npm run build` |

### V1-Abdeckung
- **Unit:** XP-Kurve/Ränge (Grenzen, Monotonie, ungültige Werte), Datumsfunktionen (Wochenstart Montag, Monats-/Jahreswechsel, lokale Tagesschlüssel, Altersschätzung), Validierung (Profil, Import-Formate, Einstellungen inkl. beschädigter Daten), Dashboard-Layout (Normalisierung, Verschieben, Sichtbarkeit).
- **Integration:** DB-Schema v1, Kanal-DB-Name, Wiederöffnen ohne Datenverlust, Profil speichern/aktualisieren/ablehnen, Einstellungen inkl. gleichzeitiger Änderungen, Backup-Format, Löschen. App-Komponententests: Onboarding (Pflichtfeld, Speicherung), ehrliche Leerzustände, Dashboard-Karte ausblenden.
- **E2E:** Onboarding → Dashboard → Reload, Einstellungen persistent, Profil bearbeiten, alle Hauptnavigationsziele, JSON-Export, Löschen mit Bestätigung, Manifest/Icons/CSP, **Offline-Start nach erstem Besuch** (Service Worker).

### V2/V3-Abdeckung
- **Unit:** Bibliothek (≥ 300 Übungen schema-gültig, eindeutige IDs/Namen, gültige Progressionsreferenzen, keine doppelten Muskeln), Filter (Umlaute), Alternativen, Live-Engine (Sätze, Supersatz/Zirkel-Reihenfolge, Pausen-/Halte-Timer auf Zeitstempelbasis, Pause/Fortsetzen, Ersetzen, Überspringen, Reihenfolge, Zusammenfassung mit `null` statt 0, Intervalle), Generator (alle Schwerpunkte, Zeitbudget, Ausrüstung, Determinismus), Startplan, Kalender (Pause/Verschieben/Auslassen/Zusatz, kein Plan vor Erstellungsdatum), Wochenserie (Pausen neutral), Check-in-Regeln, Fortschrittsvorschläge (Sperre bei Schmerz/hoher Anstrengung), Leistungstests.
- **Integration:** Schema v2 + Migration v1→v2 ohne Datenverlust, Repository (Validierung, Vorlage löschen, eigene Übung archivieren statt löschen, Medienlimit, Undo), Backup ohne Medien-Blobs.
- **E2E:** Startplan → Vorlagen/Kalender, Quick Training → Sätze → Neuladen während des Trainings → Beenden → Verlauf/Dashboard, Bibliothek (Suche, Details, Verlauf, fehlende Medien), eigene Übung mit Validierung, Generator → Vorlage, Kalender-Pause, **kein horizontales Überlaufen** aller neuen Seiten im Mobil-Viewport.

### V4-Abdeckung
- **Unit:** Zeiträume und Buckets (Tag/Woche/Monat), Übersicht mit `null` statt 0, Belastung (sRPE, unbekannt ≠ 0), Muskelverteilung, Outdoor-Strecke ohne Doppelzählung, Heatmap; Rekorde (Wdh./Haltezeit/Zusatzgewicht, Neuberechnung nach Korrektur, manuelle Rekorde); Ziele (Validierung, Fortschritt, Zwischenziele, „keine Daten“); Rückblick (Zeiträume, Vergleich nur mit trainierten Zeiträumen); GPS (Haversine, Lücken je Quelle, Genauigkeitsfilter, Höhen-Glättung, Ausdünnen mit sichtbaren Lücken), GPX-Parser inkl. bösartiger/kaputter Dateien; CSV-Escaping inkl. Formel-Injection; Layout-Normalisierung.
- **Integration:** Schema v3 + Migration v2→v3, GPS-Aufzeichnung (atomar anhängen, Punktlimit, Verwerfen < 2 Punkte, nur eine Aufzeichnung), GPX-Import, Ziele mit Verlauf, Backup enthält V4-Tabellen.
- **E2E:** Analyse/Rekorde/Satzkorrektur/Rückblick mit echten Daten, Ziele (Validierung, Zwischenziel, erledigt), GPX-Import mit Strecke/Höhenprofil/Löschen, ungültige GPX-Datei, CSV-Download + Bericht, Kartenlayout speichern, kein horizontales Überlaufen aller V4-Seiten.

### V5-Abdeckung
- **Unit:** Skill-Tree-Daten (alle Übungen/Voraussetzungen existieren, keine Zyklen), Knoten erst nach zwei Einheiten oder Selbstbestätigung, abgedeckte leichtere Stufen ohne XP; XP-Regeln (Deckel, Schmerz nur Grund-XP, max. 2/Tag und 6 in 7 Tagen, keine Rekord-XP bei Schmerz), eindeutige Quellschlüssel; Ledger-Abgleich (idempotent, Korrektur, Stornierung, Wiederherstellung), Level-Historie; Wochen/Serien mit neutralen Pausewochen; Missionen (deterministisch, nie mehr als der Plan, pausiert/abgelaufen ohne Nachteil); Erfolge mit Datum; Spielwerte `null` ohne Daten; Inventar (gesperrte Teile werden ersetzt, Titel).
- **Integration:** Schema v4 + Migration v3→v4.
- **E2E:** XP aus echtem Training mit Begründung, Level-up nur einmal, gelöschte Einheit storniert XP sichtbar; Skill selbst bestätigen/zurücknehmen; Charakter speichern, gesperrte Teile nicht wählbar, 2D-Fallback bei Grafikstufe „Performance“; Missionen/Erfolge; kein horizontales Überlaufen.

### V6-Abdeckung
- **Unit:** Datumsformate/Zeitzonen, Nacht-Zuordnung, Attribut-Dekodierung, Einheiten; Streaming-Parser unabhängig von Chunk-Grenzen; Schritte ohne Doppelzählung, Herzfrequenz-Tageswerte, Watch-Priorität; Körperdaten/Geburtsdatum werden nicht gelesen; Schlafnächte mit Phasen, Bett-Zeit, Nickerchen ausgeschlossen; Workouts mit Distanz/Route; echtes ZIP (deflate) inkl. Route; reine export.xml; fremde/kaputte Dateien; Abbruch; Sleep-Statistik, Empfehlung, Erholung (zu wenig Daten / auffällig / gut / krank), Labor-Reihen mit `null`; Repository: nur gewählte Kategorien, idempotent, manuelle Einträge bleiben, Import entfernen, Tagebuch-Validierung, Kurzbefehle-Format. Migration v4→v5.
- **E2E:** Apple-ZIP im Web Worker (Produktions-Build) → Vorschau → Speichern → erneut ohne Duplikate → Sleep Lab, Startseite (4.000 statt 7.500 Schritte), Route unter Strecken; Seitenbreite mit Daten; falsche Dateien; Tagebuch/manueller Schlaf/Erholung inkl. krank; Kurzbefehl einfügen; kein horizontales Überlaufen.

### V7-Abdeckung
- **Unit:** Rezeptkatalog (Schema, jede Zutat kommt in einem Schritt vor, Ernährungsweise stimmt, Garhinweis bei Fleisch, keine Kalorienaussagen), Allergen-Hinweise mit Ausnahmen, Vorlieben, Suche/Filter, Mengen, Einkaufsliste ohne erfundene Mengen, Haltbarkeit, Barcode-Prüfziffer, Generator (je 200–300 Zufallsfälle: Zeitlimit, Vorlieben, nichts Rohes ohne Herd), Etikett-Text, Open-Food-Facts-Abbildung, Fehler und Begrenzung; Repository: eigene Kopien, Plan ohne Überschreiben, Backup-Rundlauf. Migration v5→v6.
- **E2E (Produktions-Build):** Kochbuch → Portionen → Liste → Plan → Startseite; eigenes Rezept, Kochmodus mit Timer nach Neuladen; Meal Prep mit Haltbarkeitswarnung; Vorlieben und Generator; echter EAN-13 aus Foto und aus simuliertem Kamerabild, Kamera verweigert; Produkt offline aus dem Cache; echte Texterkennung ohne fremde Netzwerkzugriffe; kein horizontales Überlaufen. Open Food Facts ist in Tests simuliert.

### V9-Abdeckung
- **Unit:** Anatomiedateien (alle Strukturen vorhanden, richtige Seite und Lage, Größe, beschädigte Dateien), Muskelkarte, jede Animation in 40 Bildern (Reichweite, Boden, Gelenkgrenzen, Kontaktpunkte), Technikanalyse gegen die eigenen Animationen als Referenz (genaue Zahl bei 10, 15 und 30 Bildern/s, falsche Übungen, schlechte Sicht, Aussetzer, Teilbewegungen), keine Protokolladresse in der Pose-Bibliothek. Migration v6→v7.
- **E2E (Produktions-Build):** Anatomie bedienen und offline laden; Muskelkarte aus echter Einheit; Animation steuern; echte Pose-Erkennung in Video und simulierter Kamera mit abgefilmter App-Animation, Korrektur, nur Zahlen gespeichert, keine fremden Verbindungen; Vergleich; kein horizontales Überlaufen.

### Ab V8/V10 zusätzlich geplant
 Zeitzonen, Einheiten, Migrationen v1→vN mit Echtdaten-Fixtures, Health-Import (große Dateien, Duplikate), Backup/Restore, KI-Action-Validierung (manipulierte Antworten, unzulässige Aktionen), Performance (große Historien, 3D-Speicher).

## Manuelle iPhone-Praxistests
Automatisierte Tests in Chromium ersetzen **keine** Tests in Safari auf einem echten iPhone. Ergebnis wird im Release Report je Punkt als *bestanden / fehlgeschlagen / nicht durchgeführt* eingetragen – nie geschätzt.

| # | Test | ab |
|---|---|---|
| P1 | Installation über Safari „Zum Home-Bildschirm“, Icon & Name korrekt | V1 |
| P2 | Start im Standalone-Modus (keine Safari-Leisten), Splashscreen | V1 |
| P3 | Safe Areas (Notch/Dynamic Island, Home-Indikator), Bottom-Navigation erreichbar | V1 |
| P4 | Onboarding vollständig, Tastatur verdeckt keine Eingaben, kein Zoom bei Eingabe | V1 |
| P5 | App schließen/neu öffnen → Profil und Einstellungen erhalten | V1 |
| P6 | Flugmodus → App startet und zeigt lokale Daten | V1 |
| P7 | Update-Hinweis erscheint nach neuem Deployment, Daten bleiben | V1 |
| P8 | JSON-Backup speichern (Dateien-App) | V1 |
| P9 | Timer nach Sperren des Geräts, Wake Lock, Signalton (Details: docs/TESTANLEITUNG-V2-V3.md) | V2 |
| P10 | Kamera, Barcode, OCR (Details: docs/TESTANLEITUNG-V7.md) | V7/V9 |
| P11 | Pose-Erkennung, 3D-Anatomie, Charakteranimation (FPS, Wärme, Speicher; Details: docs/TESTANLEITUNG-V9.md) | V5/V9 |
| P12 | Große Health-Importe | V6 |
| P13 | Kurzbefehle, Scriptable-Widgets (Home/Sperrbildschirm), Erinnerungen | V6/V10 |
| P14 | GPS im Vordergrund und mit gesperrtem Display (Details: docs/TESTANLEITUNG-V4.md) | V4 |
| P15 | Verbindung zur lokalen PC-KI | V8 |

## PC-Praxistests (Windows)
Chrome/Edge: Installation als App (Adressleiste → Installieren), Sidebar-Layout ab 1024 px, Tastaturbedienung (Tab-Reihenfolge, Fokus sichtbar, „Zum Inhalt springen“), Offline-Start.
