# Architekturentscheidungen (ADRs)

Format: Kontext → Entscheidung → Konsequenzen. Neue Entscheidungen anhängen, alte nicht löschen (bei Änderung: „ersetzt durch ADR-x“).

## ADR-001 – Ein Paket statt Monorepo (17.12.2026)
**Kontext:** Der Master-Prompt schlägt `apps/` + `packages/` vor. Es gibt genau eine App und keinen zweiten Konsumenten der Pakete.
**Entscheidung:** Ein npm-Paket mit strikten Ordnergrenzen (`core`, `db`, `validation`, `ui`, `modules/*`), Pfad-Alias `@/`.
**Konsequenzen:** Einfacher Build/CI, schnellere Tests. Grenzen werden per Konvention (CLAUDE.md) gehalten; Auslagerung in Workspaces ist später ohne Codeänderung an den Modulen möglich. `ai-server/` wird in V8 ein eigenes Paket.

## ADR-002 – HashRouter (17.12.2026)
**Kontext:** GitHub Pages unterstützt keine SPA-Rewrites; Deep Links auf `/profil` würden 404 liefern. Der Service Worker muss Navigationen offline beantworten.
**Entscheidung:** `HashRouter` aus React Router 8 (Declarative Mode).
**Konsequenzen:** Deep Links (`…/#/profil`) funktionieren überall, auch offline; URLs etwas weniger schön. Keine personenbezogenen Daten in Hash/Query.

## ADR-003 – Abhängigkeiten erst mit ihrer Funktion (17.12.2026)
**Kontext:** Three.js, MediaPipe, ECharts, Leaflet, Tesseract sind groß.
**Entscheidung:** Installation erst in der Version, die sie nutzt, und dann per Code-Splitting (lazy).
**Konsequenzen:** V1-Bundle ~153 KB gzip; keine ungenutzte Angriffsfläche. Jede spätere Aufnahme wird in THIRD_PARTY_NOTICES.md und ARCHITECTURE.md dokumentiert.

## ADR-004 – TypeScript 6.0 statt 7.0 (17.12.2026)
**Kontext:** TypeScript 7 (nativer Compiler) ist aktuell, typescript-eslint unterstützt jedoch nur `<6.1`.
**Entscheidung:** TypeScript `~6.0.3`, strict + `noUncheckedIndexedAccess`.
**Konsequenzen:** Upgrade auf 7, sobald typescript-eslint es unterstützt (TASKS.md → Wartung).

## ADR-005 – Dexie + Zod, tolerant lesen, strikt schreiben (17.12.2026)
**Entscheidung:** Alle Schreibzugriffe validieren vollständig (ungültig → nicht gespeichert). Lesen von Einstellungen fällt feldweise auf Standardwerte zurück; ein ungültiges Profil wird nicht überschrieben, sondern gemeldet.
**Konsequenzen:** Beschädigte/alte Datensätze bringen die App nicht zum Absturz und werden nie stillschweigend gelöscht.

## ADR-006 – Release-Kanäle über Pfad, DB-Name und Cache-Präfix (17.12.2026)
**Kontext:** Development/Testing/Stable sollen getrennte Daten, Caches und Service-Worker-Scopes haben, kostenlos auf *einer* GitHub-Pages-Site.
**Entscheidung:** Stable unter `/<repo>/`, Testing unter `/<repo>/testing/`, Development unter `/<repo>/dev/`; IndexedDB `performance-x-<kanal>`; Workbox `cacheId` je Kanal; der Stable-SW schließt die Unterpfade per `navigateFallbackDenylist` aus; Builds über Vite-Modes `pages-*`. Deployment nur manuell; Stable wird nur aus dem Branch `stable` gebaut, den ausschließlich der Nutzer aktualisiert.
**Konsequenzen:** Testversionen können keine Stable-Daten verändern. Hinweis: Alle Kanäle teilen sich eine Origin – Speicherkontingent wird geteilt (in „Daten & Speicher“ sichtbar).

## ADR-007 – Updates nur nach Bestätigung (17.12.2026)
**Entscheidung:** `registerType: 'prompt'`; neue Versionen werden erst nach Klick auf „Jetzt aktualisieren“ aktiv.
**Konsequenzen:** Kein Update unterbricht ein laufendes Training. Ab V2 wird der Button während eines aktiven Trainings zusätzlich gesperrt.

