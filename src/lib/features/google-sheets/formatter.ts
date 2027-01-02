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

import { colorwayTitle } from '#lib/utils/colorway-name.js';
import { MONTHS, MOON_PHASE_NAMES } from '#lib/constants/weather-constants.js';
import { gauges } from '#lib/state/gauges-state.svelte.js';
import { locations } from '#lib/state/location-state.svelte.js';
import { weather } from '#lib/state/weather-state.svelte.js';
import { gramsTo } from '#lib/stash/amounts.js';
import { yarnNeededState } from '#lib/state/yarn-needed.svelte.js';
import { preferences } from '#lib/storage/preferences.svelte.js';
import {
  isCombined,
  partOf,
  roundUpWeight,
  YARN_MARGIN,
} from '#lib/utils/yarn-needed.js';
import { getTextColor } from '#lib/utils/color-utils.js';
import type { ExportOptions, SpreadsheetData } from './types';

const MONTH_NAMES = MONTHS.map((m) => m.name);

const DATA_LABELS: Record<
  string,
  { label: string; unitImperial: string; unitMetric: string }
> = {
  tmax: { label: 'High Temp', unitImperial: '°F', unitMetric: '°C' },
  tavg: { label: 'Avg Temp', unitImperial: '°F', unitMetric: '°C' },
  tmin: { label: 'Low Temp', unitImperial: '°F', unitMetric: '°C' },
  prcp: { label: 'Rain', unitImperial: 'in', unitMetric: 'mm' },
  snow: { label: 'Snow', unitImperial: 'in', unitMetric: 'cm' },
  dayt: { label: 'Daytime', unitImperial: 'hrs', unitMetric: 'hrs' },
  moon: { label: 'Moon Phase', unitImperial: '', unitMetric: '' },
};

function hexToRgb(hex: string): { red: number; green: number; blue: number } {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!result) return { red: 0, green: 0, blue: 0 };
  return {
    red: parseInt(result[1], 16) / 255,
    green: parseInt(result[2], 16) / 255,
    blue: parseInt(result[3], 16) / 255,
  };
}

function getSelectedDataTypes(options: ExportOptions): string[] {
  return Object.entries(options.dataToInclude)
    .filter(([, v]) => v)
    .map(([k]) => k);
}

function createWeatherGrid(
  weatherData: typeof weather.data,
  options: ExportOptions,
): (string | number | boolean | null)[][] {
  const units = preferences.value.units as 'imperial' | 'metric';
  const selectedTypes = getSelectedDataTypes(options);
  const colsPerMonth = selectedTypes.length + 2;

  // Determine the year and days in each month
  const years = weatherData.map((d) => d.date.getUTCFullYear());
  const year =
    years.length > 0 ? Math.min(...years) : new Date().getUTCFullYear();
  const daysInMonth = [
    31,
    isLeapYear(year) ? 29 : 28,
    31,
    30,
    31,
    30,
    31,
    31,
    30,
    31,
    30,
    31,
  ];

  // Build date lookup
  const dateMap = new Map<string, (typeof weatherData)[0]>();
  for (const day of weatherData) {
    const key = `${day.date.getUTCMonth()}-${day.date.getUTCDate()}`;
    dateMap.set(key, day);
  }

  const grid: (string | number | boolean | null)[][] = [];
  const maxDays = Math.max(...daysInMonth);

  // Row 1: Month headers (merged later)
  const monthRow: (string | null)[] = [];
  for (const month of MONTH_NAMES) {
    monthRow.push(month);
    for (let i = 1; i < colsPerMonth; i++) monthRow.push(null);
  }
  grid.push(monthRow);

  // Row 2: Sub-headers
  const subHeaderRow: string[] = [];
  for (let m = 0; m < 12; m++) {
    subHeaderRow.push('Day');
    for (const type of selectedTypes) {
      const info = DATA_LABELS[type];
      const unit = units === 'imperial' ? info.unitImperial : info.unitMetric;
      subHeaderRow.push(`${info.label} (${unit})`);
    }
    subHeaderRow.push('Done');
  }
  grid.push(subHeaderRow);

  // Data rows (only actual days per month)
  for (let day = 1; day <= maxDays; day++) {
    const row: (string | number | boolean | null)[] = [];
    for (let month = 0; month < 12; month++) {
      if (day <= daysInMonth[month]) {
        row.push(day);
        const dayData = dateMap.get(`${month}-${day}`);
        for (const type of selectedTypes) {
          if (dayData) {
            if (type === 'moon') {
              const moonId: unknown = dayData.moon;
              row.push(
                typeof moonId === 'number' ? MOON_PHASE_NAMES[moonId] : null,
              );
            } else {
              const measurements = dayData as unknown as Record<
                string,
                Record<string, number | null> | undefined
              >;
              const val = measurements[type]?.[units];
              row.push(val ?? null);
            }
          } else {
            row.push(null);
          }
        }
        row.push(false);
      } else {
        // Empty cells for months with fewer days
        for (let i = 0; i < colsPerMonth; i++) row.push(null);
      }
    }
    grid.push(row);
  }

  return grid;
}

