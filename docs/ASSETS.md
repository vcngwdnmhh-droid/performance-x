# Assets – Herkunft & Lizenzen

| Asset | Datei | Herkunft | Lizenz |
|---|---|---|---|
| PERFORMANCE-X-Logo (geteiltes X) | `public/favicon.svg`, `public/icons/mark.svg`, `src/ui/Logo.tsx` | Eigenentwicklung für dieses Projekt | MIT (wie Projekt) |
| App-Icons 180/192/512/maskable | `public/icons/*.png` | Aus `favicon.svg` gerendert (`npm run icons`) | MIT |
| Icon-Set (Stroke-Icons) | `src/ui/Icon.tsx` | Eigenentwicklung | MIT |
| Splashscreen | `index.html` | Eigenentwicklung | MIT |
| Anatomiemodell | `public/bodylab/anatomy-*.bin` | BodyParts3D, © The Database Center for Life Science; bearbeitet mit `scripts/build-anatomy.mjs` (Teileliste dort) | CC BY 4.0 |
| Übungsanimationen, Trainingsfigur | `src/modules/bodylab/motion/`, `ui/motionScene.ts` | Eigenentwicklung | MIT |
| Testvideo | `tests/fixtures/squat-figure.webm` | Eigene Trainingsfigur, abgefilmt (nicht ausgeliefert) | MIT |
| Pose-Modell | `public/pose/pose_landmarker_lite.task` | Google MediaPipe, unverändert | Apache-2.0 |
| Schrift Barlow Condensed | via `@fontsource/barlow-condensed` | The Barlow Project Authors | OFL-1.1 |

## Fehlende / geplante Assets
| Asset | Version | Plan | Status |
|---|---|---|---|
| Weitere Übungsanimationen | V10+ | Eigenes Rig + eigene Keyframes | 82 von 311 Übungen vorhanden, Rest in der App gekennzeichnet |
| Weitere Sehnen, Bänder, Gelenkflächen | offen | im Datensatz nicht enthalten | Gelenke als Markierung |
| 3D-Charakter, Kleidung, Effekte | V5 | Eigenes Modell (ggf. MakeHuman-Basis, CC0) | nicht beschafft |
| Timer-Töne | V2 | Eigenerzeugt (Web Audio API, kein Datei-Asset) | geplant |
| iOS-Startbilder (apple-touch-startup-image) | V10 | Generierung je Gerätegröße | offen – derzeit zeigt iOS die Hintergrundfarbe, danach den HTML-Splash |

Regel: Kein Asset ohne nachvollziehbare Herkunft und Lizenz in diesem Dokument. Kein Mixamo (Weitergabe-Bedingungen).
