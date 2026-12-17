# Machbarkeitsprüfung der Integrationen

Stand: 17.12.2026, V1. Grundlage: bekannte Plattformfähigkeiten von iOS-Safari/Home-Screen-Web-Apps und den genannten Bibliotheken. **Jeder Punkt wird in seiner Version erneut gegen den aktuellen Stand geprüft und auf einem echten iPhone praktisch getestet**, bevor er als verfügbar gilt. Bewertung: ✅ machbar · ⚠️ machbar mit Einschränkungen · ❌ nicht machbar (Alternative angegeben).

| Integration | Bewertung | Kurzfassung |
|---|---|---|
| iOS-PWA (Installation, Offline) | ✅ | Home-Screen-Web-App über Safari, Service Worker, IndexedDB. In V1 umgesetzt. |
| Apple Health / Apple Watch Series 8 – direkter Zugriff | ❌ | HealthKit ist nur für native Apps verfügbar. |
| Apple-Health-Export (ZIP/XML) | ✅ | Manueller Export in der Health-App, lokaler Import. Alternative zu HealthKit. |
| Apple Kurzbefehle | ⚠️ | „Gesundheitsmesswerte suchen“ → JSON → Datei/Zwischenablage → Import. Halbautomatisch. |
| Automatische Health-Synchronisierung | ⚠️/❌ | Ohne nativen Code/kostenlosen Server keine echte Live-Sync. Optionen unten; nur nach Praxistest. |
| Scriptable-Widgets (Home + Sperrbildschirm) | ⚠️ | Funktionieren, aber Scriptable kann die IndexedDB der PWA nicht lesen → Datenübergabe per Datei. |
| Native WidgetKit-Widgets / Live Activities | ❌ | Nur native Apps. Alternative: Scriptable/Kurzbefehle. |
| Benachrichtigungen | ⚠️ | Web Push braucht einen Sende-Server. Kostenlos zuverlässig: ICS-Kalender + In-App + Kurzbefehle. |
| Hintergrund-GPS bei gesperrtem iPhone | ❌ | Web-Apps werden im Hintergrund pausiert. Alternative: Watch-Training aufzeichnen → Route aus Health-Export. |
| GPS im Vordergrund | ✅ | `watchPosition` bei geöffneter App; Lücken markieren. |
| Screen Wake Lock | ⚠️ | API in Safari vorhanden; Verhalten in Home-Screen-Web-Apps je iOS-Version praktisch prüfen, Fallback-Hinweis. |
| Lokale PC-KI (Ollama) | ⚠️ | Machbar über eigenen Gateway mit HTTPS im privaten Netz. PC muss laufen. |
| Kamera-Pose-Erkennung (MediaPipe) | ⚠️ | Lokal im Browser (WASM/WebGL) machbar; Leistung auf iPhone praktisch prüfen; nur 2D-Schätzung. |
| Barcode-Scanner | ⚠️ | iOS Safari hat kein `BarcodeDetector` → ZXing (WASM/JS). Produktdaten brauchen Internet. |
| OCR | ✅ | Tesseract.js lokal; Sprachdaten (~10–20 MB) einmalig laden und cachen. |
| Anatomische 3D-Modelle | ⚠️ | Freie Quellen mit Share-Alike-Lizenz; starke Reduktion/Kompression nötig. |
| 3D-Übungsanimationen | ⚠️ | Machbar auf eigenem Rig; 300+ geprüfte Animationen sind ein langfristiges Ziel, nicht V9-Umfang. |

## Details

