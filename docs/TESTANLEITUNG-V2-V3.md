# Testanleitung V2 + V3 (Version 0.3.0)

Getestet wird die **Development-Version**: https://vcngwdnmhh-droid.github.io/performance-x/dev/
Deine Stable-Daten werden davon nicht berührt (eigene Datenbank je Kanal).

Bitte trage bei jedem Punkt ein: **bestanden / fehlgeschlagen / nicht gemacht** – und bei Fehlern kurz, was passiert ist (Screenshot hilft).

## Vorbereitung
1. Dev-Version in Safari öffnen. Ist sie schon auf dem Home-Bildschirm: öffnen, auf den Hinweis „Neue Version verfügbar“ warten und „Jetzt aktualisieren“ tippen.
2. Falls noch kein Profil existiert: Einrichtung durchlaufen.

## A – Startplan & Kalender
| # | Schritt | Erwartung |
|---|---|---|
| A1 | Training → „Startplan erstellen“ | Vorschau mit Wochentagen, Übungen und Begründungen erscheint |
| A2 | „Neu erstellen“, dann „Plan übernehmen“ | Plan aktiv, Wochenleiste zeigt geplante Tage |
| A3 | Training → Kalender, heutigen Tag antippen → „Pause eintragen“ (Krankheit, 2 Tage) | Tage gelb markiert, geplante Einheiten entfallen |
| A4 | Pause wieder entfernen | Markierung verschwindet |
| A5 | Einen geplanten Tag in der Zukunft → „Verschieben“ | Einheit erscheint am neuen Tag als „verschoben“ |

## B – Live-Training (wichtigster Teil)
| # | Schritt | Erwartung |
|---|---|---|
| B1 | Training → Quick Training „15 min Oberkörper“ | Live-Ansicht, erste Übung mit Satz-Eingabe |
| B2 | Werte mit +/– ändern, „Satz erledigt“ | Satz grün, Satzpause zählt herunter |
| B3 | **Während der Pause iPhone sperren, 30 s warten, entsperren** | Pause ist um ca. 30 s weitergelaufen (nicht stehen geblieben) |
| B4 | **App ganz schließen** (vom Rand wischen), neu öffnen | Hinweis „Training läuft“, „Fortsetzen“ bringt dich zurück, alle Sätze da |
| B5 | Signalton an → Pause ablaufen lassen (App offen) | Ton am Ende der Pause |
| B6 | Signalton bei **gesperrtem** Gerät | Nur notieren, ob er kommt – iOS lässt das evtl. nicht zu |
| B7 | „Bildschirm anlassen“ an, 2 min nichts tun | Display geht nicht aus (wenn iOS-Version es unterstützt) |
| B8 | Übung „Ersetzen“ → Alternative wählen | Übung getauscht, „ersetzt“-Hinweis |
| B9 | Haltezeit-Übung (z. B. Plank) → „Halten starten“ → „Stopp & speichern“ | Gemessene Sekunden werden gespeichert |
| B10 | Einen erledigten Satz antippen (Stift) und Wert ändern | Wert korrigiert |
| B11 | „Training beenden“ → „Speichern & beenden“ | Zusammenfassung; Werte stimmen mit deinen Eingaben |
| B12 | Training → Verlauf | Einheit ist da, Details stimmen |

## C – Check-in & Anpassung
| # | Schritt | Erwartung |
|---|---|---|
| C1 | An einem Plan-Tag „Training starten“, Energie „niedrig“, Zeit 20 min | Vorschläge mit Begründung (z. B. weniger Sätze) |
| C2 | „Schmerzen? → ja“ | Empfehlung Mobility statt Training, Hinweis ärztlich abklären |

## D – Übungsbibliothek
| # | Schritt | Erwartung |
|---|---|---|
| D1 | Übungen → suchen „klimmzug“ | Treffer erscheinen, Umlaute/ß egal |
| D2 | Übung öffnen | Ausführung, Fehler, Sicherheit, leichter/schwerer |
| D3 | „Eigene Übung“ anlegen, **Foto aus Mediathek** hinzufügen, speichern | Übung mit Foto sichtbar |
| D4 | Eigene Übung löschen | Gelöscht (oder archiviert, falls schon benutzt) |

## E – Programme, Generator, Tests
| # | Schritt | Erwartung |
|---|---|---|
| E1 | Programme → Vorschau → Übernehmen | Neuer aktiver Plan |
| E2 | Generator → Travel Mode an, nichts ausgewählt → erstellen | Nur Übungen ohne Geräte |
| E3 | Leistungstests → Test eintragen | Ergebnis erscheint, Vergleich nur mit dir selbst |

## F – Allgemein
| # | Schritt | Erwartung |
|---|---|---|
| F1 | Alle neuen Seiten: nichts ragt seitlich über den Rand, kein seitliches Scrollen | — |
| F2 | Flugmodus → App öffnen → Training/Verlauf/Übungen | Alles funktioniert offline |
| F3 | Einstellungen → Daten → JSON-Backup | Datei enthält Trainings (ohne Fotos) |
