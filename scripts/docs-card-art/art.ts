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

// The guides' card pictures, drawn (scripts/docs-card-art.ts renders them).
// One family: the site's page color, Fraunces and Be Vietnam Pro, a year of
// London's real weather (2025) in the default gauges' colors, flat color with
// no stitch texture, and one real fact each, readable at card size. Each
// stage has its subject: Plan the year's weather, Yarn the yarn, Make the
// project as it's made, Share & Save the finished project.
//
// Colors that follow the theme are CSS variables (--bg, --ink, --mute,
// --faint, --card, --edge, --shadow, --accent), set by the page from
// classic-theme.css. A `chip` is sized to its text by the page.

import chroma from 'chroma-js';
import data from './london-2025.json' with { type: 'json' };

const W = 1200;
const H = 630;
const M = 80;

/** The default temperature gauge: Spectral, 10 colors, hottest first */
const TEMP = chroma.scale('Spectral').colors(10);
/** The default rain gauge: Blues, 4 colors, driest first */
const RAIN = chroma.scale('Blues').colors(4);

const high = data.high as number[];
const rain = data.rain as number[];
const DAYS = high.length;
const MONTHS = 'JFMAMJJASOND';
const day = (i: number) => new Date(Date.UTC(2025, 0, 1 + i));
const dateLabel = (i: number) =>
  day(i).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });

/** Auto ranges as the app makes them by default: about the same number of
 * days' highs in each, whole numbers, high to low (each takes its From
 * number, not its To) */
const RANGES = (() => {
  const sorted = [...high].sort((a, b) => b - a);
  const edges = [Math.ceil(sorted[0])];
  for (let i = 1; i < TEMP.length; i++)
    edges.push(Math.round(sorted[Math.round((i * DAYS) / TEMP.length)]));
  edges.push(Math.floor(sorted.at(-1)!));
  return TEMP.map((color, i) => {
    const from = edges[i];
    const to = edges[i + 1];
    const days = high.filter((t) =>
      i === TEMP.length - 1 ? t <= from : t <= from && t > to,
    ).length;
    return { color, from, to, days };
  });
})();
const rangeOf = (t: number) => {
  const i = RANGES.findIndex((r, n) =>
    n === RANGES.length - 1 ? true : t > r.to,
  );
  return i;
};
const tempColor = (t: number) => TEMP[rangeOf(t)];
const LO = Math.min(...high);
const HI = Math.max(...high);

// ***************
// Parts
// ***************

const bg = `<rect width="${W}" height="${H}" fill="var(--bg)"/>`;
const text = (
  x: number,
  y: number,
  s: string,
  { size = 22, cls = 'b', fill = 'var(--mute)', anchor = 'start' } = {},
) =>
  `<text x="${x}" y="${y}" class="${cls}" font-size="${size}" fill="${fill}" text-anchor="${anchor}">${s}</text>`;
/** A pill with one fact; `swatch` puts a color circle before it. The page
 * sizes it to its text and places it by x: its start, end or center */
const chip = (
  x: number,
  y: number,
  label: string,
  { swatch = '', align = 'start' as 'start' | 'end' | 'center' } = {},
) =>
  `<g class="chip" data-x="${x}" data-align="${align}" transform="translate(0 ${y})"><rect class="chip-shadow" y="5" height="64" rx="32" fill="var(--shadow)"/><rect class="chip-bg" height="64" rx="32" fill="var(--card)" stroke="var(--edge)" stroke-width="1.5"/>${swatch ? `<circle class="chip-swatch" cy="32" r="15" fill="${swatch}"/>` : ''}<text class="b chip-text" y="42" font-size="27" font-weight="600" fill="var(--ink)">${label}</text></g>`;
const year = (x = M, y = M) => text(x, y, '2025', { size: 32, cls: 'h' });

/** The year's highs as one bar a day, in their gauge colors */
const yearBars = ({
  x = M,
  y = 150,
  w = W - 2 * M,
  h = 360,
  lit = (_i: number): boolean => true,
  months = true,
} = {}) => {
  const bw = w / DAYS;
  let s = '';
  high.forEach((t, i) => {
    const bh = ((t - LO + 3) / (HI - LO + 3)) * h;
    s += `<rect x="${(x + i * bw).toFixed(2)}" y="${(y + h - bh).toFixed(1)}" width="${(bw * 0.62).toFixed(2)}" height="${bh.toFixed(1)}" rx="1" fill="${tempColor(t)}" opacity="${lit(i) ? 1 : 0.25}"/>`;
  });
  if (months)
    MONTHS.split('').forEach(
      (m, i) =>
        (s += text(x + ((i + 0.5) * w) / 12, y + h + 42, m, {
          size: 20,
          anchor: 'middle',
        })),
    );
  return s;
};