function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

function createConditionalFormattingRules(
  sheetId: number,
  options: ExportOptions,
): gapi.client.sheets.Request[] {
  const requests: gapi.client.sheets.Request[] = [];
  const selectedTypes = getSelectedDataTypes(options);
  const colsPerMonth = selectedTypes.length + 2;

  // Map gauge IDs to data types.
  // This helps identify which columns in the monthly block are relevant for a gauge.
  const gaugeToTypes: Record<string, string[]> = {
    temp: ['tmax', 'tavg', 'tmin'],
    prcp: ['prcp'],
    snow: ['snow'],
    dayt: ['dayt'],
    moon: ['moon'],
  };

  // Rules go in the order they're made, so for any cell the first range in
  // the gauge's list that matches gives its color, as on the preview
  let ruleIndex = 0;

  for (const gauge of gauges.allCreated) {
    const applyKey = gauge.id as keyof typeof options.gaugesToApply;
    if (!options.gaugesToApply[applyKey]) continue;
    if (!gauge.ranges || !gauge.colors) continue;

    const relevantTypes = gaugeToTypes[gauge.id] || [];
    // Identify indices of relevant columns within a monthly block (0-based from data start)
    const typeIndices = selectedTypes
      .map((t, i) => (relevantTypes.includes(t) ? i : -1))
      .filter((i) => i >= 0);

    if (typeIndices.length === 0) continue;

    const includeFrom = gauge.rangeOptions?.includeFromValue ?? true;
    const includeTo = gauge.rangeOptions?.includeToValue ?? false;
    const direction = gauge.rangeOptions?.direction ?? 'low-to-high';

    for (let rangeIdx = 0; rangeIdx < gauge.ranges.length; rangeIdx++) {
      const range = gauge.ranges[rangeIdx];
      const color = gauge.colors[rangeIdx];
      if (!color?.hex || !('from' in range) || !('to' in range)) continue;

      const rgb = hexToRgb(color.hex);
      const textColor = getTextColor(color.hex);
      const textRgb = hexToRgb(textColor === 'white' ? '#ffffff' : '#000000');

      const from = range.from as number;
      const to = range.to as number;

      // Apply to each month's relevant columns
      for (let month = 0; month < 12; month++) {
        for (const typeIdx of typeIndices) {
          const colIndex = month * colsPerMonth + 1 + typeIdx; // 0-indexed column index
          // Convert column index to A1 notation column letter (e.g., 0->A, 1->B)
          // Since we might go beyond Z, we need proper conversion or just rely on the API applying it to the range.
          const colLetter = getColumnLetter(colIndex); // Helper we need to add
          const startCell = `${colLetter}3`; // Data starts at row 3 (index 2)

          let conditionFormula: string;
          if (direction === 'high-to-low') {
            const lowCheck = includeTo
              ? `${startCell}>=${to}`
              : `${startCell}>${to}`;
            const highCheck = includeFrom
              ? `${startCell}<=${from}`
              : `${startCell}<${from}`;
            conditionFormula = `=AND(ISNUMBER(${startCell}), ${lowCheck}, ${highCheck})`;
          } else {
            const lowCheck = includeFrom
              ? `${startCell}>=${from}`
              : `${startCell}>${from}`;
            const highCheck = includeTo
              ? `${startCell}<=${to}`
              : `${startCell}<${to}`;
            conditionFormula = `=AND(ISNUMBER(${startCell}), ${lowCheck}, ${highCheck})`;
          }

          requests.push({
            addConditionalFormatRule: {
              rule: {
                ranges: [
                  {
                    sheetId,
                    startRowIndex: 2,
                    endRowIndex: 33, // Updated to only cover max days if needed, but 33 covers 31 days safely
                    startColumnIndex: colIndex,
                    endColumnIndex: colIndex + 1,
                  },
                ],
                booleanRule: {
                  condition: {
                    type: 'CUSTOM_FORMULA',
                    values: [{ userEnteredValue: conditionFormula }],
                  },
                  format: {
                    backgroundColor: rgb,
                    textFormat: { foregroundColor: textRgb },
                  },
                },
              },
              index: ruleIndex++,
            },
          });
        }
      }
    }
  }

  return requests;
}

