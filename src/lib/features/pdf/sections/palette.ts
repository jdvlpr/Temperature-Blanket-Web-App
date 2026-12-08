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

// A palette's colors as the site shows them (View › List or Grid): each a
// numbered round swatch with its yarn, its range and, if asked for, its days.
// With Fill with color, each row or card takes its color. With Space between,
// each is a card of its own; without, they meet in one block (on each page),
// with a line between them unless they're filled.

import {
  INK,
  SIZE,
  inkOn,
  measure,
  paragraph,
  range,
  rangeWidth,
  swatch,
  text,
  wrap,
  type Pdf,
  type RangeParts,
} from '../draw';
import { GRID_GAP, Flow, gridCells, lineHeight, ptToMm } from '../layout';
import type { PdfLayout } from '../options';

export type PaletteItem = {
  hex: string;
  /** Its number in the palette */
  number?: number;
  /** Its role instead, for a preview's border or accent color */
  role?: string;
  /** Its colorway name, or its hex code */
  name: string;
  /** "Brand · Yarn" */
  yarn?: string;
  /** Its hex code, when asked for and not already its name */
  hexLabel?: string;
  range?: RangeParts | { label: string };
  /** Days in its range, for each of the gauge's targets */
  days?: { label: string; count: string; percent: string }[];
  /** Yarn Needed, "180 g", once an estimate is entered: this color's share when its colorway is in other colors too */
  needs?: string;
  /** Then the colorway's total, "of 730 g", when `needs` is a share of it */
  needsOf?: string;
};

const PAD = 3;
const RADIUS = 1.8;
const SWATCH_R = 4.2;
const RANGE_SIZE = 11;
const DAY_WIDTH = 20;
/** The Yarn column beside the days: "180 g", under its label */
const NEEDS_WIDTH = 20;

const colorsFor = (item: PaletteItem, filled: boolean) =>
  filled
    ? { text: inkOn(item.hex), muted: inkOn(item.hex) }
    : { text: INK.text, muted: INK.muted };

type Block = { lines: string[]; size: number; bold?: boolean; muted?: boolean };

/** The yarn's lines (role, name, "Brand · Yarn", hex code) wrapped to a width */
function yarnBlocks(pdf: Pdf, item: PaletteItem, width: number): Block[] {
  const blocks: Block[] = [];
  if (item.role)
    blocks.push({
      lines: wrap(pdf, item.role, width, { size: SIZE.small, bold: true }),
      size: SIZE.small,
      bold: true,
      muted: true,
    });
  blocks.push({
    lines: wrap(pdf, item.name, width, { size: SIZE.body, bold: true }),
    size: SIZE.body,
    bold: true,
  });
  if (item.yarn)
    blocks.push({
      lines: wrap(pdf, item.yarn, width, { size: SIZE.small }),
      size: SIZE.small,
      muted: true,
    });
  if (item.hexLabel)
    blocks.push({
      lines: [item.hexLabel],
      size: SIZE.small,
      muted: true,
    });
  return blocks;
}

const blocksHeight = (blocks: Block[]) =>
  blocks.reduce((sum, b) => sum + lineHeight(b.size) * b.lines.length, 0);

function drawBlocks(
  pdf: Pdf,
  blocks: Block[],
  x: number,
  y: number,
  ink: { text: string; muted: string },
) {
  let top = y;
  for (const block of blocks) {
    top += paragraph(pdf, block.lines, x, top, {
      size: block.size,
      bold: block.bold,
      color: block.muted ? ink.muted : ink.text,
    });
  }
}

const isNumbers = (r: PaletteItem['range']): r is RangeParts =>
  !!r && 'from' in r;

/** A range's width, or a category's label's */
function rangeSpace(pdf: Pdf, item: PaletteItem) {
  if (!item.range) return 0;
  if (isNumbers(item.range)) return rangeWidth(pdf, item.range, RANGE_SIZE);
  return measure(pdf, item.range.label, { size: SIZE.body, bold: true });
}

