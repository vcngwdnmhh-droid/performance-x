# Sicherheit & Datenschutz – PERFORMANCE X

## Grundsätze
- **Lokal zuerst:** Alle persönlichen Daten liegen in IndexedDB auf dem jeweiligen Gerät. Kein Konto, keine Cloud, keine automatische Synchronisierung.
- **Keine Tracker, keine Analytics, keine Werbung, keine Drittanbieter-CDNs.** Schriften und Icons sind lokal gebündelt.
- **Nichts Persönliches im Repository:** Profil, Gesundheits-/Trainings-/Schlafdaten, Fotos, Videos, KI-Gespräche, GPS-Strecken, Zugangsdaten, API-Schlüssel, private Dokumente. `private/`, `.env.local`, `*.private.json` sind in `.gitignore`.
- **Keine personenbezogenen Daten in URLs** (Hash, Query) oder Logs.

## Externe Netzwerkverbindungen

| Version | Ziel | Zweck | Daten | Status |
|---|---|---|---|---|
| V1 | eigene Origin (GitHub Pages / localhost) | App-Dateien, Service-Worker-Updates | keine Nutzerdaten | aktiv |
| V4 | Kartenkachel-Anbieter (z. B. OpenStreetMap) | optionale Karte unter Strecken | Kartenausschnitt (verrät den Standort) | **nicht umgesetzt** – Strecken werden ohne Karte gezeichnet (ADR-021); nur nach Zustimmung des Nutzers |
| V7 | `world.openfoodfacts.org`, `search.openfoodfacts.org` | Produktdaten per Barcode, Produktsuche | nur Barcode bzw. Suchbegriff (dabei sieht der Dienst wie jede Webseite die IP-Adresse) | aktiv, nur auf Aktion |
| V8 | eigener KI-Gateway im privaten Netz | lokale KI | nur ausdrücklich freigegebene Kategorien | geplant, opt-in |

Jede neue Verbindung: Eintrag hier, gezielte CSP-Erweiterung in `vite.config.ts`, Kennzeichnung in der App (App-Info).

## Umgesetzte Maßnahmen (V1)
- **Content Security Policy** (Produktions-Build, Meta-Tag): `default-src 'self'; script-src 'self' 'wasm-unsafe-eval' (ab V9, nur WebAssembly); connect-src 'self' + Open Food Facts (ab V7); img-src 'self' data: blob:; object-src 'none'; base-uri 'self'; form-action 'self'` u. a. Inline-Skripte sind nicht erlaubt. `style-src` erlaubt `'unsafe-inline'` für React-Style-Attribute und das Splash-CSS. (GitHub Pages erlaubt keine eigenen HTTP-Header; `frame-ancestors` ist per Meta-Tag nicht wirksam.)
- `referrer: no-referrer`.
- **Eingabevalidierung:** Alle gespeicherten Strukturen über Zod; unbekannte Felder werden verworfen; Größenlimit für Profil-Importdateien (64 KB); JSON-Parsing-Fehler werden abgefangen.
- **Kein HTML aus Daten:** React escaped alle Texte; `dangerouslySetInnerHTML` wird nicht verwendet (Lint-Regel ab V3 geplant).
- **Fehlergrenze** zeigt nur die Fehlermeldung, loggt keine Nutzerdaten.
- **Löschen:** Vollständiges Löschen aller Daten eines Kanals nur nach Eingabe von „LÖSCHEN“.
- **Updates** werden nur nach Bestätigung aktiviert.
- **CI:** `npm audit --omit=dev --audit-level=high`, Lizenzprüfung der Produktionsabhängigkeiten.

