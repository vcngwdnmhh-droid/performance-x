import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
import { fileURLToPath, URL } from 'node:url';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';

/**
 * Release channel: development | testing | stable.
 * Every channel gets its own base path, service-worker scope and IndexedDB name,
 * so test builds can never touch stable data (see docs/DECISIONS.md, ADR-006).
 */
const CHANNELS = ['development', 'testing', 'stable'] as const;
type Channel = (typeof CHANNELS)[number];

/** Sub-paths of the non-stable channels below the stable base (GitHub Pages layout). */
const CHANNEL_SUBPATHS = ['testing', 'dev'];

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf-8')) as {
  version: string;
};

const channelLabel: Record<Channel, string> = {
  development: ' DEV',
  testing: ' TEST',
  stable: '',
};

/**
 * Content Security Policy – only for production builds, because the Vite dev
 * server injects inline scripts for hot reload.
 */
function contentSecurityPolicy(): Plugin {
  const policy = [
    "default-src 'self'",
    // 'wasm-unsafe-eval' only allows compiling WebAssembly (pose detection, V9) – JavaScript eval stays blocked.
    "script-src 'self' 'wasm-unsafe-eval'",
    // Inline style attributes (React style props) and the inline splash <style>.
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    // Open Food Facts: product lookup by barcode and product search, only on user action (SECURITY.md).
    "connect-src 'self' https://world.openfoodfacts.org https://search.openfoodfacts.org",
    "worker-src 'self'",
    "manifest-src 'self'",
    "media-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; ');
  return {
      name: 'px-csp',
      apply: 'build',
      transformIndexHtml(html) {
        return html.replace(
          '<!--CSP-->',
          `<meta http-equiv="Content-Security-Policy" content="${policy}" />`,
        );
      },
    };
  }

  /**
   * OCR engine and German language data, served from our own origin under a
   * versioned path (the library would otherwise load them from a CDN).
   */
  const require = createRequire(import.meta.url);
  const moduleDir = (name: string) => dirname(require.resolve(`${name}/package.json`));
  const ocrVersion = (JSON.parse(readFileSync(join(moduleDir('tesseract.js'), 'package.json'), 'utf-8')) as { version: string }).version;
  const OCR_DIR = `ocr/${ocrVersion}`;
  const OCR_FILES: Record<string, () => string> = {
    'worker.min.js': () => join(moduleDir('tesseract.js'), 'dist/worker.min.js'),
    'tesseract-core-lstm.wasm.js': () => join(moduleDir('tesseract.js-core'), 'tesseract-core-lstm.wasm.js'),
    'tesseract-core-simd-lstm.wasm.js': () => join(moduleDir('tesseract.js-core'), 'tesseract-core-simd-lstm.wasm.js'),
    'tesseract-core-relaxedsimd-lstm.wasm.js': () => join(moduleDir('tesseract.js-core'), 'tesseract-core-relaxedsimd-lstm.wasm.js'),
    'deu.traineddata.gz': () => join(moduleDir('@tesseract.js-data/deu'), '4.0.0_best_int/deu.traineddata.gz'),
  };
  /** Pose detection runtime (SIMD build only: iOS 16.4+), also from our own origin. */
  const poseVersion = (JSON.parse(readFileSync(join('node_modules/@mediapipe/tasks-vision', 'package.json'), 'utf-8')) as { version: string }).version;
  const POSE_DIR = `pose/${poseVersion}`;
  const POSE_FILES: Record<string, () => string> = {
    'vision_wasm_internal.js': () => 'node_modules/@mediapipe/tasks-vision/wasm/vision_wasm_internal.js',
    'vision_wasm_internal.wasm': () => 'node_modules/@mediapipe/tasks-vision/wasm/vision_wasm_internal.wasm',
  };
  const RUNTIMES = [
    { dir: OCR_DIR, files: OCR_FILES },
    { dir: POSE_DIR, files: POSE_FILES },
  ];
  function runtimeAssets(): Plugin {
    return {
      name: 'px-runtime-assets',
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          const path = (req.url ?? '').split('?')[0] ?? '';
          const file = RUNTIMES.find((r) => path.includes(`/${r.dir}/`))?.files[path.slice(path.lastIndexOf('/') + 1)];
          if (!file) return next();
          res.setHeader('Content-Type', path.endsWith('.js') ? 'text/javascript' : path.endsWith('.wasm') ? 'application/wasm' : 'application/octet-stream');
          res.end(readFileSync(file()));
        });
      },
      generateBundle() {
        for (const r of RUNTIMES) for (const [name, file] of Object.entries(r.files)) this.emitFile({ type: 'asset', fileName: `${r.dir}/${name}`, source: readFileSync(file()) });
      },
    };
  }

  export default defineConfig(({ mode }) => {
    // Modes: default (local), pages-stable, pages-testing, pages-dev – see .env.* files.
    const env = loadEnv(mode, process.cwd(), 'VITE_');
    const channel = (env.VITE_CHANNEL ?? 'development') as Channel;
    if (!CHANNELS.includes(channel)) throw new Error(`Unbekannter Kanal: ${channel}`);
    /** Base path, e.g. "/performance-x/" (stable) or "/performance-x/testing/". */
    const base = env.VITE_BASE ?? '/';
    // The stable service worker's scope contains the other channels' paths: never let it
    // answer their navigations, otherwise it would serve the stable app there.
    const navigateFallbackDenylist =
      channel === 'stable' ? CHANNEL_SUBPATHS.map((p) => new RegExp(`^${base}${p}/`)) : [];

    return {
    base,
    define: {
      __APP_VERSION__: JSON.stringify(pkg.version),
      __APP_CHANNEL__: JSON.stringify(channel),
      __BUILD_TIME__: JSON.stringify(new Date().toISOString()),
      __OCR_PATH__: JSON.stringify(`${base}${OCR_DIR}`),
      __POSE_PATH__: JSON.stringify(`${base}${POSE_DIR}`),
    },
    resolve: {
      alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
    },
    plugins: [
      react(),
      tailwindcss(),
      contentSecurityPolicy(),
      runtimeAssets(),
      VitePWA({
        // Updates are never activated silently: the user confirms them (no
        // interruption of an active training, see ROADMAP V10 update system).
        registerType: 'prompt',
        injectRegister: false,
        includeAssets: ['icons/*.png', 'icons/*.svg', 'favicon.svg'],
        manifest: {
          id: `${base}#${channel}`,
          name: `PERFORMANCE X${channelLabel[channel]}`,
          short_name: `PX${channelLabel[channel]}`,
          description: 'TRAIN. EVOLVE. PERFORM. – Persönliches Trainings- und Gesundheitssystem.',
          lang: 'de',
          dir: 'ltr',
          start_url: base,
          scope: base,
          display: 'standalone',
          orientation: 'portrait',
          background_color: '#03050a',
          theme_color: '#03050a',
          categories: ['health', 'fitness', 'sports'],
          icons: [
            { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
            { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
            {
              src: 'icons/icon-maskable-512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,svg,png,woff2,webmanifest}'],
          // Scanner, OCR, pose and 3D files are large: cached on first use instead of at installation.
          globIgnores: ['ocr/**', 'pose/**', 'bodylab/**'],
          runtimeCaching: [
            {
              urlPattern: /\/((?:ocr|pose|bodylab)\/[^?]+|assets\/[^/?]+\.wasm)$/,
              handler: 'CacheFirst',
              options: { cacheName: `performance-x-${channel}-scan`, expiration: { maxEntries: 24 }, cacheableResponse: { statuses: [200] } },
            },
          ],
          navigateFallback: 'index.html',
          navigateFallbackDenylist,
          cleanupOutdatedCaches: true,
          // Cache names are prefixed per channel so channels never share caches.
          cacheId: `performance-x-${channel}`,
        },
        devOptions: { enabled: false },
      }),
    ],
    build: {
      target: 'es2022',
      sourcemap: false,
      chunkSizeWarningLimit: 600,
    },
  };
});
