import { describe, expect, it } from 'vitest';
import { featureKind, formatFeatureName } from './location-utils.svelte.js';

describe('formatFeatureName', () => {
  it("tidies GeoNames' words", () => {
    expect(formatFeatureName('city, village,...')).toBe('city, village');
  });

  it('takes off the icon markup older saved projects have', () => {
    const saved =
      '<svg xmlns="http://www.w3.org/2000/svg" class="lucide size-3"><path d="M6 22V4"/></svg> city, village';
    expect(formatFeatureName(saved)).toBe('city, village');
  });
});

describe('featureKind', () => {
  it('finds the icon by the words', () => {
    expect(featureKind('parks, area')?.match).toBe('parks');
    expect(featureKind('road, railroad')).toBeUndefined();
    expect(featureKind(undefined)).toBeUndefined();
  });
});