function drawRange(
  pdf: Pdf,
  item: PaletteItem,
  {
    x,
    y,
    maxWidth,
    color,
    align,
  }: {
    x: number;
    y: number;
    maxWidth: number;
    color: string;
    align: 'left' | 'right';
  },
): number {
  if (!item.range) return 0;
  if (isNumbers(item.range)) {
    range(pdf, item.range, {
      x,
      y: y + ptToMm(RANGE_SIZE) * 0.8,
      size: RANGE_SIZE,
      maxWidth,
      color,
      align,
    });
    return lineHeight(RANGE_SIZE);
  }
  const lines = wrap(pdf, item.range.label, maxWidth, {
    size: SIZE.body,
    bold: true,
  });
  const left = align === 'right' ? x - maxWidth : x;
  return paragraph(pdf, lines, left, y, {
    size: SIZE.body,
    bold: true,
    color,
  });
}

function drawSwatch(
  pdf: Pdf,
  item: PaletteItem,
  cx: number,
  cy: number,
  filled: boolean,
) {
  swatch(pdf, {
    cx,
    cy,
    r: SWATCH_R,
    hex: item.hex,
    number: item.number,
    filled,
  });
}

/** A card of its own (a grid's, or a list's with Space between) */
function drawCard(
  pdf: Pdf,
  item: PaletteItem,
  rect: { x: number; y: number; width: number; height: number },
  filled: boolean,
) {
  const { doc } = pdf;
  doc.setLineWidth(0.3);
  // A pale color's card keeps an edge, so it doesn't vanish into the paper
  doc.setDrawColor(
    filled && inkOn(item.hex) === '#ffffff' ? item.hex : INK.line,
  );
  doc.setFillColor(filled ? item.hex : INK.card);
  doc.roundedRect(
    rect.x,
    rect.y,
    rect.width,
    rect.height,
    RADIUS,
    RADIUS,
    'FD',
  );
}

/**
 * Fills a row of a block, square, but taking the block's rounded corners
 * where it's the block's first or last row on the page: the fill is clipped
 * to the outline, reaching past it where the block goes on.
 */
function fillBlockRow(
  pdf: Pdf,
  rect: { x: number; y: number; width: number; height: number },
  { first, last }: { first: boolean; last: boolean },
  fill: (doc: Pdf['doc']) => void,
) {
  const { doc } = pdf;
  const reach = RADIUS * 2;
  const clipTop = first ? rect.y : rect.y - reach;
  const clipBottom = last ? rect.y + rect.height : rect.y + rect.height + reach;
  doc.saveGraphicsState();
  doc.roundedRect(
    rect.x,
    clipTop,
    rect.width,
    clipBottom - clipTop,
    RADIUS,
    RADIUS,
    null,
  );
  doc.clip();
  doc.discardPath();
  fill(doc);
  doc.restoreGraphicsState();
}

/** A block's outline, from `top` to `bottom` on this page */
function outlineBlock(
  pdf: Pdf,
  left: number,
  width: number,
  top: number,
  bottom: number,
) {
  if (bottom <= top) return;
  pdf.doc.setDrawColor(INK.line);
  pdf.doc.setLineWidth(0.3);
  pdf.doc.roundedRect(left, top, width, bottom - top, RADIUS, RADIUS, 'S');
}

/** The Yarn cell, as tall as a day's: "Yarn", "180 g", and "of 730 g" for a share (the gauge's note says it has 10% extra) */
function needsLines(needs: string, of?: string) {
  return [
    { text: 'Yarn', size: SIZE.small, bold: false, muted: true },
    { text: needs, size: SIZE.small, bold: true, muted: false },
    ...(of ? [{ text: of, size: SIZE.small, bold: false, muted: true }] : []),
  ];
}

/** One day cell: "High", "20 days", "5.5%" */
function dayLines(day: NonNullable<PaletteItem['days']>[number]) {
  return [
    { text: day.label, size: SIZE.small, bold: false, muted: true },
    { text: day.count, size: SIZE.small, bold: true, muted: false },
    { text: day.percent, size: SIZE.small, bold: false, muted: true },
  ];
}

