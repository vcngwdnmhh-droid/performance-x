import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
import { fileURLToPath, URL } from 'node:url';
import { readFileSync } from 'node:fs';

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
    "script-src 'self'",
    // Inline style attributes (React style props) and the inline splash <style>.
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    "connect-src 'self'",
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
    },
    resolve: {
      alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
    },
    plugins: [
      react(),
      tailwindcss(),
      contentSecurityPolicy(),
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
