/**
 * Renders the PERFORMANCE X app icons from public/favicon.svg into PNG files.
 * Uses Playwright's Chromium (already a dev dependency for E2E tests), so no
 * extra image library is needed. Run: npm run icons
 */
import { chromium } from '@playwright/test';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const svg = readFileSync(`${root}public/favicon.svg`, 'utf-8');

// Maskable: full-bleed background, mark inside the 80 % safe zone.
const maskable = svg
  .replace('rx="112"', 'rx="0"')
  .replace(/<rect x="6"[^>]*\/>/, '')
  .replace(/(<polygon[\s\S]*<\/svg>)/, '<g transform="translate(256 256) scale(0.72) translate(-256 -256)">$1')
  .replace('</svg>', '</g></svg>');

const targets = [
  { file: 'icon-192.png', size: 192, source: svg },
  { file: 'icon-512.png', size: 512, source: svg },
  { file: 'apple-touch-icon.png', size: 180, source: maskable },
  { file: 'icon-maskable-512.png', size: 512, source: maskable },
];

const browser = await chromium.launch();
const page = await browser.newPage();
for (const t of targets) {
  await page.setViewportSize({ width: t.size, height: t.size });
  const html = `<html><body style="margin:0;background:transparent">${t.source.replace('<svg ', `<svg width="${t.size}" height="${t.size}" `)}</body></html>`;
  await page.setContent(html);
  const png = await page.screenshot({ omitBackground: true, clip: { x: 0, y: 0, width: t.size, height: t.size } });
  writeFileSync(`${root}public/icons/${t.file}`, png);
  console.warn(`✓ ${t.file}`);
}
await browser.close();