function drawList(
  pdf: Pdf,
  flow: Flow,
  items: PaletteItem[],
  filled: boolean,
  spaced: boolean,
) {
  const { doc } = pdf;
  const { left, width } = flow.box;
  const dayCount = items[0]?.days?.length ?? 0;
  const daysWidth = dayCount * DAY_WIDTH;
  const needsWidth = items.some((item) => item.needs) ? NEEDS_WIDTH : 0;
  const rangeColumn = Math.min(
    Math.max(0, ...items.map((item) => rangeSpace(pdf, item))),
    width * 0.34,
  );
  const textX = left + PAD + SWATCH_R * 2 + 3;
  const textWidth =
    left +
    width -
    PAD -
    daysWidth -
    needsWidth -
    (rangeColumn ? rangeColumn + 4 : 0) -
    textX;
  const dayHeight = lineHeight(SIZE.small) * 3;

  let chunkTop = flow.y;
  const closeChunk = () => {
    if (!spaced) outlineBlock(pdf, left, width, chunkTop, flow.y);
  };

  // Every row measured first, so a row knows if it's the last on its page
  const rows = items.map((item) => {
    const blocks = yarnBlocks(pdf, item, textWidth);
    let rangeLines = lineHeight(RANGE_SIZE);
    if (item.range && !isNumbers(item.range))
      rangeLines =
        wrap(pdf, item.range.label, rangeColumn, {
          size: SIZE.body,
          bold: true,
        }).length * lineHeight(SIZE.body);
    const height =
      Math.max(
        SWATCH_R * 2,
        blocksHeight(blocks),
        dayCount || needsWidth ? dayHeight : 0,
        item.range ? rangeLines : 0,
      ) +
      PAD * 2;
    return { blocks, rangeLines, height };
  });
  // As Flow does: a row that won't fit starts a page, unless the page is empty
  const breaksBefore = (index: number, y: number) =>
    rows[index].height > flow.box.bottom - y && y > flow.box.top;

  items.forEach((item, index) => {
    const { blocks, rangeLines, height } = rows[index];

    if (breaksBefore(index, flow.y)) {
      closeChunk();
      flow.newPage();
      chunkTop = flow.y;
    }
    const top = flow.y;
    const ink = colorsFor(item, filled);

    if (spaced) drawCard(pdf, item, { x: left, y: top, width, height }, filled);
    else if (filled)
      // Only the list's own ends are rounded
      fillBlockRow(
        pdf,
        { x: left, y: top, width, height },
        {
          first: top === chunkTop,
          last:
            index === items.length - 1 || breaksBefore(index + 1, top + height),
        },
        (d) => {
          d.setFillColor(item.hex);
          d.rect(left, top, width, height, 'F');
        },
      );
    // A line between rows, as the site's list has
    if (!spaced && index > 0 && top > chunkTop) {
      doc.setDrawColor(INK.line);
      doc.setLineWidth(0.3);
      doc.line(left, top, left + width, top);
    }

    drawSwatch(pdf, item, left + PAD + SWATCH_R, top + height / 2, filled);
    drawBlocks(
      pdf,
      blocks,
      textX,
      top + (height - blocksHeight(blocks)) / 2,
      ink,
    );

    const rangeRight = left + width - PAD - daysWidth - needsWidth;
    if (item.range)
      drawRange(pdf, item, {
        x: rangeRight,
        y: top + (height - rangeLines) / 2,
        maxWidth: rangeColumn,
        color: ink.text,
        align: 'right',
      });

    item.days?.forEach((day, d) => {
      const x = rangeRight + 4 + d * DAY_WIDTH;
      let y = top + (height - dayHeight) / 2;
      for (const line of dayLines(day)) {
        y += paragraph(pdf, [line.text], x, y, {
          size: line.size,
          bold: line.bold,
          color: line.muted ? ink.muted : ink.text,
        });
      }
    });

    if (item.needs) {
      const x = left + width - PAD - NEEDS_WIDTH + 2;
      const lines = needsLines(item.needs, item.needsOf);
      let y = top + (height - lineHeight(SIZE.small) * lines.length) / 2;
      for (const line of lines) {
        y += paragraph(pdf, [line.text], x, y, {
          size: line.size,
          bold: line.bold,
          color: line.muted ? ink.muted : ink.text,
        });
      }
    }

    flow.y = top + height;
    if (spaced && index < items.length - 1) flow.y += GRID_GAP;
  });
  closeChunk();
}