/** A finished (or part-made) project, one flat row a day, oldest at the
 * bottom as it's made; rows not made yet are left as a faint outline */
const project = (
  x: number,
  y: number,
  w: number,
  h: number,
  made = DAYS,
  { radius = 0 } = {},
) => {
  const rh = h / DAYS;
  const id = `p${x}${y}${w}`;
  let s = `<defs><clipPath id="${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${radius}"/></clipPath></defs><g clip-path="url(#${id})">`;
  for (let i = 0; i < made; i++)
    s += `<rect x="${x}" y="${(y + h - (i + 1) * rh).toFixed(2)}" width="${w}" height="${(rh + 0.6).toFixed(2)}" fill="${tempColor(high[i])}"/>`;
  s += '</g>';
  if (made < DAYS)
    s += `<rect x="${x + 1}" y="${y + 1}" width="${w - 2}" height="${(h - made * rh - 2).toFixed(1)}" fill="none" stroke="var(--mute)" stroke-opacity=".45" stroke-width="2" stroke-dasharray="3 7"/>`;
  return s;
};

/** A ball of yarn, flat: its color with a few wraps of a darker and a
 * lighter shade */
let ballCount = 0;
const ball = (cx: number, cy: number, r: number, color: string, tail = 0) => {
  const dark = chroma(color).darken(0.7).hex();
  const light = chroma(color).brighten(0.6).hex();
  const id = `ball${ballCount++}`;
  let s = `<ellipse cx="${cx}" cy="${cy + r + 8}" rx="${r * 0.9}" ry="${r * 0.1}" fill="var(--shadow)"/>`;
  s += `<defs><clipPath id="${id}"><circle cx="${cx}" cy="${cy}" r="${r}"/></clipPath></defs><circle cx="${cx}" cy="${cy}" r="${r}" fill="${color}"/><g clip-path="url(#${id})" fill="none" stroke-linecap="round">`;
  const k = r / 130;
  for (let i = 0; i < 5; i++) {
    const o = (i - 2) * 44 * k;
    s += `<path d="M${cx - r} ${cy + o + 30 * k} C ${cx - 40 * k} ${cy + o - 40 * k}, ${cx + 50 * k} ${cy + o - 50 * k}, ${cx + r} ${cy + o - 20 * k}" stroke="${i % 2 ? light : dark}" stroke-width="${5 * k}" opacity=".6"/>`;
  }
  s += `</g>`;
  if (tail)
    s += `<path d="M${cx + r * 0.8} ${cy + r * 0.55} C ${cx + r * 1.2} ${cy + r * 0.85}, ${cx + r * 1.3} ${cy + r * 1.05}, ${cx + r * 1.3 + tail} ${cy + r * 1.08}" fill="none" stroke="${color}" stroke-width="${5 * k}" stroke-linecap="round"/>`;
  return s;
};

/** A gallery card: the finished project, its name and byline */
const galleryCard = (x: number, y: number, w: number) => {
  const ph = w * 0.62;
  return (
    `<rect x="${x}" y="${y + 8}" width="${w}" height="${ph + 110}" rx="24" fill="var(--shadow)"/>` +
    `<rect x="${x}" y="${y}" width="${w}" height="${ph + 110}" rx="24" fill="var(--card)" stroke="var(--edge)" stroke-width="1.5"/>` +
    `<defs><clipPath id="gc${x}"><rect x="${x}" y="${y}" width="${w}" height="${ph}" rx="24"/><rect x="${x}" y="${y + 40}" width="${w}" height="${ph - 40}"/></clipPath></defs>` +
    `<g clip-path="url(#gc${x})">${project(x, y, w, ph)}</g>` +
    text(x + 28, y + ph + 50, 'London 2025', {
      size: 30,
      cls: 'h',
      fill: 'var(--ink)',
    }) +
    text(x + 28, y + ph + 86, 'Published Jan 1', { size: 20 })
  );
};

const LUCIDE = (d: string[], x: number, y: number, size: number) =>
  `<g transform="translate(${x} ${y}) scale(${size / 24})" fill="none" stroke="var(--mute)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d.map((p) => `<path d="${p}"/>`).join('')}</g>`;

// ***************
// Plan: the year's weather
// ***************

const planABlanket = () => {
  const split = 760;
  return (
    bg +
    year() +
    yearBars({ x: M, w: split - M - 60, y: 150, h: 360 }) +
    LUCIDE(['M5 12h14', 'm12 5 7 7-7 7'], split - 32, 298, 64) +
    project(split + 40, 130, W - M - split - 40, 400, DAYS, { radius: 16 }) +
    chip(W - M, 54, `365 days · ${TEMP.length} colors`, { align: 'end' })
  );
};

