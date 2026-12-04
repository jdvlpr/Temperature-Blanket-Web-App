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

import { createTestD1 } from '#lib/server/test-d1.js';
import { describe, expect, it } from 'vitest';
import { isTestFlightCandidate } from './testflight-invite';

const IPHONE =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Safari/604.1';
const MAC =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Safari/605.1.15';

function setUp() {
  const { d1, sqlite } = createTestD1();
  sqlite.exec(
    `insert into "user" values ('u1', '', 'u1@example.test', 1, null, '0', '0')`,
  );
  let sessions = 0;
  const session = (userAgent: string | null) =>
    sqlite
      .prepare(
        `insert into "session" values (?, '0', ?, '0', '0', null, ?, 'u1')`,
      )
      .run(`s${++sessions}`, `t${sessions}`, userAgent);
  const check = (onIPadNow = false) =>
    isTestFlightCandidate(d1, 'u1', onIPadNow);
  return { session, check };
}

describe('isTestFlightCandidate', () => {
  it('invites anyone who has used an iPhone browser', async () => {
    const t = setUp();
    t.session(IPHONE);
    expect(await t.check()).toBe(true);
  });

  it('needs an iPhone or iPad browser', async () => {
    const t = setUp();
    t.session(MAC);
    expect(await t.check()).toBe(false);
  });

  it('invites an iPad that calls itself a Mac', async () => {
    const t = setUp();
    t.session(MAC);
    expect(await t.check(true)).toBe(true);
  });

  it('skips someone already signed in to the app', async () => {
    const t = setUp();
    t.session(IPHONE);
    t.session('');
    expect(await t.check()).toBe(false);
    expect(await t.check(true)).toBe(false);
  });
});