function drawGrid(
  pdf: Pdf,
  flow: Flow,
  items: PaletteItem[],
  filled: boolean,
  spaced: boolean,
) {
  const { doc } = pdf;
  // A filled card without a number has nothing to show at the top
  const swatchSpace = (item: PaletteItem) =>
    filled && item.number === undefined ? 0 : SWATCH_R * 2 + 2.5;
  const { left, width } = flow.box;
  const cells = gridCells(left, width, spaced ? GRID_GAP : 0);
  const pad = PAD + 0.5;
  // Without space between, the rows on a page are one block
  let chunkTop = flow.y;
  const breaksBefore = (height: number, y: number) =>
    height > flow.box.bottom - y && y > flow.box.top;

  // Every row measured first, so a row knows if it's the last on its page
  const rows: ReturnType<typeof layRow>[] = [];
  for (let start = 0; start < items.length; start += cells.length)
    rows.push(layRow(items.slice(start, start + cells.length)));

  function layRow(row: PaletteItem[]) {
    const laid = row.map((item, i) => {
      const inner = cells[i].width - pad * 2;
      const blocks = yarnBlocks(pdf, item, inner);
      const rangeHeight = !item.range
        ? 0
        : isNumbers(item.range)
          ? lineHeight(RANGE_SIZE)
          : wrap(pdf, item.range.label, inner, { size: SIZE.body, bold: true })
              .length * lineHeight(SIZE.body);
      const daysHeight =
        ((item.days?.length ?? 0) + (item.needs ? 1 : 0)) *
        lineHeight(SIZE.small);
      const height =
        pad +
        swatchSpace(item) +
        blocksHeight(blocks) +
        (rangeHeight ? 2 + rangeHeight : 0) +
        (daysHeight ? 2 + daysHeight : 0) +
        pad;
      return { item, cell: cells[i], inner, blocks, rangeHeight, height };
    });
    return { laid, rowHeight: Math.max(...laid.map((l) => l.height)) };
  }

  rows.forEach(({ laid, rowHeight }, r) => {
    if (spaced) flow.ensure(rowHeight);
    else if (breaksBefore(rowHeight, flow.y)) {
      outlineBlock(pdf, left, width, chunkTop, flow.y);
      flow.newPage();
      chunkTop = flow.y;
    }
    const top = flow.y;

    if (!spaced) {
      const next = rows[r + 1];
      const last = !next || breaksBefore(next.rowHeight, top + rowHeight);
      fillBlockRow(
        pdf,
        { x: left, y: top, width, height: rowHeight },
        { first: top === chunkTop, last },
        (d) => {
          d.setFillColor(INK.card);
          d.rect(left, top, width, rowHeight, 'F');
          if (filled)
            laid.forEach(({ item, cell }) => {
              d.setFillColor(item.hex);
              d.rect(cell.x, top, cell.width, rowHeight, 'F');
            });
        },
      );
      // Unfilled, a line between cards and between rows, as the site's has
      // (and after a short last row's last card)
      if (!filled) {
        doc.setDrawColor(INK.line);
        doc.setLineWidth(0.3);
        const ends = Math.min(laid.length + 1, cells.length);
        for (let i = 1; i < ends; i++)
          doc.line(cells[i].x, top, cells[i].x, top + rowHeight);
        if (top > chunkTop) doc.line(left, top, left + width, top);
      }
    }

    for (const { item, cell, inner, blocks, rangeHeight } of laid) {
      const ink = colorsFor(item, filled);
      if (spaced)
        drawCard(
          pdf,
          item,
          { x: cell.x, y: top, width: cell.width, height: rowHeight },
          filled,
        );

      const x = cell.x + pad;
      if (swatchSpace(item))
        drawSwatch(pdf, item, x + SWATCH_R, top + pad + SWATCH_R, filled);
      let y = top + pad + swatchSpace(item);
      drawBlocks(pdf, blocks, x, y, ink);
      y += blocksHeight(blocks);

      // The range and days sit at the card's bottom, lined up across the row
      const daysHeight =
        ((item.days?.length ?? 0) + (item.needs ? 1 : 0)) *
        lineHeight(SIZE.small);
      let bottom = top + rowHeight - pad - daysHeight;
      if (item.range) {
        bottom -= rangeHeight + (daysHeight ? 2 : 0);
        drawRange(pdf, item, {
          x,
          y: Math.max(y + 2, bottom),
          maxWidth: inner,
          color: ink.text,
          align: 'left',
        });
      }
      let dayY = top + rowHeight - pad - daysHeight;
      for (const day of item.days ?? []) {
        const baseline = dayY + ptToMm(SIZE.small) * 0.8;
        text(pdf, day.label, x, baseline, {
          size: SIZE.small,
          color: ink.muted,
        });
        text(
          pdf,
          `${day.count} · ${day.percent}`,
          x + inner,
          baseline,
          { size: SIZE.small, bold: true, color: ink.text },
          'right',
        );
        dayY += lineHeight(SIZE.small);
      }
      if (item.needs) {
        const baseline = dayY + ptToMm(SIZE.small) * 0.8;
        text(pdf, 'Yarn', x, baseline, { size: SIZE.small, color: ink.muted });
        text(
          pdf,
          item.needs,
          x + inner,
          baseline,
          { size: SIZE.small, bold: true, color: ink.text },
          'right',
        );
      }
    }
    flow.y = top + rowHeight + (spaced ? GRID_GAP : 0);
  });
  if (!spaced) outlineBlock(pdf, left, width, chunkTop, flow.y);
}

