# Release Report – V9 3D Body Lab

| | |
|---|---|
| Version | 0.9.0 (V9 – 3D Body Lab; V8 auf Wunsch übersprungen) |
| Datum | 21.12.2026 |
| Kanal | Development – veröffentlicht unter https://vcngwdnmhh-droid.github.io/performance-x/dev/ (22.12.2026, nach Zustimmung) |
| Status | **Automatisierte Tests bestanden. iPhone-Praxistests nicht durchgeführt. Wartet auf Abnahme.** |

## Implementierte Funktionen
- **3D-Anatomie** mit 80 Strukturen in vier Ebenen, Auswahl, Isolieren, Erklärungen, Übungen, Verlauf.
- **Muskelkarte** aus dokumentierten Sätzen.
- **Übungsanimationen:** 67 Bewegungen für 82 Übungen, Zeitlupe, Phasen, freie Kamera.
- **Techniklabor:** sechs Übungen, Kamera und Video, Zählen, Haltezeit, geschätzte Winkel und Tempo, Hinweise, Korrektur, Videovergleich.

## Abnahmekriterien
| Kriterium | Ergebnis |
|---|---|
| 3D-Modelle frei steuerbar | ✅ |
| Anatomische Strukturen sinnvoll zugeordnet | ✅ automatisch geprüft und angesehen; keine fachliche Prüfung durch Dritte |
| Animationen lassen sich bedienen | ✅ |
| Kameraanalyse bei unterstützten Übungen | ✅ simuliert mit abgefilmter App-Figur (Kniebeuge); übrige Übungen nur mit berechneten Gelenkpunkten; **nie mit echten Menschen** |
| Geringe Erkennungssicherheit wird angezeigt | ✅ |

## Testergebnisse (21.12.2026, Windows 11)
| Prüfung | Ergebnis |
|---|---|
| TypeScript strict, ESLint | ✅ 0 Fehler |
| Unit-/Integrationstests | ✅ 341/341 |
| E2E (Desktop + Mobil) | ✅ 108/108 |
| Lizenzen | ✅ 29 Produktionspakete (neu: MediaPipe 0.10.21) |
| npm audit (Produktion) | ✅ 0 Schwachstellen |

### Während der Entwicklung gefunden und behoben
- **Datenschutz:** Die aktuelle MediaPipe-Version sendet Nutzungsdaten an Google. Auf eine Version ohne diese Funktion festgelegt (ADR-050).
- Neun Animationen hatten unmögliche Armwege oder den Kopf im Boden – durch die Geometrietests gefunden und korrigiert.
- Beim hoch erhöhten Liegestütz lag die Brust weit vor den Händen – korrigiert.
- Ohne echte Grafikkarte war die Pose-Erkennung achtmal langsamer als nötig (in der CI aufgefallen) – die App wählt jetzt den schnelleren Weg.
- Videos ohne Längenangabe wurden abgelehnt – die Länge wird jetzt ermittelt.

## Performance
Start-Bundle 174 KB gzip (unverändert). Anatomie 137–681 KB, Pose-Erkennung etwa 15 MB (übertragen rund 9 MB), alles erst bei Bedarf. 3D zeichnet nur bei Bewegung. **Nicht gemessen:** Bildrate, Wärme und Speicher auf dem iPhone.

## Praxistests iPhone – **nicht durchgeführt**
B1–B12 (docs/TESTANLEITUNG-V9.md), dazu die offenen Tests aus V1–V7.

## Bekannte Grenzen
- Eine Kamera schätzt Winkel nur in der Bildebene. Von der Seite filmen, sonst sind die Werte ungenau.
- Animationen sind vereinfacht, der Handstand wird ohne Wand gezeigt. 229 Übungen haben noch keine Animation.
- Nur wenige Sehnen und Bänder; große Gelenke als Markierung.
- Modell einer erwachsenen männlichen Person, ohne Gesichtsmuskeln und Organe.

## Live-Prüfung Development (22.12.2026, nach Deployment mit Zustimmung)
Chromium (Playwright, Desktop und Mobil-Ansicht 390 px) gegen die Dev-Seite:
- Version 0.9.0; eine nachgebaute Datenbank von 0.7.0 (Schema v6) mit Profil und Einkaufsliste bleibt beim Wechsel erhalten; Offline-Start; keine Konsolenfehler, keine fremden Verbindungen.
- E2E-Tests von Body Lab, Ernährung, Gesundheit und Backup: im ersten Lauf 49 von 50. Der Fehlschlag (Phasenanzeige der Animation) war ein Zeitproblem des Tests: 360 Phasenschritte live ohne Abweichung; nach Korrektur des Tests bestanden.
- Kamera (nachgestellt) und Video nutzen die abgefilmte App-Figur, nicht echte Menschen.

**Nicht geprüft:** echtes iPhone (Safari/Home-Bildschirm).