## ADR-008 – Keine Geburtsdaten, nur Alter mit Erfassungsdatum (17.12.2026)
**Entscheidung:** Gespeichert werden `age` und `ageRecordedAt`; das aktuelle Alter wird geschätzt (±1 Jahr).
**Konsequenzen:** Datenminimierung; ausreichend für altersgerechte Empfehlungen (Jugendmodus < 18).

## ADR-009 – Eigene Schrift lokal gebündelt (17.12.2026)
**Entscheidung:** Barlow Condensed (OFL) über Fontsource lokal; Fließtext in der Systemschrift.
**Konsequenzen:** Keine Verbindung zu Google Fonts (Datenschutz, offline), eigenständiger sportlich-technischer Look, native Lesbarkeit.

## ADR-010 – Ehrliche Platzhalter statt Attrappen (17.12.2026)
**Entscheidung:** Navigationsziele noch nicht gebauter Module zeigen `PlannedPage` (Beschreibung + Version, keine Bedienelemente außer Navigation). Dashboard-Karten zeigen leere Zustände mit Versionshinweis.
**Konsequenzen:** Die vorgegebene Navigation (Home/Training/Coach/Analyse/Profil) ist ab V1 stabil; kein Bedienelement täuscht eine Funktion vor.

## ADR-011 – V2 und V3 als gemeinsames Release 0.3.0 (17.12.2026)
**Kontext:** Der Nutzer hat V2 (Training Engine) und V3 (Übungsbibliothek) gemeinsam freigegeben („V2 und V3 … in einem … gleiche Qualität“).
**Entscheidung:** Beide Versionen werden zusammen umgesetzt, getestet und als 0.3.0 dokumentiert; 0.2.0 entfällt.
**Konsequenzen:** Ein Release Report und eine Testanleitung für beide Versionen.

## ADR-012 – Übungsdaten als typisierte Module statt JSON (17.12.2026)
**Entscheidung:** Die 311 eingebauten Übungen liegen als TypeScript-Familien (`src/modules/exercises/data/*`) mit einem Builder vor, der leichter/schwerer aus der Reihenfolge ableitet. Ein Schema-Test prüft jeden Datensatz (Zod), eindeutige IDs/Namen und alle Referenzen.
**Konsequenzen:** Tippfehler in IDs/Muskeln fallen beim Typecheck auf; Versionierung über Git und `schemaVersion` der eigenen Übungen. Inhalte sind redaktionell erstellt und **nicht** fachlich extern geprüft – das steht in jeder Übung als Quelle.

## ADR-013 – Möbel und Körpergewicht gelten immer als verfügbar (17.12.2026)
**Entscheidung:** `none` (Körpergewicht) und `furniture` (Stuhl, Tisch, Tür, Wand) werden der Ausrüstung immer hinzugefügt, außer der Nutzer markiert sie im Check-in als heute nicht verfügbar.
**Konsequenzen:** Generator und Pläne finden auch ohne Geräte sinnvolle Übungen (z. B. Rudern mit Handtuch an der Tür).

## ADR-014 – Regeln konservativ, Vorschläge nur mit Bestätigung (17.12.2026)
**Entscheidung:** Steigerung nur nach **zwei** aufeinanderfolgenden Einheiten mit allen Sätzen am oberen Ende des Bereichs; blockiert bei gemeldeten Schmerzen oder RPE ≥ 9 / RIR ≤ 1. Reduktion bei Müdigkeit, Muskelkater, hartem Arbeitstag: ein Satz weniger, nie unter 2, Pausen werden nie gekürzt. Schmerzen → Empfehlung Mobility statt Training plus Hinweis zur ärztlichen Abklärung. Alle Vorlagen-Änderungen nur per „Übernehmen“, mit Begründung im Änderungsprotokoll und Undo. Check-in-Anpassungen gelten nur für die eine Einheit.
**Konsequenzen:** Passt zu den Jugend-Regeln (keine aggressive Progression, keine Maximaltests).

