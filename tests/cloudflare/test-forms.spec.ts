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
  context,
}) => {
  const note = `note ${Date.now()}`;
  await page.goto('/yarn-colorway-finder');
  await page.getByRole('button', { name: /^More/ }).first().click();
  const opened = context.waitForEvent('page');
  await page.getByRole('menuitem', { name: /Suggest a Correction/ }).click();
  const form = await opened;
  const send = form.getByRole('button', { name: 'Send Correction' });
  await expect(send).toBeDisabled();
  await form.getByLabel('The color looks wrong').check();
  await expect(send).toBeDisabled();
  await form.getByLabel('How is it different?').fill(note);
  await send.click();
  await expect(form).toHaveURL(/thank-you/);
  await emailWith(request, note).toMatch(/^Yarn Correction: color, /);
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