---

# Release Report – V7 Nutrition Center

| | |
|---|---|
| Version | 0.7.0 (V7 – Nutrition Center) |
| Datum | 18.12.2026 |
| Kanal | Development – veröffentlicht unter https://vcngwdnmhh-droid.github.io/performance-x/dev/ (19.12.2026, nach Zustimmung) |
| Status | **Automatisierte Tests bestanden. iPhone-Praxistests nicht durchgeführt. Wartet auf Abnahme.** |

## Implementierte Funktionen
- **Kochbuch** mit 26 Rezepten, eigene Rezepte, Favoriten, Portionen, Alternativen, **Kochmodus** mit Timern.
- **Mahlzeitenplan** (Woche, Monat), **Meal Prep** mit Haltbarkeit, **Einkaufsliste**.
- **Barcode** (Kamera, Foto, Ziffern), **Open Food Facts** (Abfrage, Suche, Cache), eigene Produkte.
- **Texterkennung** für Etiketten auf dem Gerät, mit Korrektur.
- **Rezeptgenerator** nach Regeln, **Vorlieben/Unverträglichkeiten**, Schnittstelle für den KI-Essensscanner (V8).
- Kein Kalorienzählen, kein Tagebuch, keine Bewertung (ADR-040).

## Abnahmekriterien
| Kriterium | Ergebnis |
|---|---|
| Lebensmittel suchen oder scannen | ✅ automatisiert; Kamera nur simuliert |
| OCR-Ergebnisse korrigieren | ✅ |
| Rezepte speichern | ✅ |
| Mahlzeitenplanung | ✅ |
| Einkaufsliste bearbeiten | ✅ |
| Offline-Alternativen | ✅ Kochbuch, Plan, Liste, Generator, gespeicherte Produkte; Scanner und OCR nach der ersten Nutzung |

## Testergebnisse (18.12.2026, Windows 11)
| Prüfung | Ergebnis |
|---|---|
| TypeScript strict, ESLint | ✅ 0 Fehler |
| Unit-/Integrationstests | ✅ 249/249 |
| E2E (Desktop + Mobil) | ✅ 94/94 |
| Lizenzen | ✅ 28 Produktionspakete (neu: zxing-wasm, tesseract.js, deutsches Sprachmodell) |
| npm audit (Produktion) | ✅ 0 Schwachstellen |
| Echte Open-Food-Facts-Abfrage (Chromium, lokaler Build) | ✅ Suche und ein Produkt |
| Texterkennung offline nach erster Nutzung (Chromium) | ✅ |

### Während der Tests gefundene und behobene Fehler
- Sojasoße wurde nur als „Soja“ erkannt. Normale Sojasoße enthält Weizen – jetzt auch „Gluten“.
- Im Rezepteditor trugen Zeile und Eingabefeld dieselbe Beschriftung (verwirrend für Vorleseprogramme).
- Die Lizenzprüfung meldete ein nicht installiertes optionales Paket als Fehler.

## Performance
Start-Bundle 173 KB gzip (+5 KB). Scanner (knapp 1 MB) und Texterkennung (etwa 5 MB) werden erst bei der ersten Nutzung geladen.

## Praxistests iPhone – **nicht durchgeführt**
N1–N10 (docs/TESTANLEITUNG-V7.md), dazu die offenen Tests aus V1–V6.

## Bekannte Grenzen
- Texterkennung wurde nur mit sauberem, gedrucktem Text getestet. Gewölbte, glänzende oder sehr kleine Etiketten liefern schlechtere Ergebnisse.
- Allergen-Hinweise beruhen auf Zutatennamen und können etwas übersehen. Es zählt das Etikett.
- Die Rezepte sind nicht probegekocht.
- Der Timer-Ton kommt nur bei geöffneter App (iOS-Einschränkung).
- Open Food Facts ist eine Gemeinschaftsdatenbank; Einträge können fehlen oder falsch sein.

## Live-Prüfung Development (19.12.2026, nach Deployment mit Zustimmung)
Chromium (Playwright, Desktop und Mobil-Ansicht 390 px) gegen die Dev-Seite – 36/36 bestanden:
- Version 0.7.0; eine nachgebaute Datenbank von 0.6.0 (Schema v5) mit Profil wird beim Öffnen übernommen, das Profil bleibt erhalten; keine Konsolenfehler.
- Echte Open-Food-Facts-Abfrage per Barcode; Texterkennung online und danach offline.
- E2E-Tests von Ernährung, Gesundheit und Backup gegen die Live-Seite. Darin sind Open Food Facts und die Kamera simuliert; beim Backup-„Ersetzen“ wird nur die Sicherheitsabfrage geprüft.

**Nicht geprüft:** echtes iPhone (Safari/Home-Bildschirm).

---

# Release Report – V6 Health Center