const chooseRanges = () => {
  const r = RANGES[0];
  return (
    bg +
    year() +
    yearBars({ y: 160, h: 350, lit: (i) => rangeOf(high[i]) === 0 }) +
    chip(W - M, 54, `${r.from}° → ${r.to}° · ${r.days} days`, {
      swatch: r.color,
      align: 'end',
    })
  );
};

const rainSnowSunshine = () => {
  const cols = 27;
  const rows = 14;
  const x0 = M + 10;
  const y0 = 170;
  const dx = (W - 2 * M - 20) / (cols - 1);
  const dy = 27;
  const max = Math.max(...rain);
  let s = bg + year();
  rain.forEach((mm, i) => {
    const cx = x0 + Math.floor(i / rows) * dx;
    const cy = y0 + (i % rows) * dy;
    if (mm < 1)
      s += `<circle cx="${cx}" cy="${cy}" r="3" fill="var(--faint)"/>`;
    else {
      const level = mm < 4 ? 1 : mm < 10 ? 2 : 3;
      s += `<circle cx="${cx}" cy="${cy}" r="${(5 + Math.sqrt(mm / max) * 10).toFixed(1)}" fill="${RAIN[level]}"/>`;
    }
  });
  const wet = rain.filter((mm) => mm >= 1).length;
  return (
    s + chip(W - M, 54, `${wet} rainy days`, { swatch: RAIN[2], align: 'end' })
  );
};

const weatherDoesntMatch = () => {
  // A sunny July day: a thermometer in the sun reads higher
  const i = high.indexOf(Math.max(...high.slice(181, 212)));
  const theirs = Math.round(high[i]);
  const yours = theirs + 2;
  const x = M;
  const w = W - 2 * M;
  const bw = w / DAYS;
  const h = 350;
  const y = 160;
  const bar = (t: number) => ((t - LO + 3) / (HI - LO + 3)) * h;
  const bx = x + i * bw;
  return (
    bg +
    year() +
    yearBars({ x, w, y, h, lit: (n) => n === i }) +
    `<rect x="${bx - 6}" y="${(y + h - bar(yours)).toFixed(1)}" width="${(bw * 0.62 + 12).toFixed(1)}" height="${bar(yours).toFixed(1)}" rx="3" fill="none" stroke="var(--ink)" stroke-width="2" stroke-dasharray="4 5"/>` +
    chip(bx, 54, `${dateLabel(i)} · ${theirs}° here, ${yours}° yours`, {
      swatch: tempColor(high[i]),
      align: 'center',
    })
  );
};

// ***************
// Yarn: the yarn itself
// ***************

const matchYourYarn = () => {
  const target = '#9bae8d';
  const yarn = '#99ae80';
  return (
    bg +
    `<path d="M480 330 C 560 260, 640 400, 720 330" fill="none" stroke="var(--mute)" stroke-width="3" stroke-linecap="round" stroke-dasharray="1 10"/>` +
    `<circle cx="340" cy="320" r="130" fill="${target}"/>` +
    text(340, 510, target, { size: 22, anchor: 'middle' }) +
    ball(860, 320, 130, yarn, 50) +
    text(860, 520, 'Aloe Heather', { size: 22, anchor: 'middle' }) +
    chip(600, 110, '98% match', { align: 'center' })
  );
};

const myStash = () => {
  const picks = [TEMP[0], TEMP[2], TEMP[4], TEMP[7], TEMP[8], TEMP[9]];
  let s = bg;
  const r = 82;
  const gap = (W - 2 * M - 2 * r) / (picks.length - 1);
  picks.forEach((c, i) => {
    const cx = M + r + i * gap;
    const cy = 360 + (i % 2 ? 30 : -10);
    s += ball(cx, cy, r, c);
  });
  return s + chip(M, 70, `${picks.length} colorways`);
};

const yarnNeeded = () => {
  const approx = [
    'M5 15a6.5 6.5 0 0 1 7 0 6.5 6.5 0 0 0 7 0',
    'M5 9a6.5 6.5 0 0 1 7 0 6.5 6.5 0 0 0 7 0',
  ];
  return (
    bg +
    ball(380, 315, 150, TEMP[7], 60) +
    LUCIDE(approx, 640, 210, 96) +
    text(750, 300, '180 g', { size: 120, cls: 'h', fill: 'var(--ink)' }) +
    text(756, 370, '2 skeins', { size: 34 })
  );
};

// ***************
// Make: the project as it's made
// ***************

