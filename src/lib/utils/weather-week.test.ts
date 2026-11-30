import type { WeatherDay } from '#lib/types/weather-types.js';
import { summarizeWeek } from '#lib/utils/weather-week.js';
import { describe, expect, it } from 'vitest';

type Values = Partial<
  Record<'tmax' | 'tavg' | 'tmin' | 'prcp' | 'snow' | 'dayt', number | null>
>;

// Imperial values only; metric is left empty so each test reads one unit
const day = (date: string, values: Values = {}): WeatherDay => {
  const v = (n: number | null | undefined) => ({
    metric: null,
    imperial: n ?? null,
  });
  return {
    location: 0,
    date: new Date(`${date}T00:00:00Z`),
    tmax: v(values.tmax),
    tavg: v(values.tavg),
    tmin: v(values.tmin),
    prcp: v(values.prcp),
    snow: v(values.snow),
    dayt: v(values.dayt),
    moon: null,
  };
};

const empty = (date: string) => day(date, { dayt: 9.7 });

describe('summarizeWeek', () => {
  it('averages only the days that have data (a week saved after its first day)', () => {
    // Champaign, the week of 2026-11-19, saved when only its first day was in:
    // it showed High 67.28, Average 7.9 (55.31 / 7), Low 43.34
    const week = summarizeWeek(
      [
        day('2026-11-19', { tmax: 67.28, tavg: 55.31, tmin: 43.34, prcp: 0 }),
        empty('2026-11-20'),
        empty('2026-11-21'),
        empty('2026-11-22'),
        empty('2026-11-23'),
        empty('2026-11-24'),
        empty('2026-11-25'),
      ],
      true,
    );
    expect(week.tmax.imperial).toBe(67.28);
    expect(week.tavg.imperial).toBe(55.31);
    expect(week.tmin.imperial).toBe(43.34);
    expect(week.prcp.imperial).toBe(0);
  });

  it('keeps the average between the low and the high for a partial week', () => {
    const week = summarizeWeek(
      [
        day('2026-11-26', { tmax: 42.44, tavg: 39.56, tmin: 36.68 }),
        day('2026-11-27', { tmax: 44.6, tavg: 39.47, tmin: 34.34 }),
        day('2026-11-28', { tmax: 53.6, tavg: 43.88, tmin: 34.16 }),
        day('2026-11-29', { tmax: 44.96, tavg: 41.27, tmin: 37.58 }),
        empty('2026-11-30'),
        empty('2026-12-01'),
        empty('2026-12-02'),
      ],
      true,
    );
    expect(week.tavg.imperial).toBe(41.05);
    expect(week.tmin.imperial).toBe(34.16);
    expect(week.tmax.imperial).toBe(53.6);
  });

  it('leaves values no day has empty instead of 0', () => {
    const week = summarizeWeek(
      [empty('2026-12-03'), empty('2026-12-04'), empty('2026-12-05')],
      false,
    );
    expect(week.tmax.imperial).toBeNull();
    expect(week.tavg.imperial).toBeNull();
    expect(week.tmin.imperial).toBeNull();
    expect(week.prcp.imperial).toBeNull();
    expect(week.snow.imperial).toBeNull();
    expect(week.dayt.imperial).toBe(9.7);
  });

  it('totals rain, and snow unless it is Meteostat snow depth', () => {
    const days = [
      day('2026-01-01', { prcp: 0.2, snow: 1 }),
      day('2026-01-02', { prcp: null, snow: 3 }),
      day('2026-01-03', { prcp: 0.5, snow: null }),
    ];
    expect(summarizeWeek(days, false).prcp.imperial).toBe(0.7);
    expect(summarizeWeek(days, false).snow.imperial).toBe(4);
    expect(summarizeWeek(days, true).snow.imperial).toBe(3);
  });

  it('keeps the first day for the date and location', () => {
    const week = summarizeWeek([day('2026-11-19'), day('2026-11-20')], true);
    expect(week.date.toISOString().slice(0, 10)).toBe('2026-11-19');
    expect(week.location).toBe(0);
  });
});