| | |
|---|---|
| Version | 0.6.0 (V6 – Health Center; enthält 0.5.2 Backup-Wiederherstellung) |
| Datum | 18.12.2026 |
| Kanal | Development – veröffentlicht unter https://vcngwdnmhh-droid.github.io/performance-x/dev/ (18.12.2026, nach Zustimmung) |
| Status | **Automatisierte Tests bestanden. iPhone-Praxistests nicht durchgeführt. Wartet auf Abnahme.** |

## Implementierte Funktionen
- **Apple-Health-Import** (ADR-033/034/035): ZIP (inkl. ZIP64) oder export.xml; Entpacken mit der eingebauten `DecompressionStream`, Parsen als Datenstrom im Web Worker (keine neue Abhängigkeit, kein DOM); Fortschritt, Abbruch, Vorschau, Kategorien wählen; Schreiben in einer Transaktion; Importhistorie mit Entfernen; erneuter Import ohne Duplikate; manuelle Einträge werden nie überschrieben; Workout-Routen landen unter „Strecken“.
- **Datensparsamkeit:** Schlaf, Ruhepuls, HRV, Herzfrequenz (Tageswerte), Schritte, Distanz, Workouts. Nicht: Gewicht, Körperfett, BMI, Kalorien, Geburtsdatum, EKG u. a. – in der App sichtbar.
- **Kurzbefehle-Austauschformat** (ADR-038) mit Anleitung.
- **Health Center** mit Erholung gegen persönliche Basis (ADR-037), **Sleep Lab** (ADR-036), **Tagebuch**, **Analyselabor** (ADR-039), **Gesundheitsbericht**, manuelle Einträge, Startseiten-Karte.

## Testergebnisse (18.12.2026, Windows 11)
| Prüfung | Ergebnis |
|---|---|
| TypeScript strict | ✅ 0 Fehler |
| ESLint | ✅ 0 Fehler |
| Unit-/Integrationstests | ✅ 189/189 (V6: 12 Import/ZIP, 11 Analyse/Repository, 1 Migration) |
| E2E (Desktop + Mobil) | ✅ 76/76 – inkl. echtem ZIP-Import im Web Worker des Produktions-Builds |
| Lizenzen | ✅ 13 Produktionsabhängigkeiten, keine neue |
| npm audit (Produktion) | ✅ 0 Schwachstellen |
| Build | ✅ (Web Worker als eigene Datei) |

### Während der Tests gefundene und behobene Fehler
- **Dialoge auf dem Handy (alle):** Bei langem Inhalt verdeckte der Inhaltsbereich die Knöpfe unten („Speichern“ nicht antippbar). Ursache: fehlendes `min-h-0` im Scrollbereich – behoben im gemeinsamen Dialog.
- **Importhistorie:** Lange Wörter ließen die Seite auf dem Handy breiter als den Bildschirm werden (Safari zoomt dann heraus, Tippziele verrutschen). Behoben; der Überlauf-Test prüft die Seiten jetzt **mit** Daten.
- Zähler „manuelle Einträge behalten“ wurde den Tageswerten statt der Nächte abgezogen – korrigiert.

## Performance
Start-Bundle 168 KB gzip (+5 KB für die Gesundheitskarte der Startseite). Import im Web Worker, Speicherbedarf konstant (Streaming). **Nicht gemessen:** Dauer und Speicher bei echten, mehrere hundert MB großen Exporten auf dem iPhone (P12).

## Praxistests iPhone – **nicht durchgeführt**
H1–H11 (docs/TESTANLEITUNG-V6.md), dazu die offenen Tests aus V1–V5.

## Bekannte Grenzen
- Schritte/Distanz: Doppelzählungs-Schutz je Stunde ist eine Annäherung an Apples Logik – kleine Abweichungen zur Health-App möglich.
- Schlafphasen sind Schätzungen der Uhr; Nickerchen werden der Nacht nicht zugerechnet.
- ZIP-Import braucht iOS/Safari ≥ 16.4; sonst export.xml am PC entpacken.


## Live-Prüfung Development (18.12.2026, nach Deployment mit Zustimmung)
Chromium (Playwright, Desktop und Mobil-Ansicht 390 px) gegen die Dev-Seite – 18/18 bestanden:
- Version 0.6.0 auf der Info-Seite, Service Worker aktiv, App startet offline (inkl. Gesundheitsbereich), keine Konsolenfehler.
- Apple-Health-ZIP-Import im Web Worker mit Vorschau, Speichern und erneutem Import ohne Duplikate; Abbruch und falsche Dateien; Tagebuch, manueller Schlaf und Erholung ohne Import; Kurzbefehl-JSON; kein horizontaler Überlauf (bestehende E2E-Tests, gegen die Live-Seite ausgeführt).
- Backup herunterladen → alles löschen → beim Start wiederherstellen; Ergänzen mit Vorschau; beim Ersetzen nur die Sicherheitsabfrage (das eigentliche Ersetzen ist live nicht ausgeführt); falsche Datei wird abgelehnt.