function getColumnLetter(colIndex: number): string {
  let temp,
    letter = '';
  while (colIndex >= 0) {
    temp = colIndex % 26;
    letter = String.fromCharCode(temp + 65) + letter;
    colIndex = Math.floor(colIndex / 26) - 1;
  }
  return letter;
}

function createMergeRequests(
  sheetId: number,
  options: ExportOptions,
): gapi.client.sheets.Request[] {
  const selectedTypes = getSelectedDataTypes(options);
  const colsPerMonth = selectedTypes.length + 2;
  const requests: gapi.client.sheets.Request[] = [];

  for (let month = 0; month < 12; month++) {
    const startCol = month * colsPerMonth;
    requests.push({
      mergeCells: {
        range: {
          sheetId,
          startRowIndex: 0,
          endRowIndex: 1,
          startColumnIndex: startCol,
          endColumnIndex: startCol + colsPerMonth,
        },
        mergeType: 'MERGE_ALL',
      },
    });
  }

  return requests;
}

function createCheckboxRequests(
  sheetId: number,
  options: ExportOptions,
): gapi.client.sheets.Request[] {
  const selectedTypes = getSelectedDataTypes(options);
  const colsPerMonth = selectedTypes.length + 2;
  const requests: gapi.client.sheets.Request[] = [];

  for (let month = 0; month < 12; month++) {
    const col = month * colsPerMonth + colsPerMonth - 1; // Last column of month
    requests.push({
      repeatCell: {
        range: {
          sheetId,
          startRowIndex: 2,
          endRowIndex: 33,
          startColumnIndex: col,
          endColumnIndex: col + 1,
        },
        cell: { dataValidation: { condition: { type: 'BOOLEAN' } } },
        fields: 'dataValidation',
      },
    });
  }

  return requests;
}

// Helper to get all column letters in 'Weather Data' that correspond to valid data
function getWeatherDataColumnLetters(
  options: ExportOptions,
  targetType: string,
): string[] {
  const selectedTypes = getSelectedDataTypes(options);
  const colsPerMonth = selectedTypes.length + 2;
  const colIndexInMonth = selectedTypes.indexOf(targetType);

  if (colIndexInMonth === -1) return [];

  const letters: string[] = [];
  for (let month = 0; month < 12; month++) {
    // Month start col + 1 (Day col) + type offset
    const colIdx = month * colsPerMonth + 1 + colIndexInMonth;
    letters.push(getColumnLetter(colIdx));
  }
  return letters;
}

/** Columns before the day counts: From, To, Color, Yarn Info, and Yarn Needed when on */
const infoColumns = (options: ExportOptions) =>
  options.includeYarnNeeded ? 5 : 4;

/** A weight as a plain number in the person's weight unit (180, 6.4), rounded up as the site shows it */
function yarnNumber(grams: number): number {
  const unit = yarnNeededState.weightUnit;
  const value = gramsTo(roundUpWeight(grams, yarnNeededState.yarnUnits), unit);
  return unit === 'oz' ? Math.round(value * 10) / 10 : Math.round(value);
}

/**
 * A color's Yarn Needed as a plain number, or '' without one: its colorway's
 * total, or this color's share when the colorway is in other colors too (as the
 * gauge shows it; the Yarn Info cell then says the total)
 */