## ADR-015 – Timer auf Zeitstempelbasis, aktive Einheit sofort gespeichert (17.12.2026)
**Entscheidung:** Timer speichern absolute Startzeitpunkte (`startedAt`, Pause über `pausedAt`/`pausedMs`). Jede Eingabe im Live-Modus schreibt die ganze Einheit (Zod-validiert) in IndexedDB. Es gibt höchstens eine aktive Einheit.
**Konsequenzen:** Nach Sperren, App-Wechsel oder Neustart zeigt der Timer die richtige Zeit und das Training läuft weiter. Ein Signalton kann bei gesperrtem iPhone technisch **nicht** garantiert werden (Browser-Beschränkung) – Praxistest P9.

## ADR-016 – Medien eigener Übungen lokal, nicht im JSON-Backup (17.12.2026)
**Entscheidung:** Fotos/Videos eigener Übungen werden als Blob in IndexedDB gespeichert (nur Bild/Video, max. 50 MB je Datei). Das JSON-Backup enthält nur ihre Metadaten.
**Konsequenzen:** Backups bleiben klein und lesbar; ein vollständiger Export inkl. Medien folgt mit V10. In „Daten & Speicher“ wird darauf hingewiesen.

## ADR-017 – Pläne wirken nicht rückwirkend; Serie straft keine Pausen (17.12.2026)
**Entscheidung:** Ein Plan gilt erst ab seinem Erstellungstag. Die Wochenserie zählt Wochen mit erreichter Routine; Wochen ohne Plan-Soll oder mit überwiegender Pause sind neutral. Die laufende Woche unterbricht nie.
**Konsequenzen:** Keine „verpassten“ Einheiten vor dem Planstart, Krankheit und Urlaub kosten keine Serie.

## ADR-018 – Hinweis „Offline bereit“ schließt sich selbst (17.12.2026)
**Kontext:** Der Hinweis lag auf kleinen Bildschirmen über Bedienelementen (z. B. „Speichern“), gefunden durch E2E-Tests.
**Entscheidung:** Der reine Info-Hinweis verschwindet nach 6 s; der Update-Hinweis bleibt bis zur Entscheidung und ist während eines laufenden Trainings gesperrt (ADR-007).

## ADR-019 – Eigene SVG-Diagramme statt ECharts (17.12.2026)
**Kontext:** Die Roadmap nennt ECharts für V4. ECharts kostet selbst mit Tree-Shaking ca. 150 KB gzip, die meisten Funktionen würden nicht genutzt.
**Entscheidung:** Balken-, Linien-, Verteilungs- und Heatmap-Diagramme als kleine eigene React-SVG-Komponenten (`src/ui/charts.tsx`). Jedes Diagramm hat eine Textalternative (Tabelle für Screenreader).
**Konsequenzen:** Keine neue Abhängigkeit, offline, Designsystem-Farben, barrierefrei. Komplexe Interaktionen (Zoom, Brushing) gibt es nicht; bei Bedarf später neu bewerten.

## ADR-020 – PDF über die Druckansicht (17.12.2026)
**Entscheidung:** Der PDF-Export ist eine druckoptimierte Berichtsseite; gespeichert wird über „Drucken → Als PDF sichern“ (iPhone: Teilen/Drucken, PC: Drucken → PDF). CSV und JSON werden direkt als Datei erzeugt.
**Konsequenzen:** Keine PDF-Bibliothek (~300 KB), Text im PDF bleibt durchsuchbar. Der Nutzer löst das Speichern selbst aus.

## ADR-021 – GPS nur im Vordergrund, Strecken ohne Kartenkacheln (17.12.2026)
**Entscheidung:** Aufzeichnung über die Geolocation API nur, solange die App sichtbar ist (Web-Apps können im Hintergrund nicht zuverlässig orten). Pausen > 30 s ohne Messpunkt werden als GPS-Lücke markiert und nicht als Strecke gezählt. Strecken werden als SVG ohne Kartenhintergrund gezeichnet – keine Verbindung zu Kachel-Servern, der Standort verlässt das Gerät nie. Eine optionale Karte (z. B. OpenStreetMap) wäre eine neue externe Verbindung und wird nur nach Zustimmung des Nutzers ergänzt (SECURITY.md, CSP, Kennzeichnung).
**Konsequenzen:** Datenschutz maximal; ohne Kacheln fehlen Straßen/Orientierung.

