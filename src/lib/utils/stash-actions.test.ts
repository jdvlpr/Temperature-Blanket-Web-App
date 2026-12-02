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

import { beforeEach, describe, expect, it, vi } from 'vitest';

const h = vi.hoisted(() => ({
  signedIn: true,
  yarnColorways: [] as { entryId: string; amount?: number | null }[],
  setAmount: vi.fn(),
  setAmounts: vi.fn(),
  toast: vi.fn(),
  prefs: {
    value: {} as { skeinSizes?: Record<string, unknown> },
  },
}));

vi.mock('#lib/accounts/redirect.js', () => ({ signInHref: () => '/in' }));
vi.mock('#lib/components/modals/StashSignIn.svelte', () => ({ default: {} }));
vi.mock('#lib/state/page-state.svelte.js', () => ({
  dialog: { opened: false, trigger: vi.fn() },
  toast: { trigger: h.toast },
}));
vi.mock('#lib/storage/preferences.svelte.js', () => ({
  preferences: h.prefs,
}));
vi.mock('#lib/storage/stash.svelte.js', () => ({
  CLEAR_OWN_SKEIN: {
    skeinGrams: null,
    skeinYards: null,
    skeinWeightUnit: null,
    skeinLengthUnit: null,
  },
  STASH_LIMIT_MESSAGE: 'limit',
  myStash: {
    get signedIn() {
      return h.signedIn;
    },
    yarn: () => ({ colorways: h.yarnColorways }),
    setAmount: h.setAmount,
    setAmounts: h.setAmounts,
  },
}));

import { saveStashAmount, saveStashAmounts } from './stash-actions';

const size = {
  grams: 100,
  yards: 200,
  weightUnit: 'g' as const,
  lengthUnit: 'yd' as const,
};
const yarn = {
  brandId: 'b',
  yarnId: 'y',
  yarnName: 'Brand · Yarn',
  size,
  clearOwn: [] as string[],
};
const CLEARED = {
  skeinGrams: null,
  skeinYards: null,
  skeinWeightUnit: null,
  skeinLengthUnit: null,
};
const input = {
  amount: 2,
  amountUnit: 'skeins' as const,
  skeinGrams: 100,
  skeinYards: 200,
  skeinWeightUnit: 'g' as const,
  skeinLengthUnit: 'yd' as const,
};
const undo = () => vi.fn().mockResolvedValue(undefined);
const lastToast = () => h.toast.mock.calls.at(-1)![0];

beforeEach(() => {
  vi.clearAllMocks();
  h.signedIn = true;
  h.yarnColorways = [];
  h.prefs.value = { skeinSizes: { 'b/other': { ...size } } };
});