function yarnNeededCell(
  color: (typeof gauges.allCreated)[0]['colors'][number] | undefined,
  gaugeId: string,
  index: number,
): number | string {
  const line = color ? yarnNeededState.lineFor(color) : undefined;
  if (!line) return '';
  return yarnNumber(
    isCombined(line)
      ? (partOf(line, gaugeId, index)?.padded ?? 0)
      : line.padded,
  );
}

/** "(of 730 g in all)" for a color whose figure is a share of its colorway's, else '' */
function yarnNeededOf(
  color: (typeof gauges.allCreated)[0]['colors'][number] | undefined,
): string {
  const line = color ? yarnNeededState.lineFor(color) : undefined;
  if (!line || !isCombined(line)) return '';
  return `(Yarn needed: of ${yarnNumber(line.padded)} ${yarnNeededState.weightUnit} in all)`;
}

function createGaugeLegendData(
  gauge: (typeof gauges.allCreated)[0],
  options: ExportOptions,
): (string | number | boolean)[][] {
  if (!gauge.ranges || !gauge.colors) return [];

  const includeFrom = gauge.rangeOptions?.includeFromValue ?? true;
  const includeTo = gauge.rangeOptions?.includeToValue ?? false;
  const direction = gauge.rangeOptions?.direction ?? 'low-to-high';

  // Determine which data types this gauge applies to
  const gaugeToTypes: Record<string, string[]> = {
    temp: ['tmax', 'tavg', 'tmin'],
    prcp: ['prcp'],
    snow: ['snow'],
    dayt: ['dayt'],
    moon: ['moon'],
  };
  const possibleTypes = gaugeToTypes[gauge.id] || [];
  // Filter by what's actually selected in options
  const selectedTypesInOrder = getSelectedDataTypes(options);
  const applicableTypes = possibleTypes.filter((t) =>
    selectedTypesInOrder.includes(t),
  );

  const rows: (string | number | boolean)[][] = [];

  // Row 1: From | To | Color | Yarn Info | Day Count\nLabel | Percentage\nLabel

  const headerRow = [
    `From\n(${includeFrom ? 'included' : 'not included'})`,
    `To\n(${includeTo ? 'included' : 'not included'})`,
    'Color\n(Hex)',
    'Yarn Info',
  ];
  if (options.includeYarnNeeded) {
    headerRow.push(
      `Yarn Needed (${yarnNeededState.weightUnit})\nincl. ${Math.round(YARN_MARGIN * 100)}% extra`,
    );
  }

  if (options.includeDayCounts && applicableTypes.length > 0) {
    // Add Day Count headers
    for (const t of applicableTypes) {
      const info = DATA_LABELS[t];
      headerRow.push(
        `Day Count\n${info.label} (${preferences.value.units === 'imperial' ? info.unitImperial : info.unitMetric})`,
      );
    }
    // Add Percentage headers
    for (const t of applicableTypes) {
      const info = DATA_LABELS[t];
      headerRow.push(
        `Percentage\n${info.label} (${preferences.value.units === 'imperial' ? info.unitImperial : info.unitMetric})`,
      );
    }
  }

  rows.push(headerRow);

  // 2. Build Data Rows
  for (let i = 0; i < gauge.ranges.length; i++) {
    const range = gauge.ranges[i];
    const color = gauge.colors[i];
    const yarnInfo = [
      color?.brandName && color?.yarnName
        ? `${color.brandName} - ${color.yarnName}\n${colorwayTitle(color)}`
        : colorwayTitle(color),
      options.includeYarnNeeded ? yarnNeededOf(color) : '',
    ]
      .filter(Boolean)
      .join('\n');

    const rangeFrom =
      'from' in range && range.from !== undefined ? range.from : '';
    const rangeTo = 'to' in range && range.to !== undefined ? range.to : '';

    // Legend Row (Start | End | Hex | Info)
    const row: (string | number | boolean)[] = [
      rangeFrom,
      rangeTo,
      color?.hex || '',
      yarnInfo,
    ];
    if (options.includeYarnNeeded) row.push(yarnNeededCell(color, gauge.id, i));

    if (options.includeDayCounts && applicableTypes.length > 0) {
      // Day Counts
      for (const type of applicableTypes) {
        // Formula: =COUNTIFS('Weather Data'!B:B, ">=Start", 'Weather Data'!B:B, "<End") + ... for each month

        const letters = getWeatherDataColumnLetters(options, type);
        const parts: string[] = [];

        for (const letCol of letters) {
          // Check based on range settings
          const rowIdx = i + 2;
          const refFrom = `$A${rowIdx}`;
          const refTo = `$B${rowIdx}`;

          let criteriaLower: string;
          let criteriaUpper: string;

          if (direction === 'high-to-low') {
            // From 39 To 36. Include From(Yes), Include To(No) -> >36 AND <=39
            // From is High, To is Low.
            const opLow = includeTo ? '>=' : '>';
            const opHigh = includeFrom ? '<=' : '<';
            criteriaLower = `"${opLow}"&${refTo}`; // Check against lower bound (To value)
            criteriaUpper = `"${opHigh}"&${refFrom}`; // Check against upper bound (From value)
          } else {
            // Low to High. From 10 To 20. Include From(Yes), Include To(No) -> >=10 AND <20
            const opLow = includeFrom ? '>=' : '>';
            const opHigh = includeTo ? '<=' : '<';
            criteriaLower = `"${opLow}"&${refFrom}`;
            criteriaUpper = `"${opHigh}"&${refTo}`;
          }

          parts.push(
            `COUNTIFS('Weather Data'!${letCol}:${letCol}, ${criteriaLower}, 'Weather Data'!${letCol}:${letCol}, ${criteriaUpper})`,
          );
        }

        const finalFormula = '=' + parts.join('+');
        row.push(finalFormula);
      }

      const totalDays = weather.data.length;

      for (let k = 0; k < applicableTypes.length; k++) {
        const colIdxOfCount = infoColumns(options) + k;
        const letter = getColumnLetter(colIdxOfCount);
        const rowIdx = i + 2;
        // Formula: =E2 / 365
        row.push(`=${letter}${rowIdx}/${totalDays}`);
      }
    }

    rows.push(row);
  }

  // Add instructional note at the bottom
  rows.push([]); // Empty row
  rows.push([]); // Empty row
  rows.push([
    "NOTE: If you change the hex color or range values above, you'll need to also update the Conditional Formatting rules in order for changes to take effect; Go to the Weather Data sheet, select a colored cell, then from the menu select Format > Conditional Formatting and update the color rules.",
  ]);

  return rows;
}