## Umgesetzte Maßnahmen (V2–V4)
- **Standort (GPS):** nur nach Aktion „Aufzeichnung starten“ und Freigabe durch das Betriebssystem; nur im Vordergrund; Punkte bleiben in IndexedDB auf dem Gerät, keine Kartenkacheln, keine Übertragung.
- **GPX-Import (nicht vertrauenswürdig):** max. 15 MB, max. 50 000 Punkte, Parsing als XML (keine Skripte), jeder Punkt per Zod geprüft, ungültige Punkte verworfen.
- **CSV-Export:** Zellen, die eine Tabellenkalkulation als Formel deuten könnte (`= + - @`), werden entschärft (CSV-Injection).
- **Medien eigener Übungen:** nur Bild/Video, max. 50 MB je Datei, nur lokal.
- **Exporte und Bericht** entstehen vollständig auf dem Gerät; der PDF-Bericht wird vom Nutzer über die Druckfunktion gespeichert.
- **Datenintegrität:** jede Schreiboperation Zod-validiert; Schreibzugriffe in Transaktionen; Nachtragen setzt das Formular nach dem Speichern zurück (keine versehentlichen Doppel-Einträge).

- **RPG (V5):** keine neue Netzwerkverbindung; Three.js wird aus dem eigenen Bundle geladen. Der 3D-Charakter nutzt keine Kamera und keine Körperdaten. XP-Ledger ist manipulationssicher gegenüber Doppelbuchungen (eindeutiger Quellschlüssel), aber bewusst nicht gegen den Nutzer selbst geschützt (private App, keine Ranglisten).

- **Backup-Wiederherstellung (0.5.2):** Datei gilt als nicht vertrauenswürdig – max. 60 MB, Format- und Versionsprüfung, jede Zeile per Zod, unbekannte Tabellen werden ignoriert, Einspielen in einer Transaktion; „Ersetzen“ erst nach Sicherung oder ausdrücklicher Bestätigung.

- **Gesundheitsdaten (V6):** Import-Dateien gelten als nicht vertrauenswürdig – ZIP-Größen/Offsets geprüft, Streaming ohne DOM, unbekannte Typen übersprungen, jeder gespeicherte Wert per Zod geprüft. Datensparsamkeit: keine Körper-, Kalorien- oder Identitätsdaten (ADR-034). Keine Netzwerkverbindung; der Web Worker stammt aus dem eigenen Bundle (CSP `'self'`). Berichte enthalten einen Hinweis zur Weitergabe.

- **Ernährung (V7):** Open-Food-Facts-Antworten gelten als nicht vertrauenswürdig – Zod, HTML entfernt, Grenzwerte, Zeitlimit 12 s, ohne Cookies und Referrer, eigene Abfragebegrenzung. Scanner und Texterkennung laufen vollständig auf dem Gerät mit Dateien der eigenen Adresse (kein CDN); Kamerabilder und Fotos werden weder gespeichert noch übertragen. Unverträglichkeiten bleiben lokal.

- **Body Lab (V9):** keine neue Netzwerkverbindung. Die Pose-Bibliothek ist auf 0.10.21 angeheftet, weil neuere Versionen Nutzungsdaten an Google senden (ADR-050); ein Test und die CSP sichern das ab. Kamerabilder und Videos werden nur im Arbeitsspeicher ausgewertet, nie gespeichert oder übertragen. Die Kamera startet nur auf Knopfdruck und wird beim Beenden abgeschaltet.

## Geplante Maßnahmen
- V2+: Integritätsprüfungen für Trainingsdaten, Idempotenz-Schlüssel gegen Doppelbuchungen.
- V6: Health-Import im Worker mit Größen-/Zeitlimits, Transaktionen in Batches, Abbruch ohne Teildaten.
- V8: KI-Gateway mit Token-Auth (konstantzeitiger Vergleich), CORS-Allowlist, HTTPS im privaten Netz, Rate-Limit, nur freigegebene Ollama-Endpunkte; Ollama nur auf `127.0.0.1`; KI-Ausgaben gelten als nicht vertrauenswürdig – Aktionen nur als validiertes JSON nach Nutzerbestätigung, keine Code-/Shell-/SQL-Ausführung; Prompt-Injection aus Dokumenten wird als Daten behandelt.
- V9: Kameraaufnahmen standardmäßig weder gespeichert noch übertragen.

## Schwachstellen melden
Privates Projekt. Sicherheitsprobleme bitte nicht als öffentliches Issue posten, sondern direkt an den Repository-Inhaber.