export function drawPalette(
  pdf: Pdf,
  flow: Flow,
  items: PaletteItem[],
  {
    layout,
    filled,
    spaced,
  }: { layout: PdfLayout; filled: boolean; spaced: boolean },
) {
  if (!items.length) return;
  if (layout === 'grid') drawGrid(pdf, flow, items, filled, spaced);
  else drawList(pdf, flow, items, filled, spaced);
}

const STRIP_HEIGHT = 3.5;

/**
 * A palette at a glance: its colors side by side in one thin, rounded strip,
 * as the site shows a palette. No numbers; the rows or cards below have them.
 */
export function drawStrip(pdf: Pdf, flow: Flow, colors: { hex?: string }[]) {
  if (!colors.length) return;
  const { doc } = pdf;
  const { left, width } = flow.box;
  const radius = STRIP_HEIGHT / 2;
  flow.ensure(STRIP_HEIGHT);
  const top = flow.y;
  const each = width / colors.length;

  // The colors, clipped to the strip's rounded ends
  doc.saveGraphicsState();
  doc.roundedRect(left, top, width, STRIP_HEIGHT, radius, radius, null);
  doc.clip();
  doc.discardPath();
  colors.forEach((color, i) => {
    doc.setFillColor(color.hex ?? '#ffffff');
    // A hair wider, so no paper shows between colors
    doc.rect(left + each * i, top, each + 0.05, STRIP_HEIGHT, 'F');
  });
  doc.restoreGraphicsState();

  // A faint edge, so white and pale colors keep their shape
  doc.setDrawColor(INK.line);
  doc.setLineWidth(0.25);
  doc.roundedRect(left, top, width, STRIP_HEIGHT, radius, radius, 'S');
  flow.y = top + STRIP_HEIGHT;
}
