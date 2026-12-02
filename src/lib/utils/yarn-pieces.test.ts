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

import { describe, expect, it } from 'vitest';
import {
  equalPieces,
  hexagonPieces,
  hexagonRoundPieces,
  polygonArea,
  runPieces,
  splitRoundPieces,
  squareRoundPieces,
  squareRoundSize,
  starPieces,
} from './yarn-pieces';

describe('equalPieces', () => {
  it('is one piece per cell, lowercase, leaving out extras and cells with no color', () => {
    expect(
      equalPieces([
        { dayIndex: 0, color: '#FF0000' },
        { dayIndex: 1, color: '#00ff00', counts: false },
        { dayIndex: 2, color: undefined },
      ]),
    ).toEqual([{ dayIndex: 0, hex: '#ff0000', size: 1 }]);
  });
});

describe('polygonArea', () => {
  it('is a square’s area and a triangle’s', () => {
    expect(polygonArea('0,0 10,0 10,10 0,10')).toBe(100);
    expect(polygonArea('0,0 4,0 0,3')).toBe(6);
  });
});

describe('starPieces', () => {
  it('weights each band by its area in stitches², leaving out padding', () => {
    const pieces = starPieces(
      [
        {
          points: '0,0 10,0 10,10 0,10',
          color: '#aaa',
          isWeather: true,
          dayIndex: 0,
        },
        {
          points: '0,0 20,0 20,10 0,10',
          color: '#bbb',
          isWeather: true,
          dayIndex: 1,
        },
        {
          points: '0,0 20,0 20,10 0,10',
          color: '#ccc',
          isWeather: false,
          dayIndex: -1,
        },
      ],
      10,
    );
    expect(pieces).toEqual([
      { dayIndex: 0, hex: '#aaa', size: 1 },
      { dayIndex: 1, hex: '#bbb', size: 2 },
    ]);
  });
});

describe('square rounds', () => {
  it('count the stitches a round adds: 1, 8, 16, 24', () => {
    expect([10, 30, 50, 70].map((width) => squareRoundSize(width, 10))).toEqual(
      [1, 8, 16, 24],
    );
  });

  it('leave out filler rounds', () => {
    expect(
      squareRoundPieces(
        [
          { width: 10, isWeather: true, dayIndex: 0, color: '#aaa' },
          { width: 30, isWeather: false, dayIndex: 1, color: '#bbb' },
        ],
        10,
      ),
    ).toEqual([{ dayIndex: 0, hex: '#aaa', size: 1 }]);
  });

  it('split a round between its halves', () => {
    expect(
      splitRoundPieces(
        [{ width: 30, isWeather: true, dayIndex: 3, colors: ['#aaa', '#bbb'] }],
        10,
      ),
    ).toEqual([
      { dayIndex: 3, hex: '#aaa', size: 4 },
      { dayIndex: 3, hex: '#bbb', size: 4 },
    ]);
  });
});

describe('hexagons', () => {
  it('weights each round of a hexagon by its ring, center first', () => {
    expect(
      hexagonPieces([
        {
          isWeatherHexagon: true,
          dayIndex: 2,
          colors: ['#aaa', '#bbb', '#aaa'],
        },
        { isWeatherHexagon: false, dayIndex: 3, colors: ['#ccc'] },
      ]),
    ).toEqual([
      { dayIndex: 2, hex: '#aaa', size: 1 },
      { dayIndex: 2, hex: '#bbb', size: 3 },
      { dayIndex: 2, hex: '#aaa', size: 5 },
    ]);
  });

  it('weights hexagon rounds by their size', () => {
    expect(
      hexagonRoundPieces([
        { size: 6, isWeather: true, dayIndex: 0, color: '#aaa' },
        { size: 18, isWeather: false, dayIndex: 1, color: '#bbb' },
      ]),
    ).toEqual([{ dayIndex: 0, hex: '#aaa', size: 6 }]);
  });
});

describe('runPieces', () => {
  it('is the width in stitches, leaving out extras and runs with no width', () => {
    expect(
      runPieces(
        [
          { width: 3000, color: '#aaa', dayIndex: 0 },
          { width: 1000, color: '#bbb', dayIndex: 0, counts: false },
          { width: undefined, color: '#ccc', dayIndex: 1 },
        ],
        10,
      ),
    ).toEqual([{ dayIndex: 0, hex: '#aaa', size: 300 }]);
  });
});
