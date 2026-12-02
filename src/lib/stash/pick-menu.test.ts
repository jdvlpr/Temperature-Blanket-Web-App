// Copyright (c) 2026, Thomas (https://github.com/jdvlpr)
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

import type { Color } from '#lib/types/yarn-types.js';
import { describe, expect, it, vi } from 'vitest';
import { pickMenuItems } from './pick-menu';

vi.mock('$app/paths', () => ({ resolve: (path: string) => path }));

const colors = (n: number) =>
  Array.from({ length: n }, (_, i) => ({ hex: `#00000${i}` }) as Color);
const noop = () => {};

describe('pickMenuItems amounts', () => {
  it('offers Set Amount and Set Skein Size only where the page gives them, disabled with no picks', () => {
    const base = { onleave: noop, oncopied: noop };
    const finder = pickMenuItems({
      ...base,
      colors: colors(2),
      stash: { inStash: 1, onremove: noop },
    });
    expect(finder.map((i) => i.value)).not.toContain('set-amount');

    const stash = {
      inStash: 0,
      onremove: noop,
      onsetamount: noop,
      onsetskein: noop,
    };
    const none = pickMenuItems({ ...base, colors: [], stash });
    expect(none.find((i) => i.value === 'set-amount')).toMatchObject({
      label: 'Set Amount…',
      disabled: true,
    });
    expect(none.find((i) => i.value === 'set-skein-size')).toMatchObject({
      label: 'Set Skein Size…',
      disabled: true,
    });
    const some = pickMenuItems({ ...base, colors: colors(2), stash });
    expect(some.find((i) => i.value === 'set-amount')?.disabled).toBeFalsy();
    expect(
      some.find((i) => i.value === 'set-skein-size')?.disabled,
    ).toBeFalsy();
  });
});