## ADR-022 – Rekorde werden berechnet, nicht gespeichert (17.12.2026)
**Entscheidung:** Automatische Rekorde entstehen bei jeder Anzeige aus den abgeschlossenen Einheiten (bester Satz je Übung: Wiederholungen, Haltezeit, Zusatzgewicht). Korrigierte Sätze ändern die Rekorde dadurch sofort. Manuelle Rekorde (z. B. vor der App) werden separat gespeichert und gekennzeichnet. Nachgetragene Einheiten zählen, sind aber markiert.
**Konsequenzen:** Keine veralteten Rekordtabellen; Kosten sind bei realistischen Datenmengen gering (getestet).

## ADR-023 – Ziele ohne Körpergewicht, Fortschritt nur aus echten Daten (17.12.2026)
**Entscheidung:** Zielarten: Übung (Wiederholungen/Haltezeit), Trainingshäufigkeit, Leistungstest, eigenes Ziel (manuell abhaken). Keine Gewichts-, Körperfett- oder Körperziele. Fortschritt wird nur aus vorhandenen Daten berechnet; fehlt er, steht „noch keine Daten“. Zeitrahmen sind optional und erzeugen keinen Druck (kein „verfehlt“).

## ADR-024 – XP-Ledger mit Abgleich statt Ereignis-Buchung (17.12.2026)
**Kontext:** XP sollen nie doppelt gebucht werden, Korrekturen und gelöschte Einheiten müssen sich ehrlich auswirken.
**Entscheidung:** Eine reine Funktion berechnet aus den Daten die erwarteten Buchungen (je Quelle ein eindeutiger Schlüssel, z. B. `workout:<id>`). Der Abgleich legt fehlende Buchungen an, passt geänderte an (mit Vermerk „korrigiert“) und setzt Buchungen gelöschter Quellen auf 0 (Vermerk bleibt sichtbar). Level, Rang und Level-Historie werden aus dem Ledger berechnet.
**Konsequenzen:** Idempotent (beliebig oft ausführbar), nachvollziehbar, keine erfundenen Punkte.

## ADR-025 – XP-Regeln für Jugendliche (17.12.2026)
**Entscheidung:** XP gibt es für abgeschlossene Einheiten (Grundwert + Sätze + Minuten, gedeckelt), verbesserte Rekorde, erreichte Wochenroutine, Missionen, Erfolge, Skill-Knoten, erledigte Ziele und freiwillige Tests. **Keine XP:** für mehr als 2 Einheiten pro Tag, für Einheiten über 6 in 7 Tagen („Erholung zählt mehr“), für Leistung in Einheiten mit gemeldeten Schmerzen (nur der Grundwert fürs Dokumentieren). Ruhe, Krankheit und Pausen kosten nie XP, Serien oder Missionen.
**Konsequenzen:** Mehr trainieren lohnt sich ab einem Punkt nicht mehr – gewollt.

## ADR-026 – Skill Tree mit Daten- oder Selbstbestätigung (17.12.2026)
**Entscheidung:** Knoten beruhen auf Übungen der Bibliothek. Erreicht ist ein Knoten, wenn der Zielwert in **zwei verschiedenen Einheiten** geschafft wurde, oder wenn der Nutzer ihn selbst bestätigt (gekennzeichnet „selbst bestätigt“, widerrufbar). Voraussetzungen sperren nur die Empfehlung, nie das Training.
**Konsequenzen:** Ein einzelner Glückstreffer reicht nicht; Können außerhalb der App lässt sich ehrlich nachtragen.

## ADR-027 – 3D-Charakter mit Three.js, prozedural, Fallback 2D (17.12.2026)
**Entscheidung:** Three.js (MIT) ohne React-Wrapper, nur auf der Charakterseite nachgeladen. Der Charakter wird aus Grundformen erzeugt (keine fremden Modelle/Texturen → keine Lizenzfragen), stilisiert und ohne Bezug zu Körpermerkmalen des Nutzers. Animationen (Idle, Level-up, Sieg) prozedural; aus bei „Animationen aus“/Reduced Motion. Grafikstufe „Performance“, fehlendes WebGL oder Fehler → 2D-SVG-Charakter.
**Konsequenzen:** Eine neue Abhängigkeit (~130 KB gzip, lazy), die in V9 (Body Lab) wiederverwendet wird.

