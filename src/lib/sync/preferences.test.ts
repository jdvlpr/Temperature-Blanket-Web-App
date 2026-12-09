import { describe, expect, it } from 'vitest';
import { mergePreferences, parsePreferencesUpload } from './preferences';

describe('parsePreferencesUpload', () => {
  it('keeps only known preferences with allowed values and times', () => {
    expect(
      parsePreferencesUpload(
        {
          'theme.id': { value: 'rocket', updatedAt: 5 },
          'theme.mode': { value: 'neon', updatedAt: 5 },
          'theme.textScale': { value: 'large', updatedAt: 5 },
          defaultYarn: { value: 'brand-yarn', updatedAt: 0 },
          'theme.roundness': { value: 'sharp' },
        },
        100,
      ),
    ).toEqual({ 'theme.id': { value: 'rocket', updatedAt: 5 } });
  });

  it('brings a time from the future back to now', () => {
    expect(
      parsePreferencesUpload(
        { defaultYarn: { value: 'a-b', updatedAt: 500 } },
        100,
      ),
    ).toEqual({ defaultYarn: { value: 'a-b', updatedAt: 100 } });
  });

  it('is null when nothing is valid', () => {
    expect(parsePreferencesUpload({ units: 'metric' }, 100)).toBeNull();
    expect(parsePreferencesUpload(null, 100)).toBeNull();
  });
});

describe('yarnWeightUnit', () => {
  it('is kept as g or oz only', () => {
    expect(
      parsePreferencesUpload(
        {
          yarnWeightUnit: { value: 'oz', updatedAt: 5 },
        },
        100,
      ),
    ).toEqual({ yarnWeightUnit: { value: 'oz', updatedAt: 5 } });
    expect(
      parsePreferencesUpload(
        { yarnWeightUnit: { value: 'kg', updatedAt: 5 } },
        100,
      ),
    ).toBeNull();
  });
});

describe('yarnLengthUnit', () => {
  it("is kept as m, yd or '' (not chosen)", () => {
    for (const value of ['m', 'yd', ''])
      expect(
        parsePreferencesUpload(
          { yarnLengthUnit: { value, updatedAt: 5 } },
          100,
        ),
      ).toEqual({ yarnLengthUnit: { value, updatedAt: 5 } });
    expect(
      parsePreferencesUpload(
        { yarnLengthUnit: { value: 'ft', updatedAt: 5 } },
        100,
      ),
    ).toBeNull();
  });
});

describe('skeinSizes', () => {
  const size = { grams: 50, yards: 105, weightUnit: 'g', lengthUnit: 'yd' };

  it('is kept when every yarn’s size is valid', () => {
    const value = {
      'cascade/220': size,
      'malabrigo/rios': { ...size, yards: null, weightUnit: 'oz' },
    };
    expect(
      parsePreferencesUpload({ skeinSizes: { value, updatedAt: 5 } }, 100),
    ).toEqual({ skeinSizes: { value, updatedAt: 5 } });
    expect(
      parsePreferencesUpload({ skeinSizes: { value: {}, updatedAt: 5 } }, 100),
    ).toEqual({ skeinSizes: { value: {}, updatedAt: 5 } });
  });

  it('is refused for a bad key, size or unit', () => {
    const bad = (value: unknown) =>
      parsePreferencesUpload({ skeinSizes: { value, updatedAt: 5 } }, 100);
    expect(bad({ 'no-slash': size })).toBeNull();
    expect(bad({ 'A/B': size })).toBeNull();
    expect(bad({ 'a/b': { ...size, grams: 0 } })).toBeNull();
    expect(bad({ 'a/b': { ...size, grams: -5 } })).toBeNull();
    expect(bad({ 'a/b': { ...size, yards: 'x' } })).toBeNull();
    expect(bad({ 'a/b': { ...size, grams: null, yards: null } })).toBeNull();
    expect(bad({ 'a/b': { ...size, weightUnit: 'lb' } })).toBeNull();
    expect(bad({ 'a/b': { ...size, lengthUnit: 'ft' } })).toBeNull();
    expect(bad({ 'a/b': { ...size, grams: 1e9 } })).toBeNull();
    expect(bad([size])).toBeNull();
    expect(bad('a/b')).toBeNull();
    expect(bad(null)).toBeNull();
  });
});

describe('mergePreferences', () => {
  it('takes the newer change to each preference', () => {
    const { values, changed } = mergePreferences(
      {
        'theme.id': { value: 'rocket', updatedAt: 10 },
        'theme.mode': { value: 'dark', updatedAt: 10 },
      },
      {
        'theme.id': { value: 'modern', updatedAt: 5 },
        'theme.mode': { value: 'light', updatedAt: 20 },
        defaultYarn: { value: 'a-b', updatedAt: 1 },
      },
    );
    expect(changed).toBe(true);
    expect(values).toEqual({
      'theme.id': { value: 'rocket', updatedAt: 10 },
      'theme.mode': { value: 'light', updatedAt: 20 },
      defaultYarn: { value: 'a-b', updatedAt: 1 },
    });
  });

  it('changes nothing for older or equal changes', () => {
    const current = { 'theme.id': { value: 'rocket', updatedAt: 10 } };
    expect(
      mergePreferences(current, {
        'theme.id': { value: 'modern', updatedAt: 10 },
      }).changed,
    ).toBe(false);
  });
});
