# Testanleitung V1 – Foundation

Ziel: Prüfen, ob V1 die Abnahmekriterien auf deinem **PC** und deinem **iPhone** erfüllt. Trage die Ergebnisse (✅/❌ + Notiz) gern direkt in docs/RELEASE-REPORT.md → „Praxistests“ ein oder schick sie mir.

## A) PC (Windows) – ca. 10 Minuten

1. Node.js ≥ 22 installieren (falls nicht vorhanden): <https://nodejs.org>
2. Im Projektordner ein Terminal öffnen:
   ```powershell
   npm install
   npm run build
   npm run preview
   ```
3. In Chrome oder Edge <http://localhost:4173> öffnen.
4. **Onboarding:** „Einrichtung starten“ → alle Schritte durchgehen. Prüfe: Ohne Namen geht es nicht weiter; leere Ausgangswerte sind erlaubt.
   *Alternative:* „Profil aus Datei importieren“ → `private/profile.json` wählen (liegt nur lokal, ist nicht im Repository) → Zusammenfassung prüfen → „PERFORMANCE X starten“.
5. **Dashboard:** Begrüßung mit deinem Namen, Ziele und Ausgangswerte stimmen, leere Bereiche sagen ehrlich, ab welcher Version sie kommen.
6. **Anpassen:** „Anpassen“ → eine Karte nach oben schieben, eine ausblenden → „Fertig“ → Seite neu laden (F5) → Änderung bleibt.
7. **Einstellungen:** Theme „OLED Schwarz“, Akzent „Cyan“, Animationen „Aus“ → neu laden → bleibt erhalten.
8. **Profil:** Wert ändern → „Speichern“ → Dashboard zeigt den neuen Wert.
9. **Daten & Speicher:** „JSON-Backup herunterladen“ → Datei öffnet sich in einem Editor und enthält dein Profil.
10. **Offline:** Seite einmal neu laden. Dann im Terminal den Server mit `Strg + C` stoppen → Seite neu laden → App startet trotzdem und zeigt „Offline – lokale Daten verfügbar“ (oder Online, falls der Browser nur den Server vermisst – entscheidend ist, dass die App startet).
11. **Installieren (optional):** Chrome/Edge-Adressleiste → Symbol „App installieren“.
12. **Tastatur:** Mit `Tab` durch die Seite – der Fokus ist immer sichtbar, alle Elemente erreichbar.
13. **Größe:** Fenster schmal ziehen (< 1024 px) → Bottom-Navigation statt Sidebar.

## B) iPhone – benötigt eine HTTPS-Adresse

Eine PWA lässt sich auf dem iPhone nur über **HTTPS** installieren; `localhost` vom PC funktioniert dort nicht. Zwei kostenlose Wege:

**Weg 1 (empfohlen): GitHub Pages** – braucht deine Zustimmung, weil damit etwas veröffentlicht wird:
1. Auf GitHub ein Repository `performance-x` anlegen (öffentlich oder privat; GitHub Pages für private Repos erfordert einen bezahlten Plan → **öffentlich**, persönliche Daten sind ohnehin nicht im Repository).
2. Code pushen, unter *Settings → Pages → Source* „GitHub Actions“ wählen.
3. *Actions → Deploy GitHub Pages → Run workflow*. Danach ist Development unter `https://<dein-name>.github.io/performance-x/dev/` erreichbar.

**Weg 2: nur im Heimnetz** über einen HTTPS-Tunnel/Reverse-Proxy – aufwendiger, nicht nötig für V1.

Dann auf dem iPhone:
1. Adresse in **Safari** öffnen.
2. **Teilen**-Symbol (Quadrat mit Pfeil) → **Zum Home-Bildschirm**.
3. „Als Web-App öffnen“ aktiviert lassen → **Hinzufügen**.
4. App vom Home-Bildschirm starten.

| # | Prüfen | Erwartung |
|---|---|---|
| P1 | Icon & Name auf dem Home-Bildschirm | blaues geteiltes X, Name „PX DEV“ |
| P2 | Start | Splashscreen, danach ohne Safari-Leisten (Vollbild) |
| P3 | Ränder | Nichts unter Notch/Dynamic Island oder Home-Balken verdeckt; Bottom-Navigation gut erreichbar |
| P4 | Onboarding | Tastatur verdeckt kein Eingabefeld, beim Tippen wird nicht hineingezoomt |
| P5 | App komplett schließen (wegwischen) und neu öffnen | Profil & Einstellungen sind da |
| P6 | Flugmodus an → App öffnen | startet, zeigt deine Daten und „Offline“ |
| P7 | Nach einem neuen Deployment App öffnen | Hinweis „Neue Version verfügbar“; nach „Jetzt aktualisieren“ sind alle Daten noch da |
| P8 | Daten & Speicher → Backup | Datei lässt sich in „Dateien“ sichern; Speicherstatus wird angezeigt |

**Wichtig:** Daten auf dem iPhone und am PC sind getrennt. Lösche die Web-App nicht vom Home-Bildschirm, ohne vorher ein Backup zu erstellen – iOS entfernt dabei ihre Daten.