## Nicht geprüft
- Kein Test auf einem echten iPhone (Safari/Home-Bildschirm), weder V6 noch V1–V5.
- Kein echter, großer Apple-Health-Export (Dauer, Speicherbedarf); ZIP-Import benötigt iOS 16.4 oder neuer.
---

# Release Report – 0.5.2 (Backup-Wiederherstellung)

| | |
|---|---|
| Version | 0.5.2 |
| Datum | 18.12.2026 |
| Anlass | Nutzer möchte die App jetzt dauerhaft nutzen – Daten müssen auf ein anderes Gerät / zur Stable-Version übertragbar sein |
| Status | **Automatisierte Tests bestanden (165 Unit, 66 E2E). Auf dem iPhone nicht geprüft.** |

## Umgesetzt (ADR-032)
- Backup einspielen mit Vorschau (Anzahl je Bereich, fehlerhafte Einträge, nicht enthaltene Fotos/Videos), „Ergänzen“ oder „Ersetzen“.
- „Ersetzen“ erst nach „Aktuellen Stand vorher sichern“ oder ausdrücklichem „Nicht nötig“.
- Vollständiges Backup direkt auf dem Startbildschirm einspielbar.
- Sicherheit: 60 MB-Limit, Format/Version, Zod je Zeile, eine Transaktion, keine zweite laufende Einheit, kein Wiederherstellen eines unfertigen Einrichtungs-Entwurfs.

## Tests
Unit: Rundlauf (Backup → alles löschen → Wiederherstellen), fremde/kaputte/neuere Dateien, fehlerhafte Zeilen, Ergänzen idempotent, Fotos eigener Übungen bleiben, keine zweite laufende Einheit. E2E: Backup → Löschen → Import auf dem Startbildschirm, Vorschau/Ergänzen/Ersetzen-Sperre, falsche Datei. Gesamt 165/165 Unit, 66/66 E2E.

## Grenzen
Fotos/Videos eigener Übungen sind weiterhin nicht im Backup (V10).

---

# Release Report – 0.5.1 (Korrekturen nach Nutzertest)

| | |
|---|---|
| Version | 0.5.1 |
| Datum | 17.12.2026 |
| Anlass | Rückmeldung vom iPhone: Alter nur 10 oder 99; nach erneutem Öffnen musste man neu anfangen |
| Status | **Automatisierte Tests bestanden (159 Unit, 60 E2E). Bestätigung auf dem iPhone ausstehend.** |

## Ursachen und Behebung
- **Alter 10/99:** Das gemeinsame Zahlenfeld begrenzte jede Eingabe sofort auf Minimum/Maximum. Jetzt freie Eingabe, Prüfung erst beim Verlassen („Bitte einen Wert von 10 bis 99 eingeben.“), Ziffernblock, Kommazahlen für kg/km/RPE (ADR-030). Gleicher Fehler im Live-Training-Zahlenfeld ebenfalls behoben; außerdem wurden Kommawerte (2,5 kg) dort bisher gerundet.
- **Neu anfangen müssen:** (1) Die unfertige Einrichtung lag nur im Arbeitsspeicher – wird jetzt laufend gespeichert und lässt sich fortsetzen. (2) Auf dem iPhone speichern Safari und die Home-Bildschirm-App getrennt; ein Hinweis erklärt das in Safari (ADR-031). Abgeschlossene Profile und Trainings wurden schon vorher dauerhaft gespeichert (E2E: Neuladen nach Einrichtung).

## Tests
Neu: Zahlenfeld (Unit + Komponententest „17 bei Minimum 10“), Einrichtungs-Entwurf (speichern, fortsetzen, kaputte Daten), iPhone-Erkennung, E2E: Alter tippen, Fortsetzen nach Neuladen, Hinweis bei iPhone-Safari. Gesamt: 159/159 Unit, 60/60 E2E, Lizenzen ok, 0 Schwachstellen.

## Live-Prüfung Development (17.12.2026, nach Deployment mit Zustimmung)
Chromium (Playwright) gegen https://vcngwdnmhh-droid.github.io/performance-x/dev/: Version 0.5.1; Alter „17“ bleibt „17“; nach Neuladen erscheint „Einrichtung fortsetzen (2/5)“ und Eingaben sind erhalten; mit iPhone-Kennung erscheint der Speicher-Hinweis, mit Android-Kennung nicht.

## Nicht geprüft
Auf einem echten iPhone (Safari/Home-Bildschirm) noch nicht getestet.

---

# Release Report – V5 RPG-System