### Apple Health / Apple Watch Series 8
- **Kein HealthKit aus dem Web.** Auch Kurzbefehle/Scriptable erhalten nur Teilzugriff.
- **Export (V6):** Health-App → Profil → „Alle Gesundheitsdaten exportieren“ → `export.zip` mit `export.xml` (bei Jahren Watch-Daten mehrere hundert MB bis > 1 GB), `workout-routes/*.gpx`. Umsetzung: Dateiauswahl → Streaming-Entpacken + SAX-Parsing im **Web Worker** (nie komplett in den Speicher laden), Fortschritt, Abbruch, batchweise Transaktionen.
- **Doppelzählung iPhone + Watch:** Samples tragen `sourceName`/`device`. Für Schritte/Distanz/Energie Quellenpriorität (Watch > iPhone) pro Zeitfenster, wie die Health-App selbst. Duplikat-Schlüssel: Typ + Quelle + Start + Ende + Wert.
- **Schlafphasen** (Kern/Tief/REM/Wach) sind Schätzungen der Watch → so kennzeichnen. VO₂max/HFV/Handgelenktemperatur nur, wenn im Export vorhanden; nie als 0 darstellen.

### Apple Kurzbefehle
- Aktion „Gesundheitsmesswerte suchen“ kann viele Typen lesen (nach Freigabe). Kurzbefehl formatiert Werte als JSON und speichert sie in „Dateien“ oder in die Zwischenablage; PERFORMANCE X importiert per Dateiauswahl oder Einfügen.
- **Nicht** über URL-Parameter (Gesundheitsdaten gehören nicht in URLs, Verlauf/Logs).
- Web Share Target wird von iOS-Safari nicht unterstützt → die PWA kann keine geteilten Dateien direkt empfangen.
- Persönliche Automationen (z. B. täglich 7 Uhr) können den Export ohne Rückfrage ausführen; das **Einlesen** in die PWA bleibt ein Nutzerschritt (kein dauerhafter Dateizugriff in Safari).

### Automatisierte Übertragung (optional, nach Praxistest)
- Variante A: Kurzbefehl-Automation schreibt JSON nach iCloud Drive → manueller Import (halbautomatisch, kostenlos, robust).
- Variante B: Kurzbefehl sendet JSON per HTTPS an den eigenen PC-Gateway (V8) im privaten Netz → PWA holt es dort ab. Funktioniert nur bei laufendem PC; Datenschutz geklärt, da eigenes Netz.
- Wird erst als „verfügbar“ bezeichnet, wenn sie auf dem echten Gerät funktioniert hat.

### Widgets & Sperrbildschirm (V10)
- **Scriptable** (kostenlos) unterstützt Home-Screen-Widgets und Sperrbildschirm-Widgets (accessory-Formate).
- Datenquelle: Die PWA exportiert eine kleine `px-widget.json` (nächstes Training, Ruhetag, Streak, Skill-Fortschritt, Aktualisierungszeit – **standardmäßig keine Gesundheitsdaten**) per Teilen/Sichern nach iCloud Drive; das Scriptable-Skript liest sie über `FileManager.iCloud()`.
- Da der Trainingsplan deterministisch ist, kann das Skript „heute Training/Ruhetag“ auch aus dem exportierten Wochenplan selbst berechnen → bleibt korrekt, bis sich der Plan ändert.
- Live Activities / native Widgets: nicht möglich.

### Benachrichtigungen (V10)
- Web Push für Home-Screen-Web-Apps existiert seit iOS 16.4, benötigt aber einen Server, der Pushes zum Zeitpunkt sendet → GitHub Pages kann das nicht; kostenlose Drittanbieter wären eine neue Abhängigkeit.
- **Empfehlung:** ICS-Export geplanter Einheiten mit Alarmen (Kalender-App erinnert zuverlässig, offline, kostenlos) + In-App-Erinnerungen beim Öffnen + optionale Kurzbefehle-Automationen.

### GPS (V4)
- Geolocation nur im Vordergrund zuverlässig; Bildschirm muss an bleiben (Wake Lock prüfen). Lücken werden als Lücken gezeigt, nicht interpoliert.
- Für Läufe/MTB empfohlen: Training mit der Watch aufzeichnen → Route über Health-Export (GPX) importieren.
- Karten: OpenStreetMap-Standardkacheln haben eine strenge Nutzungsrichtlinie (kein Prefetch, Attribution, Referer). Prüfen: OpenFreeMap/MapLibre (Vektor, ohne Schlüssel) oder OSM-Kacheln mit gezielter `referrerpolicy`. Strecke wird immer auch ohne Kacheln gezeichnet.