const printAndTrack = () => {
  const px = 520;
  const py = 60;
  const pw = 560;
  const ph = 510;
  const first = 205;
  const done = 212;
  const rows = 11;
  const rh = 40;
  let s =
    bg +
    `<rect x="${px}" y="${py + 8}" width="${pw}" height="${ph}" rx="10" fill="var(--shadow)"/>` +
    `<rect x="${px}" y="${py}" width="${pw}" height="${ph}" rx="10" fill="var(--card)" stroke="var(--edge)" stroke-width="1.5"/>`;
  for (let n = 0; n < rows; n++) {
    const i = first + n;
    const y = py + 46 + n * rh;
    const checked = i < done;
    s += `<rect x="${px + 40}" y="${y}" width="24" height="24" rx="5" fill="${checked ? 'var(--accent)' : 'none'}" stroke="${checked ? 'var(--accent)' : 'var(--mute)'}" stroke-width="2"/>`;
    if (checked)
      s += `<path d="M${px + 46} ${y + 12} l5 5 l9 -10" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`;
    s += text(px + 84, y + 19, dateLabel(i), { size: 20 });
    s += `<rect x="${px + 180}" y="${y + 2}" width="${pw - 220}" height="20" rx="4" fill="${tempColor(high[i])}"/>`;
  }
  return (
    s +
    text(M, 300, `Row ${done}`, { size: 96, cls: 'h', fill: 'var(--ink)' }) +
    text(M + 4, 356, `of ${DAYS} · checked off`, { size: 30 })
  );
};

const knitAlongAllYear = () => {
  const made = 266;
  const x = 560;
  const y = 60;
  const w = W - M - x;
  const h = 510;
  const edge = y + h - (made * h) / DAYS;
  return (
    bg +
    project(x, y, w, h, made) +
    `<line x1="${x - 24}" x2="${x + w + 24}" y1="${edge}" y2="${edge}" stroke="var(--ink)" stroke-width="2" stroke-dasharray="2 6" opacity=".6"/>` +
    text(M, 300, `Row ${made}`, { size: 96, cls: 'h', fill: 'var(--ink)' }) +
    text(M + 4, 356, `of ${DAYS} · ${dateLabel(made - 1)}`, { size: 30 })
  );
};

// ***************
// Share & Save: the finished project
// ***************

const publishAndShare = () =>
  bg + galleryCard(380, 60, 440) + chip(790, 90, '1.2K views');

const ravelrySync = () => {
  let s = bg + galleryCard(M + 20, 60, 400);
  const sync = [
    'M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8',
    'M3 3v5h5',
    'M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16',
    'M16 16h5v5',
  ];
  s += LUCIDE(sync, 548, 250, 64);
  const frames = [
    { x: 700, y: 110, r: -4 },
    { x: 760, y: 150, r: 3 },
    { x: 820, y: 200, r: -1 },
  ];
  frames.forEach(({ x, y, r }) => {
    s += `<g transform="rotate(${r} ${x + 150} ${y + 120})"><rect x="${x}" y="${y + 6}" width="300" height="240" rx="14" fill="var(--shadow)"/><rect x="${x}" y="${y}" width="300" height="240" rx="14" fill="var(--card)" stroke="var(--edge)" stroke-width="1.5"/>${project(x + 14, y + 14, 272, 212, DAYS, { radius: 8 })}</g>`;
  });
  return s + chip(W - M, 520, 'On Ravelry · 3 photos', { align: 'end' });
};

const moveOrBackUp = () => {
  // A laptop and a phone, both with the same project
  const laptop =
    `<rect x="${M + 40}" y="150" width="440" height="290" rx="18" fill="var(--card)" stroke="var(--edge)" stroke-width="2"/>` +
    project(M + 64, 174, 392, 242, DAYS, { radius: 8 }) +
    `<path d="M${M} 460 h 520 l -30 26 h -460 z" fill="var(--faint)"/>`;
  const phone =
    `<rect x="840" y="120" width="200" height="390" rx="34" fill="var(--card)" stroke="var(--edge)" stroke-width="2"/>` +
    project(860, 160, 160, 310, DAYS, { radius: 10 });
  return (
    bg +
    laptop +
    phone +
    `<path d="M630 315 C 680 270, 740 270, 790 315" fill="none" stroke="var(--mute)" stroke-width="3" stroke-linecap="round" stroke-dasharray="1 10"/>` +
    chip(710, 540, 'Same project, any device', { align: 'center' })
  );
};

/** Each guide's picture, by its slug in docs-index.ts */
export const ART: Record<string, () => string> = {
  'plan-a-blanket': planABlanket,
  'choose-ranges': chooseRanges,
  'rain-snow-sunshine': rainSnowSunshine,
  'weather-doesnt-match': weatherDoesntMatch,
  'match-your-yarn': matchYourYarn,
  'my-stash': myStash,
  'yarn-needed': yarnNeeded,
  'print-and-track': printAndTrack,
  'knit-along-all-year': knitAlongAllYear,
  'publish-and-share': publishAndShare,
  'ravelry-sync': ravelrySync,
  'move-or-back-up': moveOrBackUp,
};

export const ART_SIZE = { width: W, height: H };