| | |
|---|---|
| Version | 0.5.0 (V5 – RPG-System) |
| Datum | 17.12.2026 |
| Kanal | Development – veröffentlicht unter https://vcngwdnmhh-droid.github.io/performance-x/dev/ (nach Zustimmung) |
| Status | **Automatisierte Tests bestanden. iPhone-Praxistests nicht durchgeführt (V1–V5 offen). Wartet auf Abnahme.** |

## Implementierte Funktionen
- **XP-Ledger** (ADR-024): jede Buchung hat einen eindeutigen Quellschlüssel; ein Abgleich legt fehlende an, korrigiert geänderte und storniert gelöschte (sichtbar mit Vermerk). Level, Ränge Rookie…Ascendant, Level-Historie, Level-up-Feier genau einmal.
- **Jugend-Regeln** (ADR-025): Grund + Sätze + Minuten mit Deckeln; max. 2 Einheiten/Tag und 6 in 7 Tagen bringen XP; mit gemeldeten Schmerzen nur Grund-XP; keine Rekord-XP aus Schmerz-Einheiten; Pausen/Krankheit kosten nie etwas.
- **Missionen:** Wochenroutine (genau nach Plan bzw. Profil) plus zwei wechselnde, Monats-Missionen, Saison-Event; „pausiert“ bei Pausen, „abgelaufen – kein Problem“ statt Strafe. Keine Missionen für tägliches Training oder Maximaltests.
- **19 Erfolge** mit Freischaltdatum aus den Daten, 9 Titel aus Erfolgen plus die Rangnamen.
- **Skill Tree** (ADR-026): 86 Knoten in Drücken, Ziehen, Rumpf, Balance, Mobilität, Ausdauer; Zielwert in zwei Einheiten oder Selbstbestätigung (gekennzeichnet, weniger XP); leichtere Stufen unter einem erreichten Knoten gelten als „abgedeckt“ (ohne XP); Sicherheitshinweise je Knoten.
- **Spielwerte** (ADR-028) Kraft/Ausdauer/Balance/Mobilität/Technik als Stufen 1–10 mit Berechnungserklärung, „–“ ohne Daten.
- **3D-Charakter** (ADR-027): prozedural aus Grundformen, Drehen per Finger/Knöpfen, Idle-, Level-up- und Siegesanimation, respektiert „Animationen aus“/Reduced Motion, 2D-Fallback bei Grafikstufe „Performance“ oder ohne WebGL.
- **Inventar** (ADR-029): 22 kosmetische Teile mit festen Bedingungen (Level/Erfolg); gesperrte Teile sind nicht wählbar und werden nach XP-Korrekturen automatisch ersetzt.

## Neue Abhängigkeit
- **three 0.187.0** (MIT, aktiv gepflegt, keine Abhängigkeiten): 133 KB gzip, nur auf Charakterseiten geladen. In THIRD_PARTY_NOTICES eingetragen.

## Testergebnisse (17.12.2026, Windows 11)
| Prüfung | Ergebnis |
|---|---|
| TypeScript strict | ✅ 0 Fehler |
| ESLint | ✅ 0 Fehler |
| Unit-/Integrationstests | ✅ 152/152 (davon V5: 15 Regeln/Daten, 1 Migration) |
| E2E (Desktop + Mobil) | ✅ 54/54 |
| Lizenzen | ✅ 13 Produktionsabhängigkeiten |
| npm audit (Produktion) | ✅ 0 Schwachstellen |
| npm audit (inkl. Build-Werkzeuge) | ⚠️ 4 „moderate“ in vite-plugin-pwa → workbox-build → minimatch (nur Build-Zeit, nicht in der App; Fix wäre ein Downgrade) – beobachten |
| Build | ✅ |

### Während der Entwicklung gefundene und behobene Fehler
- „Wochenroutine erreicht“ hätte doppelt XP gebracht (direkt und über die Mission) → nur noch über die Mission.
- Skill Tree zeigte „Wand-Liegestütz“ als offen, obwohl „10 Liegestütze“ erreicht war → leichtere Stufen gelten als abgedeckt (ohne XP).
- Missionskarten: Titel wurden auf dem Handy von Abzeichen überdeckt → eigene Zeile.

## Performance
Start-Bundle 163 KB gzip (unverändert gegenüber V4 bis auf ~1 KB). Der XP-Abgleich läuft nach dem ersten Anzeigen im Hintergrund (eigener Chunk). 3D nur auf Charakterseiten; Bildrate/Wärme auf dem iPhone **nicht gemessen**.

## Live-Prüfung Development (17.12.2026, nach Deployment)
Chromium (Playwright, Software-WebGL) gegen die Dev-Seite: Version 0.5.0, Service Worker aktiv, 62 Dateien vorab gespeichert (inkl. 3D-Modul). **Offline:** Einheit nachtragen, XP-Buchung („Erster Schritt“) und 3D-Charakter funktionieren ohne Netz. Keine Konsolenfehler. Safari/iPhone damit **nicht** geprüft.

