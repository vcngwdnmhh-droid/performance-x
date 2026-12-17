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

### Ab V4 zusätzlich geplant
Rekordberechnung, Zeitzonen, Einheiten, Migrationen v1→vN mit Echtdaten-Fixtures, Health-Import (große Dateien, Duplikate), Backup/Restore, KI-Action-Validierung (manipulierte Antworten, unzulässige Aktionen), Performance (große Historien, 3D-Speicher).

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
| P10 | Kamera, Barcode, OCR | V7/V9 |
| P11 | Pose-Erkennung, 3D-Anatomie, Charakteranimation (FPS, Wärme, Speicher) | V5/V9 |
| P12 | Große Health-Importe | V6 |
| P13 | Kurzbefehle, Scriptable-Widgets (Home/Sperrbildschirm), Erinnerungen | V6/V10 |
| P14 | GPS im Vordergrund und mit gesperrtem Display | V4 |
| P15 | Verbindung zur lokalen PC-KI | V8 |

## PC-Praxistests (Windows)
Chrome/Edge: Installation als App (Adressleiste → Installieren), Sidebar-Layout ab 1024 px, Tastaturbedienung (Tab-Reihenfolge, Fokus sichtbar, „Zum Inhalt springen“), Offline-Start.