// Helper to get applicable types count for layout calculations
function getApplicableTypesCount(
  gauge: (typeof gauges.allCreated)[0],
  options: ExportOptions,
): number {
  if (!options.includeDayCounts) return 0;
  const gaugeToTypes: Record<string, string[]> = {
    temp: ['tmax', 'tavg', 'tmin'],
    prcp: ['prcp'],
    snow: ['snow'],
    dayt: ['dayt'],
    moon: ['moon'],
  };
  const possibleTypes = gaugeToTypes[gauge.id] || [];
  const selectedTypesInOrder = getSelectedDataTypes(options);
  const applicableTypes = possibleTypes.filter((t) =>
    selectedTypesInOrder.includes(t),
  );
  return applicableTypes.length;
}

function createLegendColorRequests(
  sheetId: number,
  gauge: (typeof gauges.allCreated)[0],
  _options: ExportOptions,
): gapi.client.sheets.Request[] {
  if (!gauge.colors) return [];
  const requests: gapi.client.sheets.Request[] = [];
  const headerRows = 1;

  for (let i = 0; i < gauge.colors.length; i++) {
    const color = gauge.colors[i];
    if (!color?.hex) continue;

    const rgb = hexToRgb(color.hex);
    const textColor = getTextColor(color.hex);
    const textRgb = hexToRgb(textColor === 'white' ? '#ffffff' : '#000000');

    requests.push({
      repeatCell: {
        range: {
          sheetId,
          startRowIndex: i + headerRows, // Data starts after headers
          endRowIndex: i + headerRows + 1,
          startColumnIndex: 2,
          endColumnIndex: 3,
        },
        cell: {
          userEnteredFormat: {
            backgroundColor: rgb,
            textFormat: { foregroundColor: textRgb },
          },
        },
        fields:
          'userEnteredFormat.backgroundColor,userEnteredFormat.textFormat.foregroundColor',
      },
    });
  }

  return requests;
}