### Lokale PC-KI (V8)
- Hardware laut Angabe: Ryzen 7 7700X, RTX 5060 Ti 16 GB VRAM, 32 GB RAM → Modelle bis ca. 12–14 B Parameter in 4-Bit-Quantisierung flüssig, inkl. multimodaler Modelle (z. B. Gemma-/Qwen-VL-Familien). Konkrete Modelle bei der Einrichtung gegen den Ollama-Katalog prüfen; nichts ohne Zustimmung herunterladen.
- **HTTPS-Pflicht:** Eine HTTPS-Seite darf kein `http://192.168.…` aufrufen (Mixed Content). Lösung: Gateway hinter HTTPS im privaten Netz, z. B. **Tailscale Serve** (kostenloser Personal-Tarif, Zertifikat für `*.ts.net`, nur im eigenen Tailnet erreichbar) oder eigene lokale CA (Root-Zertifikat auf dem iPhone installieren).
- Gateway (`ai-server/`): Token-Authentifizierung, CORS nur für die eigene Pages-Origin, nur erlaubte Ollama-Endpunkte, Größenlimits, keine Logs mit Inhalten. Ollama selbst lauscht nur auf `127.0.0.1`.
- CSP der App muss dann gezielt um die Gateway-Origin erweitert werden (konfigurierbar, dokumentiert).

### Kamera & Pose-Erkennung (V9)
- MediaPipe Tasks Vision (Apache-2.0) „Pose Landmarker“ läuft lokal (WASM + GPU/WebGL). Modelle (lite/full/heavy, einige MB bis ~30 MB) werden selbst gehostet und bei Bedarf geladen.
- CSP braucht dafür `'wasm-unsafe-eval'` (nur in der Version, in der es benötigt wird).
- Kamera in Home-Screen-Web-Apps (`getUserMedia`) praktisch prüfen. Einzelkamera = 2D-Schätzung; Winkel werden als „geschätzt“ angezeigt; Erkennungsqualität (Landmark-Sichtbarkeit) wird angezeigt, bei schlechter Qualität keine Aussagen.

### Barcode, OCR (V7)
- iOS Safari: kein `BarcodeDetector` → ZXing (Apache-2.0). Open Food Facts: freie API, Daten unter ODbL (Attribution), Leselimits beachten, Ergebnisse lokal cachen, App-Identifikation gemäß API-Richtlinie.
- Tesseract.js (Apache-2.0) mit `deu`-Sprachdaten, lokal und offline nach dem ersten Laden.

### 3D-Anatomie & Animationen (V5/V9)
- Kandidaten: **Z-Anatomy** (CC BY-SA 4.0, basiert auf BodyParts3D, CC BY-SA 2.1 JP). Share-Alike → abgeleitete Modelle unter derselben Lizenz veröffentlichen, Namensnennung in ASSETS.md.
- Original ist viel zu groß für Mobilgeräte → in Blender reduzieren (Muskelgruppen statt Einzelfasern), glTF + Draco/Meshopt + KTX2, LOD-Stufen.
- **Mixamo** wird nicht verwendet: Weitergabe der Rohdateien in einem öffentlichen Repository ist lizenzrechtlich problematisch.
- Animationen: eigenes, einfaches Rig (z. B. aus MakeHuman-Export, CC0, oder selbst modelliert) + eigene Keyframes je Übung, fachlich geprüft. Fehlende Animationen → echte Textanleitung + Vermerk in ASSETS.md.

### Datenhaltung auf iOS
- Home-Screen-Web-Apps haben eigenen Speicher, getrennt von Safari. Daten können bei Speicherdruck oder Entfernen der Web-App verloren gehen → regelmäßiges manuelles Backup (Hinweis in der App). `navigator.storage.persist()` wird angefragt; ob iOS es gewährt, zeigt „Daten & Speicher“.
- iPhone und PC haben getrennte Datenbanken; Übertragung per Backup-Datei (Wiederherstellung ab V10).