## Praxistests iPhone – **nicht durchgeführt**
Offen: R1–R10 (docs/TESTANLEITUNG-V5.md), insbesondere 3D-Flüssigkeit und Wärme (P11), sowie alle Praxistests aus V1–V4.

## Bekannte Grenzen
- Der Charakter ist bewusst einfach (Grundformen); Abzeichen erscheinen als Emblem, nicht als Aufnäher.
- Rangaufstieg nutzt dieselbe Feier wie ein Level-up (mit Hinweis „Neuer Rang“).
- XP werden nach Datenänderungen im Hintergrund neu abgeglichen; direkt nach dem Löschen einer Einheit kann der Verlauf für einen Moment noch den alten Stand zeigen.

---

# Release Report – V4 Performance Center

| | |
|---|---|
| Version | 0.4.0 (V4 – Performance Center) |
| Datum | 17.12.2026 |
| Kanal | Development – veröffentlicht unter https://vcngwdnmhh-droid.github.io/performance-x/dev/ (nach Zustimmung) |
| Status | **Automatisierte Tests bestanden. iPhone-Praxistests nicht durchgeführt (auch V1–V3 noch offen). Wartet auf Abnahme.** |

## Implementierte Funktionen
- **Analyse** mit Zeiträumen (7/30/90/365 Tage, Gesamt, frei), Karten für Übersicht, Verlauf, Muskelgruppen, Skills, Outdoor & Ausdauer, Belastung (Session-RPE), Trainingstage-Heatmap (12 Monate), neueste Rekorde, Ziele; Karten ein-/ausblend- und sortierbar.
- **Rekordarchiv**: automatisch aus den besten Sätzen (Wiederholungen ohne Zusatzgewicht, Haltezeit, Zusatzgewicht × Wdh.), Verlauf je Übung, manuelle Rekorde; Korrektur eines Satzes → sofortige Neuberechnung.
- **Satzkorrektur nach Abschluss** einer Einheit (offen seit V2).
- **Goal Manager**: Übungs-, Häufigkeits-, Test- und eigene Ziele, Zwischenziele, optionaler Zeitrahmen ohne „verfehlt“, Verlauf, Archiv. Keine Gewichts- oder Körperziele.
- **Rückblick** (Performance Wrapped) für Woche/Monat/Jahr, animiert, nur echte Daten; Vergleich nur, wenn der Vorzeitraum Training enthielt.
- **Strecken & GPS**: Aufzeichnung im Vordergrund (läuft über Seitenwechsel weiter, Hinweis in der Kopfzeile, Fortsetzen nach Neuladen), GPX-Import, Streckenbild ohne Online-Karte, GPS-Lücken markiert und nicht gezählt, Höhenprofil, Anstieg/Abstieg, Tempo.
- **Export**: CSV (Sätze, Einheiten; Excel-tauglich, Formel-Injection entschärft), JSON (Leistungsdaten), PDF-Bericht über die Druckansicht.

## Abweichungen von der Roadmap (begründet)
- **ADR-019:** eigene SVG-Diagramme statt ECharts (keine neue Abhängigkeit, ~150 KB gzip gespart).
- **ADR-020:** PDF über „Drucken → Als PDF sichern“ statt PDF-Bibliothek.
- **ADR-021:** Strecken **ohne Kartenhintergrund** – eine Online-Karte würde deinen Standort an einen Kachel-Server senden. Wartet auf deine Entscheidung.
- Die Heatmap liegt in der Analyse, nicht im Trainingskalender; die Kalenderzustände (geplant/erledigt/Pause) gibt es seit V2.

## Testergebnisse (17.12.2026, Windows 11)
| Prüfung | Ergebnis |
|---|---|
| TypeScript strict | ✅ 0 Fehler |
| ESLint | ✅ 0 Fehler |
| Unit-/Integrationstests | ✅ 136/136 (davon V4: 27 Logik, 7 Datenbank, 1 Migration) |
| E2E (Desktop + Mobil 390×844) | ✅ 44/44 |
| Lizenzen | ✅ 12 Produktionsabhängigkeiten, keine neue |
| npm audit (Produktion) | ✅ 0 Schwachstellen |
| Build | ✅ |

