// The yarn request and correction forms, from the page to the owner's email
// (the dev outbox here).

import { expect, test } from '@playwright/test';
import { useTestIp } from './helpers.js';

const OWNER = 'hello@temperature-blanket.com';

test.beforeEach(async ({ context, baseURL }) => {
  await useTestIp(context);
  // Pre-answer the analytics consent toast, which otherwise covers buttons at the
  // bottom of the page (as in test-project-planner.spec.ts)
  await context.addCookies([
    { name: '_clck', value: '1', url: baseURL },
    { name: '_clsk', value: '1', url: baseURL },
  ]);
});

const emailWith = (
  request: import('@playwright/test').APIRequestContext,
  text: string,
) =>
  expect.poll(
    async () => {
      const response = await request.get(
        `/api/dev/outbox?to=${encodeURIComponent(OWNER)}`,
      );
      const messages: { subject: string; text: string }[] =
        await response.json();
      return messages.find((m) => m.text.includes(text))?.subject;
    },
    { timeout: 15_000 },
  );

test('sends a yarn request', async ({ page, request }) => {
  const note = `note ${Date.now()}`;
  await page.goto('/yarn-search-request');
  await page.getByLabel('Brand Name').fill('Test Brand');
  await page.getByLabel('Yarn Name').fill('Test Yarn');
  await page.getByLabel('Colorway (optional)').fill('Petal Pink');
  await page.getByLabel('Web Address').fill('https://example.test/yarn');
  await page.getByLabel('Other Comments').fill(note);
  await page.getByRole('button', { name: 'Send Yarn Request' }).click();
  await expect(page).toHaveURL(/thank-you/);
  await emailWith(request, note).toBe('Yarn Request: Test Brand - Test Yarn');
});

test('suggests a correction from a colorway’s menu', async ({
  page,
  request,
}) => {
  const note = `note ${Date.now()}`;
  await page.goto('/yarn-colorway-finder');
  const finder = page.url();
  await page.getByRole('button', { name: /^More/ }).first().click();
  await page.getByRole('menuitem', { name: /Suggest a Correction/ }).click();
  const form = page.getByRole('dialog', { name: 'Suggest a Correction' });
  const send = form.getByRole('button', { name: 'Send Correction' });
  await expect(send).toBeDisabled();
  await form.getByLabel('The color looks wrong').check();
  await expect(send).toBeDisabled();
  await form.getByLabel('How is it different?').fill(note);
  await send.click();
  await expect(page.getByText('Your correction was sent')).toBeVisible();
  await expect(form).toBeHidden();
  expect(page.url()).toBe(finder);
  await emailWith(request, note).toMatch(/^Yarn Correction: color, /);
});

test('a correction over Choose Colorways keeps what’s picked', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto('/yarn');
  const choose = page.getByRole('menuitem', { name: /Choose Colorways/ });
  await expect(async () => {
    await page.getByRole('button', { name: 'Get Colors' }).click();
    await expect(choose).toBeVisible({ timeout: 1000 });
  }).toPass();
  await choose.click();
  const dialog = page.getByRole('dialog');
  const card = dialog.getByRole('listitem').first();
  const toggle = card.getByRole('button').first();
  const more = card.getByRole('button', { name: /^More for / });
  await toggle.click();
  const correct = async () => {
    await more.click();
    await page.getByRole('menuitem', { name: /Suggest a Correction/ }).click();
    await expect(
      dialog.getByRole('heading', { name: 'Suggest a Correction' }),
    ).toBeVisible();
  };

  // Once its slide is done, it doesn't scroll sideways at 320px
  await correct();
  await expect
    .poll(() =>
      dialog.evaluate((el) =>
        [...el.querySelectorAll('div, form')]
          .filter(
            (e) =>
              getComputedStyle(e).overflowX === 'auto' &&
              e.scrollWidth > e.clientWidth,
          )
          .map((e) => `${e.className}: ${e.scrollWidth} > ${e.clientWidth}`),
      ),
    )
    .toEqual([]);
  // Back leaves the picker as it was
  await dialog.getByRole('button', { name: 'Back' }).click();
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await expect(more).toBeFocused();

  // And so does sending
  await correct();
  await dialog.getByLabel('It’s not on the webpage anymore').check();
  await dialog.getByRole('button', { name: 'Send Correction' }).click();
  await expect(page.getByText('Your correction was sent')).toBeVisible();
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
});

test('refuses a post without the robot check', async ({ request }) => {
  const response = await request.post('/api/forms', {
    data: {
      form: 'yarn-request',
      brandName: 'a',
      yarnName: 'b',
      webAddress: 'https://example.test',
    },
  });
  expect(response.status()).toBe(403);
});
