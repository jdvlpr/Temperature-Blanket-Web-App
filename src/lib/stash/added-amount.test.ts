import { describe, expect, it } from 'vitest';
import { addedAmountPrompt } from './added-amount';

const entry = (entryId: string, yarnId = 'cotton') => ({
  entryId,
  brandId: 'acme',
  yarnId,
});

describe('addedAmountPrompt', () => {
  const entries = [entry('a'), entry('b'), entry('c', 'wool'), entry('d')];

  it('asks nothing when nothing was added', () => {
    expect(addedAmountPrompt(entries, [])).toBeNull();
    expect(addedAmountPrompt(entries, ['missing'])).toBeNull();
  });

  it('asks one colorway its amount', () => {
    expect(addedAmountPrompt(entries, ['c'])).toEqual({
      kind: 'one',
      entry: entries[2],
    });
  });

  it('asks several of one yarn together', () => {
    expect(addedAmountPrompt(entries, ['a', 'd', 'missing'])).toEqual({
      kind: 'several',
      entries: [entries[0], entries[3]],
    });
  });

  it('asks nothing for colorways of several yarns', () => {
    expect(addedAmountPrompt(entries, ['a', 'c'])).toBeNull();
  });
});