### Während der Tests gefundene und behobene Fehler
- **GPX-Import:** Dateien mit „Smart Recording“ (ein Punkt alle 30–60 s) wurden komplett als GPS-Lücke gewertet → Strecke 0 km. Jetzt gilt für GPX 5 min als Lücke, für eigene Aufzeichnungen 30 s. Unit-Test ergänzt.
- **Lange Strecken:** beim Ausdünnen fürs Zeichnen wären echte Lücken verschwunden → erst an Lücken teilen, dann ausdünnen. Unit-Test ergänzt.
- **Nachtragen:** bei schnellem erneutem Aufruf blieb der alte Formularinhalt stehen (Gefahr doppelter Einträge) → Formular wird nach dem Speichern geleert.
- Auswahl mit vielen Optionen (Zeitraum) war auf dem Handy gequetscht → umbrechend.
- Heatmap begann auf dem Handy beim ältesten Monat → startet jetzt bei „heute“.
- Ein Unit-Test war unter Last zeitkritisch (1 s Wartezeit) → Testumgebung auf 3 s, Verhalten unverändert.
- **Onboarding (gefunden durch die CI auf GitHub):** Beim Schrittwechsel wurde der Fokus erst ein Bild später auf die Überschrift gesetzt; wer in diesem Moment schon ein Feld angetippt hatte, verlor die Eingabe. Fokus wird jetzt direkt beim Anzeigen des Schritts gesetzt.

## Performance
Start-Bundle 163 KB gzip (V3: 161 KB; +GPS-Hinweis). Jede Analyse-Seite wird erst beim Öffnen geladen (4–5 KB gzip). Statistiken werden bei jeder Anzeige aus den Einheiten berechnet; mit großen Historien (tausende Einheiten) auf dem iPhone **nicht** gemessen.

## Live-Prüfung Development (17.12.2026, nach Deployment)
Chromium (Playwright) gegen die Dev-Seite: Version 0.4.0 ausgeliefert, Service Worker aktiv, keine Konsolenfehler. **Offline:** Einrichtung, GPX-Import mit Streckenbild und Analyse funktionieren ohne Netz. Safari/iPhone damit **nicht** geprüft.

## Praxistests iPhone – **nicht durchgeführt**
Insbesondere offen: GPS-Genauigkeit und Verhalten bei gesperrtem Bildschirm (D1–D4), GPX aus der Dateien-App (D5), CSV in Numbers (E1), PDF über Drucken (E2). Automatisierte Tests laufen in Chromium, nicht in Safari.

## Bekannte Grenzen
- GPS nur bei geöffneter App; iOS kann die Ortung bei gesperrtem Bildschirm anhalten (wird als Lücke angezeigt).
- Höhenwerte vom Handy sind oft ungenau; Anstieg wird mit 3-m-Schwelle geglättet.
- XP erscheinen erst mit V5.

---

# Release Report – V2 Training Engine + V3 Übungsbibliothek

| | |
|---|---|
| Version | 0.3.0 (V2 + V3, gemeinsam freigegeben – ADR-011) |
| Datum | 17.12.2026 |
| Kanal | Development – https://vcngwdnmhh-droid.github.io/performance-x/dev/ |
| Status | **Automatisierte Tests bestanden. iPhone-Praxistests nicht durchgeführt. Wartet auf Abnahme.** |

## Implementierte Funktionen
- **Startplan** aus Profil (Häufigkeit, Dauer, Ausrüstung, Ausgangswerte, Belastung im Beruf) mit Vorschau, Begründungen, „Neu erstellen“ und Übernehmen; Wochenplan- und Vorlagen-Editor (Blöcke, Sätze, Wdh.-Bereiche, Sekunden, Pausen, Gruppen, Reihenfolge, Duplizieren).
- **Live-Training** für 10 Trainingsmodi: Sätze mit Wdh./Zeit/Zusatzgewicht/RPE/RIR/Tempo/Strecke, Satzpausen-, Halte- und HIIT-Intervall-Timer auf Zeitstempelbasis, Pause/Fortsetzen, Übung ersetzen (mit passenden Alternativen), überspringen, hinzufügen, verschieben, entfernen, erledigte Sätze korrigieren, Notizen, Schmerz melden, Signalton, Bildschirm anlassen, Speicherung nach jeder Eingabe, Wiederherstellung nach Neustart, Zusammenfassung (fehlende Werte „–“, nie 0).
- **Check-in** (freiwillig): Energie, Muskelkater, harter Arbeitstag, Schmerzen, Zeit, fehlende Ausrüstung → begründete Anpassungen nur für diese Einheit; bei Schmerzen Mobility-Empfehlung.
- **Fortschrittsvorschläge** nach dem Training (konservativ, ADR-014), nur per „Übernehmen“, Änderungsprotokoll mit Rückgängig.
- **Kalender** (Monat): Pausen (Krankheit/Urlaub/Pause), Verschieben, Auslassen, Zusatztraining, Start aus dem Kalender.
- **Verlauf**: Liste mit Suche, Details, Löschen, Nachtragen vergangener Einheiten.
- **Übungsbibliothek**: 311 Übungen (Ausführung, Fehler, Sicherheit, Muskeln, Ausrüstung, Schwierigkeit, Progressionsketten), Suche DE/EN, Filter, persönlicher Verlauf je Übung, eigene Übungen mit Fotos/Videos (lokal), Löschen mit Referenzschutz.
- **Programme** (8), **Workout Generator** mit Travel Mode, **Quick Training** (5–30 min), freiwillige **Leistungstests** ohne Maximalzwang.
- Dashboard: Nächstes Training, Diese Woche, Trainingsserie (Pausen neutral), Letzte Einheiten mit echten Daten.