## ADR-028 – Spielwerte nur aus Trainingsdaten, grob statt scheinpräzise (17.12.2026)
**Entscheidung:** Kraft, Ausdauer, Balance, Mobilität, Technik als Stufen 1–10 aus Trainingsdaten der letzten 90 Tage und erreichten Skill-Knoten, jeweils mit Erklärung der Berechnung. Kein Bezug zu Gewicht, Größe oder Aussehen.

## ADR-029 – Belohnungen nur kosmetisch, keine Zufallsmechanik (17.12.2026)
**Entscheidung:** Inventar (Farben, Kopfbedeckung, Aura, Titel) wird ausschließlich durch Level, Erfolge und Skills freigeschaltet – feste, sichtbare Bedingungen. Keine Lootboxen, keine Zufallsbelohnungen, keine Käufe.

## ADR-030 – Zahlenfelder ohne Sofort-Begrenzung (17.12.2026)
**Kontext:** Nutzer-Rückmeldung: Beim Alter ließ sich auf dem Handy nur 10 oder 99 eingeben – jedes Zeichen wurde sofort auf Minimum/Maximum begrenzt („1“ → 10, „17“ → 107 → 99).
**Entscheidung:** Zahlenfelder halten den getippten Text, prüfen ihn ohne zu verändern und zeigen eine Meldung erst beim Verlassen des Felds. Ungültiges zählt als „nicht angegeben“. Komma und Punkt sind erlaubt, wo Nachkommastellen sinnvoll sind (kg, km, RPE, Rekordwerte). Ziffernblock über `inputmode`.

## ADR-031 – Einrichtung zwischenspeichern, iPhone-Speicher erklären (17.12.2026)
**Kontext:** Nutzer-Rückmeldung: Nach dem erneuten Öffnen musste man neu anfangen. Ursachen: (1) iOS beendet Web-Apps im Hintergrund – die unfertige Einrichtung lag nur im Arbeitsspeicher; (2) auf dem iPhone haben Safari und die App vom Home-Bildschirm getrennte Speicher.
**Entscheidung:** (1) Die Einrichtung wird nach jeder Änderung lokal gespeichert (Zod-geprüft, nach Abschluss gelöscht) und kann fortgesetzt werden. (2) In Safari auf iPhone/iPad erklärt ein Hinweis die Speichertrennung und empfiehlt, die App immer über das Home-Bildschirm-Symbol zu öffnen.
**Konsequenzen:** Gespeicherte Profile und Trainings waren und sind dauerhaft in IndexedDB; der Hinweis verhindert, dass Daten „verschwunden“ wirken, weil sie im anderen Speicher liegen.

## ADR-032 – Backup-Wiederherstellung vorgezogen (18.12.2026)
**Kontext:** Der Nutzer will die App ab jetzt mit echten Daten nutzen. Ohne Wiederherstellung wären ein Gerätewechsel, der spätere Wechsel zur Stable-Version (eigener Speicher) oder ein Datenverlust durch iOS nicht auffangbar. Laut Roadmap kam das erst mit V10.
**Entscheidung:** Wiederherstellung jetzt: Datei ist nicht vertrauenswürdig (60 MB-Limit, Format-/Versionsprüfung, jede Zeile per Zod; fehlerhafte Zeilen werden gezählt und übersprungen), Vorschau vor dem Einspielen, zwei Arten – „Ergänzen“ (fügt nur Fehlendes hinzu, überschreibt nichts, keine zweite laufende Einheit) und „Ersetzen“ (nur mit vorheriger Sicherung oder ausdrücklichem „nicht nötig“). Alles in einer Transaktion. Ein vollständiges Backup kann auch direkt auf dem Startbildschirm eingespielt werden. Fotos/Videos sind weiterhin nicht im JSON-Backup (V10).

## ADR-033 – Apple-Health-Import im Web Worker, ZIP nativ entpackt (18.12.2026)
**Kontext:** Apple-Health-Exporte sind oft mehrere hundert MB (export.xml bis > 1 GB entpackt). Sie dürfen die App nicht einfrieren und nicht komplett in den Speicher geladen werden.
**Entscheidung:** Import in einem Web Worker. Das ZIP wird über das Inhaltsverzeichnis (inkl. ZIP64) gelesen und die einzelnen Dateien werden mit der eingebauten `DecompressionStream('deflate-raw')` **streamend** entpackt; export.xml wird zeilen-/blockweise geparst (kein DOM). Auch eine entpackte export.xml wird angenommen. Abbruch jederzeit; geschrieben wird erst nach Bestätigung der Vorschau.
**Konsequenzen:** Keine neue Abhängigkeit. Voraussetzung: iOS/Safari ≥ 16.4 (DecompressionStream) – ältere Geräte erhalten eine klare Meldung.

