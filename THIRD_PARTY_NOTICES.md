# Third-Party Notices

Im ausgelieferten App-Bundle enthaltene Software (Produktionsabhängigkeiten, geprüft mit `npm run licenses`):

| Paket | Lizenz | Quelle |
|---|---|---|
| react, react-dom, scheduler | MIT | https://github.com/facebook/react |
| react-router, @remix-run/route-pattern, cookie-es | MIT | https://github.com/remix-run/react-router |
| dexie, dexie-react-hooks | Apache-2.0 | https://github.com/dexie/Dexie.js |
| zod | MIT | https://github.com/colinhacks/zod |
| three (Three.js) – nur auf der Charakterseite nachgeladen (ab V5) | MIT | https://github.com/mrdoob/three.js |
| zxing-wasm, @types/emscripten – Barcode, bei Bedarf geladen (ab V7) | MIT | https://github.com/Sec-ant/zxing-wasm |
| ZXing-C++ (in zxing-wasm enthalten) | Apache-2.0 | https://github.com/zxing-cpp/zxing-cpp |
| tesseract.js, tesseract.js-core (Tesseract OCR) – Texterkennung, bei Bedarf geladen (ab V7) | Apache-2.0 | https://github.com/naptha/tesseract.js |
| @tesseract.js-data/deu – deutsches Sprachmodell (Paket MIT, Modelldaten tessdata_best Apache-2.0) | MIT / Apache-2.0 | https://github.com/naptha/tessdata |
| Abhängigkeiten von tesseract.js: bmp-js, is-url, node-fetch, opencollective-postinstall, regenerator-runtime, tr46, whatwg-url, zlibjs (MIT), idb-keyval, wasm-feature-detect (Apache-2.0), webidl-conversions (BSD-2-Clause) | siehe links | npm |
| @mediapipe/tasks-vision 0.10.21 und Modell „Pose Landmarker lite“ – Techniklabor, bei Bedarf geladen (ab V9) | Apache-2.0 | https://github.com/google-ai-edge/mediapipe |
| workbox-window (+ generierter Service Worker mit Workbox-Runtime) | MIT | https://github.com/GoogleChrome/workbox |
| @fontsource/barlow-condensed – Schrift „Barlow Condensed“ © The Barlow Project Authors | SIL Open Font License 1.1 | https://github.com/jpt/barlow |

Entwicklungswerkzeuge (nicht ausgeliefert): Vite, TypeScript, Tailwind CSS, vite-plugin-pwa, Vitest, Testing Library, fake-indexeddb, jsdom, Playwright, ESLint, typescript-eslint – jeweils MIT, Apache-2.0 oder BSD.

Die vollständigen Lizenztexte liegen in den jeweiligen Paketen unter `node_modules/<paket>/LICENSE`.

## Daten
**Anatomiemodell** (`public/bodylab/`): „BodyParts3D“, © The Database Center for Life Science, lizenziert unter [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Änderungen: Auswahl, Gruppierung, Vereinfachung, eine Körperhälfte wird gespiegelt. Quelle: https://dbarchive.biosciencedbc.jp/en/bodyparts3d/, Veröffentlichung: Mitsuhashi N et al., Nucleic Acids Res. 2009;37:D782–5, https://doi.org/10.1093/nar/gkn613.

Produktdaten stammen auf Abruf von [Open Food Facts](https://world.openfoodfacts.org) und Mitwirkenden, Lizenz [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Sie sind nicht Teil dieses Repositorys. Die Rezepte im Kochbuch sind eigene Texte.
