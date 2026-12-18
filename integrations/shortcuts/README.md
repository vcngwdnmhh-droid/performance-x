# Kurzbefehle → PERFORMANCE X (V6)

**Status:** Austauschformat in der App umgesetzt und getestet. Ein fertiger Kurzbefehl wird **nicht** mitgeliefert (signiertes Binärformat) – unten steht, wie du ihn selbst baust. Auf einem echten iPhone **noch nicht** geprüft.

## Format (`performance-x-health`, Version 1)
```json
{
  "format": "performance-x-health",
  "version": 1,
  "samples": [
    { "type": "steps", "start": "2026-12-17T08:00:00+01:00", "end": "2026-12-17T09:00:00+01:00", "value": 1500, "source": "iPhone" },
    { "type": "restingHr", "start": "2026-12-17T00:00:00+01:00", "end": "2026-12-17T23:59:00+01:00", "value": 57 },
    { "type": "sleep", "start": "2026-12-16T23:10:00+01:00", "end": "2026-12-17T06:55:00+01:00", "stage": "asleep" }
  ]
}
```
- `type`: `steps`, `distance` (km, oder `"unit": "m"`), `restingHr`, `hrv` (ms), `heartRate`, `sleep`
- `stage` (nur bei `sleep`): `inBed`, `asleep`, `core`, `deep`, `rem`, `awake`
- Zeiten als ISO-8601 **mit Zeitzone**

## Kurzbefehl selbst bauen (Idee)
1. Aktion „Health-Beispiele suchen“ (z. B. Ruhepuls, letzte 7 Tage).
2. „Wiederholen mit jedem Objekt“ → Wörterbuch mit `type`, `start`, `end`, `value` bauen.
3. Liste in ein Wörterbuch mit `format`, `version`, `samples` packen → „Text“ → in die Zwischenablage kopieren.
4. In PERFORMANCE X: Gesundheit → Apple Health / Kurzbefehle → **einfügen** → „Eingefügtes prüfen“.