## ADR-034 – Datensparsamkeit bei Gesundheitsdaten (18.12.2026)
**Entscheidung:** Importiert werden nur: Schlaf, Ruhepuls, HRV, Herzfrequenz (als Tageswerte), Schritte, Geh-/Laufdistanz, Workouts (+ Routen). **Nicht** importiert: Gewicht, Körperfett, BMI, Kalorien/Energie, Geburtsdatum, Größe, EKG, Zyklus, Medikamente, klinische Dokumente. Die Liste ist in der App sichtbar. Der Nutzer wählt vor dem Speichern die Kategorien.
**Konsequenzen:** Passt zu den Jugend-Regeln (keine Körper-/Kalorienbewertung) und minimiert sensible Daten.

## ADR-035 – Tageswerte statt Rohdaten, Quellenpriorität, idempotenter Import (18.12.2026)
**Entscheidung:** Rohsamples werden zu Tageswerten verdichtet (Summe, Min/Ø/Max, Anzahl). Bei Summenwerten (Schritte, Distanz) wird je Stunde nur die Quelle mit dem höchsten Wert gezählt (Watch und iPhone messen oft gleichzeitig) – eine Annäherung an Apples Logik, in der App gekennzeichnet. Datum = lokale Zeit des Eintrags (aus dem Zeitstempel mit Zeitzone). Speicherung je (Messwert, Tag) bzw. Nacht/Workout mit eindeutigem Schlüssel – erneutes Importieren ersetzt statt zu verdoppeln. Jeder Import erscheint in der Importhistorie.

## ADR-036 – Schlaf als Nächte, Phasen als Schätzung, Jugend-Empfehlung (18.12.2026)
**Entscheidung:** Schlafsamples werden zu Nächten zusammengeführt (überlappende Intervalle vereinigt, Quelle mit Schlafphasen bevorzugt). Eine Nacht gehört zum Aufwachtag. Phasen (Kern, Tief, REM) heißen „Schätzung der Uhr“. Empfehlung für 13–17-Jährige: 8–10 Stunden (AASM). Regelmäßigkeit = Streuung der Schlafenszeit, nur grob beschrieben.

## ADR-037 – Erholung grob gegen persönliche Basis (18.12.2026)
**Entscheidung:** Signale: Ruhepuls und HRV gegen den eigenen 28-Tage-Median, Schlafdauer gegen Empfehlung, Trainingsminuten der letzten 7 Tage gegen den Schnitt der 4 Wochen davor, Tagebuch (Energie, Muskelkater, Krankheit). Ergebnis nur als „gut erholt / normal / eher erschöpft / zu wenig Daten“ mit den Gründen. Keine Prozent- oder Punktzahlen, keine Diagnosen, Hinweis auf ärztliche Abklärung bei Beschwerden.

## ADR-038 – Kurzbefehle-Austauschformat (18.12.2026)
**Entscheidung:** Ein dokumentiertes JSON-Format (`performance-x-health`, Version 1) für eigene iOS-Kurzbefehle; Import per Datei oder Einfügen. Gleiche Validierung und Verdichtung wie beim Apple-Export. Eine fertige .shortcut-Datei wird nicht ausgeliefert (signiertes Binärformat) – stattdessen eine Schritt-für-Schritt-Anleitung.

## ADR-039 – Analyselabor ohne Kausalaussagen (18.12.2026)
**Entscheidung:** Bis zu zwei Messwerte über die Zeit in **getrennten** Diagrammen mit eigener Skala und gemeinsamer Zeitachse; Hinweis „Gemeinsamer Verlauf ist kein Beweis für Ursache und Wirkung“. Keine automatischen Korrelationsbehauptungen.

