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

// Shared by the Cloudflare e2e specs (pnpm test:e2e:cloudflare).

import {
  expect,
  type APIRequestContext,
  type BrowserContext,
  type Page,
} from '@playwright/test';
import { execFileSync } from 'node:child_process';

/** Polls the dev outbox for the newest code sent to an address. */
export async function latestCode(
  request: APIRequestContext,
  email: string,
  /** A code already used, to wait for the next one instead */
  except?: string,
): Promise<string> {
  let code: string | undefined;
  await expect
    .poll(
      async () => {
        const response = await request.get(
          `/api/dev/outbox?to=${encodeURIComponent(email)}`,
        );
        const messages: { text: string }[] = await response.json();
        code = messages[0]?.text.match(/\b(\d{6})\b/)?.[1];
        return code !== except && code;
      },
      // Sent in the background, which is slower while many tests run
      { message: `a code emailed to ${email}`, timeout: 15_000 },
    )
    .toBeTruthy();
  return code!;
}

// Rate limits are per client IP, and every local request comes from the same one.
// Locally, the preview server passes a client-sent CF-Connecting-IP through (Cloudflare's edge
// overwrites it in production), so each test gets its own address and limit.
export const randomTestIp = () =>
  `10.${Math.floor(Math.random() * 256)}.${Math.floor(Math.random() * 256)}.${1 + Math.floor(Math.random() * 254)}`;

/**
 * Gives a page's (or browser's) requests to the app its own test IP. Only the
 * app's: Cloudflare refuses a CF-Connecting-IP header sent to its own sites,
 * such as Turnstile's.
 */
export async function useTestIp(target: Page | BrowserContext) {
  const ip = randomTestIp();
  await target.route(
    (url) => url.hostname === 'localhost',
    (route) =>
      route.fallback({
        headers: { ...route.request().headers(), 'CF-Connecting-IP': ip },
      }),
  );
}

export const uniqueEmail = (label: string) =>
  `${label}-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.test`;

/**
 * A Turnstile token for signed-out code requests. Cloudflare's always-pass
 * test secret in cloudflare.config.ts accepts it.
 */
export const TEST_TURNSTILE_HEADERS = {
  'CF-Turnstile-Response': 'XXXX.DUMMY.TOKEN.XXXX',
};

/** Shows the email form, which waits behind "Use email instead" while Google is on. */
export async function openEmailSignIn(page: Page) {
  await page.getByRole('button', { name: 'Use email instead' }).click();
}

/**
 * Signs in through the sign-in page and waits for the account page. A new
 * account is welcomed: its first step (the display name) is closed, and any
 * second step (adding what's in the browser, see `addFromBrowser`) is left to
 * the test.
 */
export async function signIn(
  page: Page,
  request: APIRequestContext,
  email: string,
) {
  const isNew =
    localD1(`select "id" from "user" where "email" = '${email}'`).length === 0;
  await page.goto('/auth/sign-in');
  await openEmailSignIn(page);
  await page.getByLabel('Email').fill(email);
  await page.getByRole('button', { name: 'Email me a code' }).click();
  await expect(page.getByText(`We sent a code to ${email}`)).toBeVisible();
  // The code field submits itself on the sixth digit
  await page.getByLabel('Code').fill(await latestCode(request, email));
  await expect(page.getByTestId('account-email')).toHaveText(email);
  if (isNew) await finishWelcome(page);
}

/** The welcome's first step: keeps the made-up display name. */
export async function finishWelcome(page: Page) {
  const welcome = page.getByRole('dialog', { name: 'Welcome!' });
  const name = welcome.getByLabel('Your display name');
  await expect(name).toHaveValue(/^[A-Z][a-z]+ [A-Z][a-z]+ [1-9]\d$/);
  // Enter submits it (Done or Continue), whatever toasts cover its buttons
  await name.press('Enter');
  await expect(welcome).toHaveCount(0);
  // The next step shows as the first goes: an offer to add, or else Ravelry
  if (!(await addFromBrowser(page).isVisible())) await skipRavelryStep(page);
}

