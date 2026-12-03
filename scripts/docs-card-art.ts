// Copyright (c) 2024 - 2026, Thomas (https://github.com/jdvlpr)
//
// This file is part of Temperature-Blanket-Web-App.
//
// Temperature-Blanket-Web-App is free software: you can redistribute it and/or modify it
// under the terms of the GNU General Public License as published by the Free Software Foundation,
// either version 3 of the License, or (at your option) any later version.
//
// Temperature-Blanket-Web-App is distributed in the hope that it will be useful, but WITHOUT ANY WARRANTY;
// without even the implied warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.
// See the GNU General Public License for more details.
//
// You should have received a copy of the GNU General Public License along with Temperature-Blanket-Web-App.
// If not, see <https://www.gnu.org/licenses/>.

// The guides' card pictures (also their pages' featured and share pictures),
// drawn rather than screenshotted: scripts/docs-card-art/art.ts draws each,
// and this renders it light and dark with the site's own theme colors
// (classic-theme.css) and fonts (Fraunces in the Classic heading style, Be
// Vietnam Pro), to static/images/docs/cards/<slug>-light.jpg and -dark.jpg,
// 1200×630. Needs no server:
//   node scripts/docs-card-art.ts [--only <slug>]
// The weather is London's 2025 (docs-card-art/london-2025.json, from
// Open-Meteo, as the screenshots' project). Reference pages' cards are still
// screenshots (docs-screenshots.ts's CARDS).

import { chromium } from '@playwright/test';
import { execFile } from 'node:child_process';
import { mkdir, readFile, rm } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { ART, ART_SIZE } from './docs-card-art/art.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const run = promisify(execFile);
const i = process.argv.indexOf('--only');
const only = i === -1 ? undefined : process.argv[i + 1];

const font = async (path: string) =>
  `data:font/woff2;base64,${(await readFile(join(root, 'node_modules', path))).toString('base64')}`;
const [fraunces, ...vietnam] = await Promise.all([
  font('@fontsource-variable/fraunces/files/fraunces-latin-full-normal.woff2'),
  ...[400, 500, 600].map((weight) =>
    font(
      `@fontsource/be-vietnam-pro/files/be-vietnam-pro-latin-${weight}-normal.woff2`,
    ),
  ),
]);
const theme = await readFile(join(root, 'classic-theme.css'), 'utf8');

const css = `
@font-face{font-family:'Fraunces Variable';src:url(${fraunces}) format('woff2');font-weight:100 900}
${[400, 500, 600].map((w, n) => `@font-face{font-family:'Be Vietnam Pro';src:url(${vietnam[n]}) format('woff2');font-weight:${w}}`).join('\n')}
${theme}
html{--bg:var(--color-root-bg-light);--ink:var(--color-surface-950);--mute:var(--color-surface-600);--faint:var(--color-surface-200);--card:oklch(100% 0 0);--edge:var(--color-surface-200);--shadow:oklch(20.8% 0.04 265.8 / .07);--accent:var(--color-primary-500)}
html.dark{--bg:var(--color-root-bg-dark);--ink:var(--color-surface-50);--mute:var(--color-surface-400);--faint:var(--color-surface-800);--card:var(--color-surface-900);--edge:var(--color-surface-800);--shadow:oklch(0% 0 0 / .35);--accent:var(--color-primary-500)}
body{margin:0}
svg{display:block}
.b{font-family:'Be Vietnam Pro',sans-serif}
/* The Classic heading style (main.css's data-heading-style='classic') */
.h{font-family:'Fraunces Variable',serif;font-variation-settings:'opsz' 68,'wght' 600,'SOFT' 50,'WONK' 0;letter-spacing:-.01em}
`;

/** Sizes each chip to its text and places it by its x */
const sizeChips = () => {
  for (const chip of document.querySelectorAll<SVGGElement>('.chip')) {
    const label = chip.querySelector<SVGTextElement>('.chip-text')!;
    const swatch = chip.querySelector('.chip-swatch');
    const pad = 30;
    const start = swatch ? 62 : pad;
    const width = start + label.getComputedTextLength() + pad;
    const x = Number(chip.dataset.x);
    const left =
      chip.dataset.align === 'end'
        ? x - width
        : chip.dataset.align === 'center'
          ? x - width / 2
          : x;
    for (const rect of chip.querySelectorAll('rect')) {
      rect.setAttribute('x', String(left));
      rect.setAttribute('width', String(width));
    }
    swatch?.setAttribute('cx', String(left + 34));
    label.setAttribute('x', String(left + start));
  }
};

const browser = await chromium.launch();
const out = join(root, 'static/images/docs/cards');
await mkdir(out, { recursive: true });
for (const [slug, draw] of Object.entries(ART)) {
  if (only && only !== slug) continue;
  const svg = draw();
  for (const mode of ['light', 'dark'] as const) {
    const page = await browser.newPage({ viewport: ART_SIZE });
    await page.setContent(
      `<!doctype html><html data-theme="classic" class="${mode}"><head><meta charset="utf-8"><style>${css}</style></head><body><svg xmlns="http://www.w3.org/2000/svg" width="${ART_SIZE.width}" height="${ART_SIZE.height}" viewBox="0 0 ${ART_SIZE.width} ${ART_SIZE.height}">${svg}</svg></body></html>`,
    );
    await page.evaluate(() => document.fonts.ready);
    await page.evaluate(sizeChips);
    const png = join(root, `.svelte-kit/docs-card-art-${mode}.png`);
    await page.screenshot({ path: png });
    await page.close();
    await run('ffmpeg', [
      '-y',
      '-loglevel',
      'error',
      '-i',
      png,
      '-q:v',
      '3',
      join(out, `${slug}-${mode}.jpg`),
    ]);
    await rm(png);
    console.log(`cards/${slug}-${mode}.jpg`);
  }
}
await browser.close();
