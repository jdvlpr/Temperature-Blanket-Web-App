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
  messageForAddAll,
  messageForAddOne,
  messageForApply,
  messageForRemoveAll,
  messageForAmount,
  messageForBatchAmount,
  messageForRemoveOne,
  messageForYarnSkein,
  messageWithYarnSkein,
  selectSummary,
  messageForAddedWithAmount,
  type StashCounts,
} from './messages';

const counts = (c: Partial<StashCounts> = {}): StashCounts => ({
  added: 0,
  removed: 0,
  alreadyThere: 0,
  notCatalog: 0,
  refusedForLimit: 0,
  ...c,
});

describe('messageForAddedWithAmount', () => {
  it('says the add with its amount, and the yarn size when set', () => {
    expect(
      messageForAddedWithAmount({
        count: 1,
        label: 'Teal',
        amount: '2 skeins',
      }),
    ).toBe('Added 2 skeins of Teal to My Stash');
    expect(messageForAddedWithAmount({ count: 3, amount: '200 g' })).toBe(
      'Added 3 to My Stash, 200 g each',
    );
    expect(
      messageForAddedWithAmount({
        count: 1,
        label: 'Teal',
        amount: null,
        yarnName: 'Malabrigo - Rios',
      }),
    ).toBe('Added Teal to My Stash. Skein size set for Malabrigo - Rios');
  });
});

describe('messageForApply', () => {
  it('names only the parts that are not zero', () => {
    expect(messageForApply(counts({ added: 5, removed: 1 }))).toBe(
      'Added 5, removed 1',
    );
    expect(messageForApply(counts({ added: 5 }))).toBe('Added 5');
    expect(messageForApply(counts({ removed: 2 }))).toBe('Removed 2');
    expect(messageForApply(counts())).toBeNull();
  });
});

describe('messageForAddAll', () => {
  it('says what was added and what was not catalog yarn', () => {
    expect(messageForAddAll(counts({ added: 8, notCatalog: 2 }))).toBe(
      'Added 8, but 2 aren’t catalog yarn',
    );
    expect(messageForAddAll(counts({ added: 8 }))).toBe('Added 8');
    expect(messageForAddAll(counts({ added: 1, notCatalog: 1 }))).toBe(
      'Added 1, but 1 isn’t catalog yarn',
    );
  });
  it('says so when everything is already there', () => {
    expect(messageForAddAll(counts({ alreadyThere: 8 }))).toBe(
      'All 8 colorways are already in My Stash',
    );
    expect(messageForAddAll(counts({ alreadyThere: 1 }))).toBe(
      'That colorway is already in My Stash',
    );
  });
  it('starts with Nothing added when only other parts apply', () => {
    expect(messageForAddAll(counts({ alreadyThere: 3, notCatalog: 2 }))).toBe(
      'Nothing added: 3 were already in My Stash and 2 aren’t catalog yarn',
    );
    expect(messageForAddAll(counts({ notCatalog: 4 }))).toBe(
      'Nothing added: 4 aren’t catalog yarn',
    );
  });
  it('leaves a limit-only result to the limit message', () => {
    expect(messageForAddAll(counts({ refusedForLimit: 3 }))).toBeNull();
  });
});

describe('single colorways', () => {
  it('escapes the name, which the toast shows as HTML', () => {
    expect(messageForAddOne(counts({ added: 1 }), 'Fire <b>')).toBe(
      'Added Fire &lt;b&gt; to My Stash',
    );
    expect(messageForRemoveOne(counts({ removed: 1 }), 'Teal')).toBe(
      'Removed Teal from My Stash',
    );
    expect(messageForAddOne(counts({ alreadyThere: 1 }), 'Teal')).toBe(
      'Teal is already in My Stash',
    );
  });
});

describe('selectSummary', () => {
  it('counts what Done will do', () => {
    expect(selectSummary(0, 0)).toBe('No changes yet');
    expect(selectSummary(3, 1)).toBe('3 to add, 1 to remove');
    expect(selectSummary(0, 2)).toBe('2 to remove');
  });
});

describe('messageForRemoveAll', () => {
  it('says how many were removed', () => {
    expect(messageForRemoveAll(counts({ removed: 2 }))).toBe('Removed 2');
  });
  it('says so when none of them were in My Stash', () => {
    expect(messageForRemoveAll(counts())).toBe('None of those are in My Stash');
  });
});

describe('messageForAmount', () => {
  it('says saved or cleared, escaping the name', () => {
    expect(messageForAmount('Teal', false)).toBe('Saved amount for Teal');
    expect(messageForAmount('Teal', true)).toBe('Cleared amount for Teal');
    expect(messageForAmount('<b>', false)).toBe('Saved amount for &lt;b&gt;');
  });
});

describe('messageForBatchAmount', () => {
  it('says what was set for how many colorways', () => {
    expect(messageForBatchAmount('amount', 5)).toBe(
      'Set amount for 5 colorways',
    );
    expect(messageForBatchAmount('skein', 1)).toBe(
      'Set skein size for 1 colorway',
    );
  });
  it('says cleared when an empty amount removed them', () => {
    expect(messageForBatchAmount('amount', 3, true)).toBe(
      'Cleared amount for 3 colorways',
    );
  });
});

describe('messageForYarnSkein', () => {
  it('says set or reset, with the yarn’s name escaped', () => {
    expect(messageForYarnSkein('Cascade - 220', false)).toBe(
      'Skein size set for Cascade - 220',
    );
    expect(messageForYarnSkein('A <b>', true)).toBe(
      'Skein size reset for A &lt;b&gt;',
    );
  });
});

describe('messageWithYarnSkein', () => {
  it('joins an amount message with the yarn’s part, or says just the yarn’s', () => {
    expect(messageWithYarnSkein('Saved amount for Rose', 'A - B')).toBe(
      'Saved amount for Rose. Skein size set for A - B',
    );
    expect(messageWithYarnSkein(null, 'A - B')).toBe(
      'Skein size set for A - B',
    );
  });
});
