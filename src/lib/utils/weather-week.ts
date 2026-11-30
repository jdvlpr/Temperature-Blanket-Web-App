import type { WeatherDay } from '#lib/types/weather-types.js';
import { displayNumber } from '#lib/utils/number-utils.js';

type WeekParam = 'tmax' | 'tavg' | 'tmin' | 'prcp' | 'snow' | 'dayt';
type WeekHow = 'max' | 'min' | 'average' | 'total';

/**
 * One week's row when weather is grouped by week: the highest high, the
 * average of the averages, the lowest low, rain and snow totals (the deepest
 * snow when every day is from Meteostat, whose snow is depth on the ground)
 * and the average daytime. The row keeps the first day's date and location.
 *
 * Each value is worked out only from the days that have it, so a week that's
 * still missing days (recent or future ones) isn't pulled toward zero, and a
 * value no day has stays empty (null) rather than 0.
 */
export const summarizeWeek = (
  daysInWeek: WeatherDay[],
  isEveryDayFromMeteostat: boolean,
): WeatherDay => {
  const value = (
    param: WeekParam,
    units: 'metric' | 'imperial',
    how: WeekHow,
  ): number | null => {
    const values = daysInWeek
      .map((day) => day[param][units])
      .filter((n): n is number => typeof n === 'number');
    if (!values.length) return null;
    if (how === 'max') return Math.max(...values);
    if (how === 'min') return Math.min(...values);
    const total = values.reduce((sum, n) => sum + n, 0);
    return displayNumber(how === 'average' ? total / values.length : total);
  };
  const both = (param: WeekParam, how: WeekHow) => ({
    metric: value(param, 'metric', how),
    imperial: value(param, 'imperial', how),
  });

  return {
    ...daysInWeek[0],
    tmax: both('tmax', 'max'),
    tavg: both('tavg', 'average'),
    tmin: both('tmin', 'min'),
    prcp: both('prcp', 'total'),
    snow: both('snow', isEveryDayFromMeteostat ? 'max' : 'total'),
    dayt: both('dayt', 'average'),
  };
};