## ADR-040 – Ernährung ohne Tagebuch, Zählen und Bewertung (18.12.2026)
**Kontext:** Der Nutzer ist im Jugendalter. Kalorienzählen, Diäten und Lebensmittel-Bewertungen sind ausgeschlossen, ebenso Ernährungstagebuch und Vorratsverwaltung.
**Entscheidung:** Der Plan speichert nur, was geplant ist – kein „gegessen“, keine Serien, keine XP fürs Essen. Rezepte zeigen keine Kalorien oder Nährwerte und werden nicht summiert. Nährwerte erscheinen nur beim einzelnen Produkt, so wie sie auf dem Etikett stehen. Nutri-Score, NOVA und ähnliche Bewertungen werden nicht abgerufen. Texte ermutigen zum Sattessen.

## ADR-041 – Barcode: ZXing-C++ (WASM) im Web Worker (18.12.2026)
**Kontext:** iOS Safari hat keinen `BarcodeDetector`. Geplant war ZXing im Browser.
**Entscheidung:** `zxing-wasm` (MIT, ZXing-C++ Apache-2.0) statt `@zxing/browser`: aktiv gepflegt und schneller. Die WASM-Datei kommt aus dem eigenen Bundle (Voreinstellung der Bibliothek wäre ein CDN) und läuft im Worker, daher braucht die Seite kein `wasm-unsafe-eval` in der CSP. Wege: Kamera, Foto, Ziffern eintippen. Jede Nummer wird über ihre Prüfziffer geprüft. Kamerabilder werden nicht gespeichert; die Kamera stoppt beim Verlassen.

## ADR-042 – OCR: Tesseract.js, selbst ausgeliefert (18.12.2026)
**Entscheidung:** `tesseract.js` 7 mit deutschem Sprachmodell (`4.0.0_best_int`, 1,3 MB) unter `/ocr/<version>/` aus dem eigenen Build, kein CDN, kein Blob-Worker. Geladen wird erst bei der ersten Nutzung (etwa 5 MB), danach liefert der Service Worker die Dateien offline. Vorher wird das Foto in Graustufen mit mehr Kontrast umgewandelt. Der erkannte Text ist immer bearbeitbar; übernommen und gespeichert wird nur auf Knopfdruck. Nicht erkannte Werte bleiben leer.

## ADR-043 – Open Food Facts nur auf Aktion (18.12.2026)
**Entscheidung:** Produktabfrage über API v2 mit Feldauswahl, Textsuche über `search.openfoodfacts.org` (die alte Suche antwortete beim Test mit 503). Gesendet werden nur Barcode oder Suchbegriff, ohne Cookies und Referrer. Eigene Begrenzung auf 12 Abfragen und 8 Suchen pro Minute (Dienst: 15 bzw. 10), keine Suche beim Tippen. Antworten werden per Zod geprüft, HTML entfernt, unplausible Werte verworfen. Eine leere Allergenliste bedeutet „keine Angabe“, nicht „frei von“. Treffer liegen lokal (offline nutzbar), eigene Einträge haben Vorrang. Attribution und ODbL-Hinweis stehen in der App. Produktbilder werden nicht geladen.

## ADR-044 – Allergen-Hinweise aus Zutatennamen (18.12.2026)
**Entscheidung:** Für Rezepte und Zutatentexte werden die 14 EU-Allergene über Stichwörter erkannt (mit Ausnahmen wie Kokosmilch oder Reisnudeln). Das ist ein Hinweis, keine Garantie – die App sagt überall, dass das Etikett zählt. Unverträglichkeiten und Vorlieben sind freiwillig und bleiben auf dem Gerät.

## ADR-045 – Rezeptgenerator mit Regeln, KI-Essensscanner als Schnittstelle (18.12.2026)
**Entscheidung:** Der Generator kombiniert Beilage, Eiweißquelle, Gemüse und Würzung nach festen Regeln (Zeit, Vorlieben, Allergene; ohne Herd nie rohes Fleisch, Fisch oder Ei). Er ist als regelbasiert und „nicht probegekocht“ gekennzeichnet. Für V8 gibt es nur die typisierte Schnittstelle `MealAnalyzer`; ihr Ergebnis enthält absichtlich keine Mengen, Nährwerte oder Allergene. Bis dahin bietet die App die Suche nach Zutaten von Hand.

## ADR-046 – V8 (KI) übersprungen, V9 vorgezogen (21.12.2026)
**Entscheidung des Nutzers:** Die KI wird vorerst nicht gebaut. Der Coach-Bereich zeigt weiter „geplant für V8“. V9 hängt nicht von V8 ab. Die Pose-Erkennung im Techniklabor ist ein kleines lokales Erkennungsmodell, kein Sprachmodell.