function createPercentageFormatRequests(
  sheetId: number,
  gauge: (typeof gauges.allCreated)[0],
  options: ExportOptions,
): gapi.client.sheets.Request[] {
  // New helper for percentage formatting
  const requests: gapi.client.sheets.Request[] = [];
  const count = getApplicableTypesCount(gauge, options);
  if (count === 0) return requests;

  const headerRows = 1;
  const startCol = infoColumns(options) + count; // After the info columns + DayCount cols (count)

  // Apply percentage format to the Percentage columns for all data rows
  if (gauge.ranges && gauge.ranges.length > 0) {
    requests.push({
      repeatCell: {
        range: {
          sheetId,
          startRowIndex: headerRows,
          endRowIndex: headerRows + gauge.ranges.length,
          startColumnIndex: startCol,
          endColumnIndex: startCol + count,
        },
        cell: {
          userEnteredFormat: {
            numberFormat: { type: 'PERCENT', pattern: '0.00%' },
          },
        },
        fields: 'userEnteredFormat.numberFormat',
      },
    });
  }
  return requests;
}

function createLegendMergeRequests(
  sheetId: number,
  options: ExportOptions,
  gauge: (typeof gauges.allCreated)[0],
): gapi.client.sheets.Request[] {
  // New helper for merging legend headers
  const requests: gapi.client.sheets.Request[] = [];
  if (!options.includeDayCounts) return requests;

  // Determine applicable types count
  const gaugeToTypes: Record<string, string[]> = {
    temp: ['tmax', 'tavg', 'tmin'],
    prcp: ['prcp'],
    snow: ['snow'],
    dayt: ['dayt'],
    moon: ['moon'],
  };
  const possibleTypes = gaugeToTypes[gauge.id] || [];
  const selectedTypesInOrder = getSelectedDataTypes(options);
  const applicableTypes = possibleTypes.filter((t) =>
    selectedTypesInOrder.includes(t),
  );
  const count = applicableTypes.length;

  const totalLegendCols = infoColumns(options) + 2 * count;

  // Header Row Formatting (Bold + Wrap + Alignment)
  requests.push({
    repeatCell: {
      range: {
        sheetId,
        startRowIndex: 0,
        endRowIndex: 1,
        startColumnIndex: 0,
        endColumnIndex: totalLegendCols,
      },
      cell: {
        userEnteredFormat: {
          textFormat: { bold: true },
          wrapStrategy: 'WRAP',
          verticalAlignment: 'MIDDLE',
          horizontalAlignment: 'CENTER',
        },
      },
      fields:
        'userEnteredFormat.textFormat.bold,userEnteredFormat.wrapStrategy,userEnteredFormat.verticalAlignment,userEnteredFormat.horizontalAlignment',
    },
  });

  if (count >= 0) {
    // Merge for Note row
    // The note is at: Header Rows (1) + Gauge Ranges Count + 2 empty rows + 1 note row (0-indexed).
    // Row Index = 1 + (gauge.ranges?.length || 0) + 2.
    const headerRows = 1;
    const noteRowIdx = headerRows + (gauge.ranges?.length || 0) + 2;

    requests.push({
      mergeCells: {
        range: {
          sheetId,
          startRowIndex: noteRowIdx,
          endRowIndex: noteRowIdx + 1,
          startColumnIndex: 0,
          endColumnIndex: totalLegendCols > 4 ? totalLegendCols : 4, // Merge at least 4 cols
        },
        mergeType: 'MERGE_ALL',
      },
    });
    // Set Wrap Strategy for Note
    requests.push({
      repeatCell: {
        range: {
          sheetId,
          startRowIndex: noteRowIdx,
          endRowIndex: noteRowIdx + 1,
          startColumnIndex: 0,
          endColumnIndex: 1,
        },
        cell: {
          userEnteredFormat: { wrapStrategy: 'WRAP' },
        },
        fields: 'userEnteredFormat.wrapStrategy',
      },
    });
  }
  return requests;
}

function createResizeRequests(
  sheetId: number,
  gauge: (typeof gauges.allCreated)[0],
  options: ExportOptions,
): gapi.client.sheets.Request[] {
  const count = getApplicableTypesCount(gauge, options);
  // Columns: 0(Start), 1(End), 2(Color), 3(Info), ...
  // Auto-resize all columns used
  const totalCols =
    infoColumns(options) + (options.includeDayCounts ? 2 * count : 0);
  return [
    {
      autoResizeDimensions: {
        dimensions: {
          sheetId,
          dimension: 'COLUMNS',
          startIndex: 0,
          endIndex: totalCols,
        },
      },
    },
  ];
}