## Nicht umgesetzt / bewusst verschoben (ehrlich)
- Rekorde aus echten Sätzen und je Übung → V4 (Performance Center).
- Favoriten; eigene Übung duplizieren/einzeln exportieren.
- Programme für Handstand, L-Sit, Muscle-up, Front Lever, Jogging, MTB-Ergänzung (die Übungen dazu existieren).
- Korrektur von Sätzen nach Abschluss einer Einheit (während des Trainings möglich).
- Vibration (wird von iOS Safari nicht unterstützt).
- Übungsinhalte sind redaktionell erstellt, **nicht** von Fachleuten geprüft (in jeder Übung als Quelle vermerkt).

## Wichtige Entscheidungen
ADR-011 bis ADR-018 in docs/DECISIONS.md: gemeinsames Release, Übungsdaten als typisierte Module, Möbel/Körpergewicht immer verfügbar, konservative Regeln mit Bestätigung, Zeitstempel-Timer, Medien nicht im JSON-Backup, Pläne nicht rückwirkend, selbstschließender Offline-Hinweis.

## Testergebnisse (17.12.2026, Windows 11)
| Prüfung | Ergebnis |
|---|---|
| TypeScript strict | ✅ 0 Fehler |
| ESLint | ✅ 0 Fehler (1 begründete Ausnahme: Objekt-URL im Effekt) |
| Unit-/Integrationstests (Vitest) | ✅ 101/101 |
| E2E (Playwright, Desktop + Mobil 390×844) | ✅ 30/30 (15 Szenarien × 2 Viewports) |
| Lizenzen | ✅ 12 Produktionsabhängigkeiten, keine neue Abhängigkeit |
| npm audit (Produktion) | ✅ 0 Schwachstellen |
| Build | ✅ |

### Während der Tests gefundene und behobene Fehler
- „Offline bereit“-Hinweis verdeckte auf dem Handy Buttons (z. B. „Speichern“) → schließt sich nach 6 s (ADR-018).
- Generator und Übungsliste waren auf dem Handy breiter als der Bildschirm (Safari zoomt dann heraus) → Rasterspalten begrenzt; neuer E2E-Test prüft alle neuen Seiten.
- Ein neuer Plan zeigte geplante Einheiten in der Vergangenheit („verpasst“) → Plan gilt ab Erstellungstag (ADR-017), Unit-Test.
- Sitzungsname und Übungsnamen wurden im Live-Modus auf dem Handy stark abgeschnitten → Umbruch statt Abschneiden.
- Dauer unter 1 Minute wurde als „0 min“ angezeigt → „< 1 min“.
- Update-Button während eines laufenden Trainings war nicht gesperrt (in ADR-007 für V2 zugesagt) → gesperrt.

## Performance
- Start-Bundle 161 KB gzip (V1: 153 KB). Die Übungsbibliothek (35 KB gzip) wird erst mit den Trainingsseiten geladen; jede Trainingsseite 3–7 KB gzip.
- Zunächst lag die Bibliothek im Start-Bundle (194 KB gzip) – durch Aufteilen der Hooks/Kalenderlogik behoben.

## Live-Prüfung Development (17.12.2026, nach Deployment)
Mit Chromium (Playwright) gegen https://vcngwdnmhh-droid.github.io/performance-x/dev/: neue Version ausgeliefert, Service Worker aktiv, 35 Dateien vorab gespeichert, keine Konsolenfehler. **Offline:** App-Start, Einrichtung und Übungsbibliothek (nachgeladener Teil) funktionieren ohne Netz. Safari/iPhone damit **nicht** geprüft.

## Praxistests iPhone – **nicht durchgeführt**
Keiner der Punkte aus docs/TESTANLEITUNG-V2-V3.md wurde auf einem echten iPhone getestet. Besonders offen: Timer nach Sperren (B3), Wiederherstellung nach App-Schließen (B4), Signalton im Hintergrund (B6), Wake Lock (B7), Foto-Upload aus der Mediathek (D3). Automatisierte Tests laufen in Chromium, nicht in Safari.
Die V1-Praxistests P1–P8 stehen ebenfalls noch aus.

## Bekannte Grenzen
- Signalton bei gesperrtem Bildschirm kann iOS unterdrücken; der Timer selbst stimmt trotzdem (Zeitstempel).
- Medien eigener Übungen sind nicht im JSON-Backup (V10).
- Pläne wirken ab dem Erstellungstag; spätere Änderungen am Wochenplan gelten auch für bereits vergangene Wochen dieses Plans in der Anzeige (abgeschlossene Einheiten bleiben unverändert).

---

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