## ADR-047 – Anatomiemodell aus BodyParts3D (21.12.2026)
**Kontext:** Vorgesehen war Z-Anatomy (CC BY-SA 4.0, Blender-Datei). Die Grundlage BodyParts3D steht laut Anbieter seit 27.02.2025 unter **CC BY 4.0**.
**Entscheidung:** 237 Teile direkt aus BodyParts3D (STL-Spiegel, Commit `2c83c69`), mit Zustimmung des Nutzers geladen. `scripts/build-anatomy.mjs` verkleinert sie wiederholbar: Auswahl, 75 Strukturteile, rechte Hälfte (die App spiegelt), Vereinfachung mit meshoptimizer, Quantisierung, gzip. 343 MB werden zu 137, 329 und 681 KB für die Grafikstufen. Eigener JavaScript-Leser statt Draco oder Meshopt, daher kein weiterer WASM-Decoder.
**Grenzen:** Von den Sehnen und Bändern gibt es nur die im Datensatz vorhandenen (fünf). Schulter, Ellenbogen, Handgelenk, Hüfte, Knie und Sprunggelenk sind Markierungen, berechnet aus der Stelle, an der die Knochen am nächsten liegen. Keine Texturen, daher keine Texturkompression nötig.

## ADR-048 – Muskelkarte nur aus dokumentierten Sätzen (21.12.2026)
**Entscheidung:** Gezählt werden erledigte Sätze abgeschlossener Einheiten je Hauptmuskel der Übung. Farben sind relativ zur meisttrainierten Gruppe im Zeitraum. Unterstützende Muskeln stehen getrennt. Muskeln ohne eigene Gruppe in der Bibliothek (z. B. Rotatorenmanschette) bleiben neutral. Der Text schließt Aussagen über Aktivierung, Muskelmasse und Erholung aus.

## ADR-049 – Ein Rig, eigene Keyframes, geprüfte Geometrie (21.12.2026)
**Entscheidung:** Alle Animationen nutzen ein gemeinsames Skelett mit fester Knochenlänge. Beschrieben werden nur Becken, Hände und Füße, Ellenbogen und Knie folgen per inverser Kinematik. Tests prüfen jede Bewegung in 40 Bildern: Ziele erreichbar, nichts im Boden, keine überbeugten Gelenke, Kontaktpunkte rutschen nicht. Fachlich sind die Bewegungen eigene Beschreibungen, **nicht** extern geprüft und keine Bewegungsmessung. Übungen ohne Animation behalten die Textanleitung und sagen das.

## ADR-050 – MediaPipe Pose 0.10.21, fest angeheftet (21.12.2026)
**Kontext:** Die aktuelle Version 1.5.0 sendet jede Minute Nutzungsdaten an `odml.pa.googleapis.com`. Das verstößt gegen „keine Tracker“.
**Entscheidung:** Version **0.10.21** exakt angeheftet; sie enthält keine Protokolladresse. Ein Test bricht ab, sobald eine Google-Adresse in der Bibliothek auftaucht. Zusätzlich blockiert die CSP fremde Ziele. Laufzeit und Modell („lite“, 5,8 MB) kommen von der eigenen Adresse und werden erst bei Bedarf geladen. Die CSP erlaubt dafür `'wasm-unsafe-eval'` (nur WebAssembly, kein JavaScript-`eval`).
**Geschwindigkeit:** Beim Start misst die App den Grafik- und bei Bedarf den Prozessor-Weg und nimmt den schnelleren (ohne echte Grafikkarte 20 statt 160 ms je Bild gemessen).
**Auswertung:** eigene, reine Logik (`analyzer.ts`) mit Sichtbarkeitsschwelle: unter 0,5 wird nichts gezählt, unter 0,65 keine Technikhinweise.

## ADR-051 – Keine Aufnahmen speichern (21.12.2026)
**Entscheidung:** Das Techniklabor nimmt nichts auf. Importierte Videos bleiben eine Datei des Nutzers und werden nur im Speicher abgespielt. Gespeichert werden auf Knopfdruck ausschließlich Zahlen (Wiederholungen, Zeiten, geschätzte Winkel, Korrektur). Analysen geben keine XP und zählen nicht als Training.
