# Apple Health → PERFORMANCE X (V6)

**Status:** in der App umgesetzt und automatisiert getestet (Chromium). Auf einem echten iPhone **noch nicht** geprüft.

## Export erstellen (iPhone)
1. Health-App öffnen → oben rechts auf dein Profilbild.
2. Ganz unten **„Alle Gesundheitsdaten exportieren“** → „Exportieren“. Das kann einige Minuten dauern.
3. **„In Dateien sichern“** wählen (z. B. „Auf meinem iPhone“).

## In PERFORMANCE X importieren
Gesundheit → Apple Health → **Export auswählen** → `Export.zip`. Der Import läuft im Hintergrund (Web Worker); danach siehst du eine Vorschau und wählst die Bereiche.

- Übernommen werden nur: Schlaf, Ruhepuls, HRV, Herzfrequenz (Tageswerte), Schritte, Geh-/Laufdistanz, Workouts mit Routen.
- **Nicht** übernommen: Gewicht, Körperfett, BMI, Größe, Kalorien, Geburtsdatum, Geschlecht, EKG, Blutdruck, Blutzucker, Zyklus, Medikamente, klinische Dokumente.
- Erneutes Importieren ersetzt dieselben Tage (keine Duplikate). Manuelle Einträge bleiben.
- Voraussetzung für ZIP: iOS/Safari 16.4 oder neuer. Alternativ die ZIP am PC entpacken und `export.xml` wählen.
