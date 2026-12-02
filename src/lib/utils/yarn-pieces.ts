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

// The pieces each design draws, for Yarn Needed (see yarn-needed.ts): from the
// sections its preview builds, one piece for each stitch run, cell, round or
// band, with a size that says how much yarn it takes next to the others.
// Extras (border, joining, accent, filler and padding rounds or squares) are
// left out: the estimate is for the days' own yarn. Each design's state class
// has a `yarnPieces` getter that calls one of these.

import type { YarnPiece } from '#lib/utils/yarn-needed.js';

const piece = (
  dayIndex: number,
  color: string | undefined,
  size: number,
): YarnPiece[] =>
  color && size > 0 ? [{ dayIndex, hex: color.toLowerCase(), size }] : [];

/**
 * A stitch, or a cell of a square: equal pieces, one each. Calendar, Squares
 * (cells of a square, `isWeatherSquare`), Chevrons (a band per day and target),
 * Corner to Corner (a cell per stitch), Continuous Square (a stitch each).
 */
export function equalPieces(
  cells: {
    dayIndex: number;
    color: string | undefined;
    /** Left out when false */
    counts?: boolean;
  }[],
): YarnPiece[] {
  return cells.flatMap((cell) =>
    cell.counts === false ? [] : piece(cell.dayIndex, cell.color, 1),
  );
}

/** A polygon's area from its `x,y x,y …` points (the shoelace formula) */
export function polygonArea(points: string): number {
  const xy = points
    .trim()
    .split(/\s+/)
    .map((pair) => pair.split(',').map(Number));
  let sum = 0;
  xy.forEach(([x, y], i) => {
    const [nx, ny] = xy[(i + 1) % xy.length];
    sum += x * ny - nx * y;
  });
  return Math.abs(sum) / 2;
}

/** The 12-Point Star: each band's area (the bands grow outward), in stitches² */
export function starPieces(
  bands: {
    points: string;
    color: string;
    isWeather: boolean;
    dayIndex: number;
  }[],
  stitchSize: number,
): YarnPiece[] {
  return bands.flatMap((band) =>
    band.isWeather
      ? piece(
          band.dayIndex,
          band.color,
          polygonArea(band.points) / stitchSize ** 2,
        )
      : [],
  );
}

/**
 * A round of a square motif that's `width` across, in stitches of `stitchSize`:
 * the ring it adds, the stitches of a square's round (1, 8, 16, 24 …)
 */
export function squareRoundSize(width: number, stitchSize: number): number {
  const outer = width / stitchSize;
  const inner = Math.max(outer - 2, 0);
  return outer ** 2 - inner ** 2;
}

/** Square Rounds and Month Squares: a round a day, bigger each time */
export function squareRoundPieces(
  rounds: {
    width: number;
    isWeather: boolean;
    dayIndex: number;
    color: string | undefined;
  }[],
  stitchSize: number,
): YarnPiece[] {
  return rounds.flatMap((round) =>
    round.isWeather
      ? piece(
          round.dayIndex,
          round.color,
          squareRoundSize(round.width, stitchSize),
        )
      : [],
  );
}

/** Split Month Squares: a round with its two halves, each half its ring */
export function splitRoundPieces(
  rounds: {
    width: number;
    isWeather: boolean;
    dayIndex: number;
    colors: (string | undefined)[];
  }[],
  stitchSize: number,
): YarnPiece[] {
  return rounds.flatMap((round) =>
    round.isWeather
      ? round.colors.flatMap((color) =>
          piece(
            round.dayIndex,
            color,
            squareRoundSize(round.width, stitchSize) / round.colors.length,
          ),
        )
      : [],
  );
}

/** Hexagon Rounds: a hexagon's outline grows with its radius */
export function hexagonRoundPieces(
  rounds: {
    size: number;
    isWeather: boolean;
    dayIndex: number;
    color: string | undefined;
  }[],
): YarnPiece[] {
  return rounds.flatMap((round) =>
    round.isWeather ? piece(round.dayIndex, round.color, round.size) : [],
  );
}

/**
 * Hexagons: a day's hexagon is rounds from the center out, round k drawn as the
 * ring between hexagons k and k + 1 times the first's radius, an area of 2k + 1
 */
export function hexagonPieces(
  hexagons: { isWeatherHexagon: boolean; dayIndex: number; colors: string[] }[],
): YarnPiece[] {
  return hexagons.flatMap((hexagon) =>
    hexagon.isWeatherHexagon
      ? hexagon.colors.flatMap((color, round) =>
          piece(hexagon.dayIndex, color, 2 * round + 1),
        )
      : [],
  );
}

/** Stitch runs of a given width (in drawing units) next to each other: Rows, Month Rows, Daytime Rows */
export function runPieces(
  runs: {
    width: number | undefined;
    color: string | undefined;
    dayIndex: number;
    /** Left out when false */
    counts?: boolean;
  }[],
  stitchSize: number,
): YarnPiece[] {
  return runs.flatMap((run) =>
    run.counts === false
      ? []
      : piece(run.dayIndex, run.color, (run.width ?? 0) / stitchSize),
  );
}