describe('saveStashAmount with the skein size for the whole yarn', () => {
  it('saves the amount with the colorway’s own size cleared, sets the yarn’s size, and says both', async () => {
    h.setAmount.mockResolvedValue({ ok: true, undo: undo() });
    expect(await saveStashAmount('e1', input, 'Rose', yarn)).toBe(true);
    expect(h.setAmount).toHaveBeenCalledWith('e1', { ...input, ...CLEARED });
    expect(h.setAmounts).not.toHaveBeenCalled();
    expect(h.prefs.value.skeinSizes).toEqual({
      'b/other': size,
      'b/y': size,
    });
    expect(lastToast().message).toBe(
      'Saved amount for Rose · Skein size set for Brand · Yarn',
    );
  });

  it('says only the yarn’s part when there was no amount and none is saved', async () => {
    h.setAmount.mockResolvedValue({ ok: true, undo: undo() });
    h.yarnColorways = [{ entryId: 'e1', amount: null }];
    await saveStashAmount('e1', { ...input, amount: null }, 'Rose', yarn);
    expect(lastToast().message).toBe('Skein size set for Brand · Yarn');
  });

  it('says cleared when an amount is removed', async () => {
    h.setAmount.mockResolvedValue({ ok: true, undo: undo() });
    h.yarnColorways = [{ entryId: 'e1', amount: 3 }];
    await saveStashAmount('e1', { ...input, amount: null }, 'Rose', yarn);
    expect(lastToast().message).toBe(
      'Cleared amount for Rose · Skein size set for Brand · Yarn',
    );
  });

  it('also clears the other colorways’ own sizes, and one Undo puts back the preference and every colorway', async () => {
    const first = undo();
    const second = undo();
    const order: string[] = [];
    first.mockImplementation(async () => void order.push('amount'));
    second.mockImplementation(async () => void order.push('others'));
    h.setAmount.mockResolvedValue({ ok: true, undo: first });
    h.setAmounts.mockResolvedValue({ ok: true, applied: 2, undo: second });
    await saveStashAmount('e1', input, 'Rose', {
      ...yarn,
      clearOwn: ['e2', 'e3'],
    });
    expect(h.setAmounts).toHaveBeenCalledWith(['e2', 'e3'], CLEARED);

    lastToast().action.response();
    await vi.waitFor(() => expect(order).toEqual(['amount', 'others']));
    // Only this yarn's entry goes (it had none before); the other yarn stays
    expect(h.prefs.value.skeinSizes).toEqual({ 'b/other': size });
    await vi.waitFor(() =>
      expect(lastToast()).toMatchObject({ message: 'Undone' }),
    );
  });

  it('puts back the size the yarn had before on Undo', async () => {
    const before = { ...size, grams: 50 };
    h.prefs.value = { skeinSizes: { 'b/y': before } };
    h.setAmount.mockResolvedValue({ ok: true, undo: undo() });
    await saveStashAmount('e1', input, 'Rose', yarn);
    expect(h.prefs.value.skeinSizes).toEqual({ 'b/y': size });
    lastToast().action.response();
    expect(h.prefs.value.skeinSizes).toEqual({ 'b/y': before });
  });

  it('sets nothing when the colorway is gone', async () => {
    h.setAmount.mockResolvedValue({ ok: false, reason: 'not-found' });
    expect(await saveStashAmount('e1', input, 'Rose', yarn)).toBe(false);
    expect(h.prefs.value.skeinSizes).toEqual({ 'b/other': size });
    expect(lastToast().category).toBe('error');
  });

  it('is the plain save without a yarn change', async () => {
    h.setAmount.mockResolvedValue({ ok: true, undo: undo() });
    await saveStashAmount('e1', input, 'Rose');
    expect(h.setAmount).toHaveBeenCalledWith('e1', input);
    expect(h.prefs.value.skeinSizes).toEqual({ 'b/other': size });
    expect(lastToast().message).toBe('Saved amount for Rose');
  });
});

describe('saveStashAmounts with the skein size for the whole yarn', () => {
  it('a skein size alone: the colorways’ own sizes are cleared, the yarn’s part is the message', async () => {
    h.setAmounts.mockResolvedValue({ ok: true, applied: 3, undo: undo() });
    await saveStashAmounts(['e1', 'e2', 'e3'], { skeinGrams: 100 }, 'skein', {
      ...yarn,
    });
    expect(h.setAmounts).toHaveBeenCalledTimes(1);
    expect(h.setAmounts).toHaveBeenCalledWith(['e1', 'e2', 'e3'], CLEARED);
    expect(h.prefs.value.skeinSizes).toMatchObject({ 'b/y': size });
    expect(lastToast().message).toBe('Skein size set for Brand · Yarn');
  });

  it('an amount keeps its amount and is said with the yarn’s part', async () => {
    h.setAmounts.mockResolvedValue({ ok: true, applied: 2, undo: undo() });
    await saveStashAmounts(
      ['e1', 'e2'],
      { amount: 5, amountUnit: 'g', skeinGrams: 100 },
      'amount',
      yarn,
    );
    expect(h.setAmounts).toHaveBeenCalledWith(['e1', 'e2'], {
      amount: 5,
      amountUnit: 'g',
      ...CLEARED,
    });
    expect(lastToast().message).toBe(
      'Set amount for 2 colorways · Skein size set for Brand · Yarn',
    );
  });

  it('clears the others too, and Undo restores everything', async () => {
    const main = undo();
    const others = undo();
    h.setAmounts
      .mockResolvedValueOnce({ ok: true, applied: 1, undo: main })
      .mockResolvedValueOnce({ ok: true, applied: 1, undo: others });
    await saveStashAmounts(['e1'], { skeinGrams: 100 }, 'skein', {
      ...yarn,
      clearOwn: ['e9'],
    });
    expect(h.setAmounts).toHaveBeenNthCalledWith(2, ['e9'], CLEARED);
    lastToast().action.response();
    await vi.waitFor(() => expect(others).toHaveBeenCalled());
    expect(main).toHaveBeenCalled();
    expect(h.prefs.value.skeinSizes).toEqual({ 'b/other': size });
  });
});