/** The welcome's last step, where Ravelry is set up: Not now. */
export async function skipRavelryStep(page: Page) {
  const status = await (await page.request.get('/api/account/ravelry')).json();
  if (!status.available) return;
  const step = page.getByRole('dialog', { name: 'Connect Ravelry?' });
  await step.getByRole('button', { name: 'Not now' }).click();
  await expect(step).toHaveCount(0);
}

/** The offer to add this browser's projects and palettes to the account */
export const addFromBrowser = (page: Page) =>
  page.getByRole('heading', {
    name: 'Add what’s in this browser to your account?',
  });

/** Runs `cf` on the local data the preview server uses (vite.config.ts's persistState). */
export const cfLocal = (...args: string[]) =>
  execFileSync(
    'pnpm',
    ['exec', 'cf', ...args, '--local', '--persist-to', '.wrangler/state'],
    { stdio: 'pipe' },
  );

// cloudflare.config.ts's local database
const LOCAL_D1_ID = '00000000-0000-4000-8000-000000000000';

/**
 * Runs SQL against the local D1 database that the preview server uses. Retried:
 * the database file can be briefly busy while the server writes to it.
 */
export function localD1(sql: string): Record<string, unknown>[] {
  let lastError: unknown;
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const output = cfLocal('d1', 'raw', LOCAL_D1_ID, '--sql', sql).toString();
      const { columns, rows } = JSON.parse(output)[0].results as {
        columns: string[];
        rows: unknown[][];
      };
      return rows.map((row) =>
        Object.fromEntries(columns.map((column, i) => [column, row[i]])),
      );
    } catch (e) {
      lastError = e;
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 500);
    }
  }
  throw new Error(
    `localD1 failed: ${String((lastError as { stderr?: Buffer })?.stderr ?? lastError)}`,
  );
}

/** Writes entries straight to the app's IndexedDB store (idb-keyval), as saving would. */
export async function idbSet(page: Page, entries: Record<string, unknown>) {
  await page.evaluate(async (entries) => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const open = indexedDB.open('keyval-store');
      open.onupgradeneeded = () => open.result.createObjectStore('keyval');
      open.onsuccess = () => resolve(open.result);
      open.onerror = () => reject(open.error);
    });
    const tx = db.transaction('keyval', 'readwrite');
    for (const [key, value] of Object.entries(entries))
      tx.objectStore('keyval').put(value, key);
    await new Promise((resolve) => (tx.oncomplete = resolve));
    db.close();
  }, entries);
}

export const day = (date: string, t: number) => ({
  location: 0,
  date,
  tavg: { metric: t, imperial: t * 1.8 + 32 },
  tmin: { metric: t - 5, imperial: (t - 5) * 1.8 + 32 },
  tmax: { metric: t + 5, imperial: (t + 5) * 1.8 + 32 },
  prcp: { metric: 1, imperial: 0.04 },
  snow: { metric: 0, imperial: 0 },
  dayt: { metric: 43_200, imperial: 43_200 },
});

/** A saved project with its weather kept (edited, so it's always loaded). */
export function savedProject(origin: string, id: string, name: string) {
  const href = new URL(
    `/?project=${id}#l=3652462'20250101${'20250103'}&temp=ff0000(0'15)0000ff(15'30)!mlh2t&u=m`,
    origin,
  ).href;
  const title = 'Quito from 2025-01-01 to 2025-01-03';
  return {
    project: {
      name,
      createdAt: new Date().toISOString(),
      date: 'today',
      href,
      isCustomWeatherData: true,
      locations: [
        {
          id: 3652462,
          label: 'Quito',
          lat: '-0.22985',
          lng: '-78.52495',
          elevation: 2800,
          from: '2025-01-01',
          to: '2025-01-03',
          duration: 'c',
          source: 'Meteostat',
        },
      ],
      title,
      weatherData: [0, 1, 2].map((i) => day(`2025-01-0${i + 1}`, 12 + 2 * i)),
      weatherSource: { name: 'Meteostat', useSecondary: false },
    },
    item: {
      id,
      meta: { date: 'today', href, title, name, isCustomWeatherData: true },
      updatedAt: Date.now() - 60_000,
    },
  };
}