// Under the weather grid (headers + 31 days = rows 0–32), after a blank row.
// Below it, so no row the formatting, checkboxes and counts point at moves.
const LINK_LABEL_ROW = 34;
const LINK_ROW = LINK_LABEL_ROW + 1;

function createProjectLinkRequests(
  sheetId: number,
  link: string,
): gapi.client.sheets.Request[] {
  return [
    {
      repeatCell: {
        range: {
          sheetId,
          startRowIndex: LINK_LABEL_ROW,
          endRowIndex: LINK_LABEL_ROW + 1,
          startColumnIndex: 0,
          endColumnIndex: 1,
        },
        cell: { userEnteredFormat: { textFormat: { bold: true } } },
        fields: 'userEnteredFormat.textFormat.bold',
      },
    },
    {
      repeatCell: {
        range: {
          sheetId,
          startRowIndex: LINK_ROW,
          endRowIndex: LINK_ROW + 1,
          startColumnIndex: 0,
          endColumnIndex: 1,
        },
        cell: { userEnteredFormat: { textFormat: { link: { uri: link } } } },
        fields: 'userEnteredFormat.textFormat.link',
      },
    },
  ];
}

/** `projectLink`, when there is one, goes under the weather so the project can be opened again from the sheet */
export function buildSpreadsheetData(
  options: ExportOptions,
  projectLink = '',
): SpreadsheetData {
  const projectName = locations.projectFilename
    ? `Temperature Blanket: ${locations.projectFilename}`
    : 'Temperature Blanket';
  const sheets: gapi.client.sheets.Sheet[] = [];
  const requests: gapi.client.sheets.Request[] = [];
  const values: gapi.client.sheets.ValueRange[] = [];
  const linkRequests: gapi.client.sheets.Request[] = [];

  const selectedTypes = getSelectedDataTypes(options);
  const colsPerMonth = selectedTypes.length + 2; // Day + data columns + Done
  const totalColumns = 12 * colsPerMonth;

  let sheetIndex = 0;

  // Weather Data sheet with enough columns
  sheets.push({
    properties: {
      sheetId: sheetIndex,
      title: 'Weather Data',
      gridProperties: {
        columnCount: totalColumns,
        rowCount: projectLink ? LINK_ROW + 1 : 34,
      },
    },
  });
  const grid = createWeatherGrid(weather.data, options);
  values.push({ range: "'Weather Data'!A1", values: grid });
  if (projectLink) {
    // The full address as text, so it can be copied even where a click can't open it
    values.push({
      range: `'Weather Data'!A${LINK_LABEL_ROW + 1}`,
      values: [
        ['Open this project in Temperature Blanket with this link:'],
        [projectLink],
      ],
    });
    linkRequests.push(...createProjectLinkRequests(sheetIndex, projectLink));
  }

  requests.push(...createMergeRequests(sheetIndex, options));
  requests.push(...createCheckboxRequests(sheetIndex, options));
  requests.push(...createConditionalFormattingRules(sheetIndex, options));

  sheetIndex++;

  // Gauge Legend sheets
  for (const gauge of gauges.allCreated) {
    const applyKey = gauge.id as keyof typeof options.gaugesToApply;
    if (!options.gaugesToApply[applyKey]) continue;

    const title = gauge.label || `${gauge.id} Gauge`;
    sheets.push({ properties: { sheetId: sheetIndex, title } });

    const legendData = createGaugeLegendData(gauge, options);
    values.push({ range: `'${title}'!A1`, values: legendData });

    requests.push(...createLegendColorRequests(sheetIndex, gauge, options));
    requests.push(...createLegendMergeRequests(sheetIndex, options, gauge));
    requests.push(
      ...createPercentageFormatRequests(sheetIndex, gauge, options),
    ); // Apply percentage format
    requests.push(...createResizeRequests(sheetIndex, gauge, options)); // Auto resize columns
    sheetIndex++;
  }

  return { title: projectName, sheets, requests, values, linkRequests };
}
