import { expect, test, type Page } from '@playwright/test';

/** The colorway results, as cards or list rows (not the filter chips) */
const colorways = (page: Page) =>
  page.locator('li:not([aria-label="Filters on"] > li)');

/** A card's or row's "more" (⋮) button, which opens its link and copy options */
const moreMenuButtons = (page: Page) =>
  page.getByRole('button', { name: /^More for / });

/** The View menu: the sorts, Show as list and the like, and the filters */
const openView = async (page: Page) => {
  await page.getByRole('button', { name: /^View/ }).click();
  const menu = page.getByRole('menu');
  await expect(menu).toBeVisible();
  return menu;
};

/** A sort in the View menu; the current one's name says if it's reversed */
const sortItem = (page: Page, name: string | RegExp) =>
  page.getByRole('menuitemradio', {
    name: typeof name === 'string' ? new RegExp(`^${name}`) : name,
  });

/** Switch the results to the list, in the View menu */
const showList = async (page: Page) => {
  const menu = await openView(page);
  const list = menu.getByRole('menuitemcheckbox', { name: 'Show as list' });
  await list.click();
  await expect(list).toHaveAttribute('aria-checked', 'true');
  await page.keyboard.press('Escape');
  await expect(menu).toBeHidden();
};

/** Search by colorway name, the field beside Yarn */
const searchByName = async (page: Page, name: string) => {
  await page.getByPlaceholder('e.g., Wisteria, Cream').fill(name);
};

test.describe('Yarn Colorway Finder', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/yarn-colorway-finder');
    // The colorways load once the page does, and opening View or
    // typing before then is lost
    await expect(colorways(page).first()).toBeVisible();
  });

  test('Page loads successfully', async ({ page }) => {
    await expect(page).toHaveTitle('Yarn Colorway Finder');
    await expect(page.getByText('Find Yarn by Color')).toBeVisible();
    await expect(page.getByText('Search by Color')).toBeVisible();
  });

  test('Search by Color Name works', async ({ page }) => {
    await searchByName(page, 'Cream');

    // Wait for results to update - looking for a result that contains "Cream"
    await expect(
      colorways(page).filter({ hasText: 'Cream' }).first(),
    ).toBeVisible();
  });

  test('Search by Hex Code works', async ({ page }) => {
    const hexInput = page.getByPlaceholder('e.g., pink, #c3f4d2');
    await expect(hexInput).toBeVisible();
    // Use a hex code close to "Cream" (#FFFDD0) to ensure we get matches
    await hexInput.fill('#FFFDD0');
    // The color is read as it's typed (on key up)
    await hexInput.press('End');

    // Verify that the hex input value updates
    await expect(hexInput).toHaveValue('#FFFDD0');

    // Verify results are filtered/sorted by color match
    // We expect "Cream" to be one of the top results
    await expect(
      colorways(page).filter({ hasText: 'Cream' }).first(),
    ).toBeVisible();

    // Also check for the match percentage text which appears when searching by hex
    // await expect(page.getByText(/Match/).first()).toBeVisible();
  });

  test("A card's more menu has its link and copy options", async ({ page }) => {
    await searchByName(page, 'Cream');
    const more = moreMenuButtons(page).first();
    await more.click();

    const link = page.getByRole('menuitem', {
      name: /View on |View this colorway/,
    });
    await expect(link).toBeVisible();
    await expect(link).toHaveAttribute('target', '_blank');
    await expect(
      page.getByRole('menuitem', { name: /Copy name/ }),
    ).toBeVisible();
    await expect(
      page.getByRole('menuitem', { name: /Copy hex #/ }),
    ).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(link).toBeHidden();
    await expect(more).toBeFocused();
  });

  test("The more menu's link opens by keyboard", async ({ page, context }) => {
    // Don't load the shop itself, just see that the new tab opens
    await context.route(/^https?:\/\/(?!localhost)/, (route) => route.abort());
    await searchByName(page, 'Cream');
    await moreMenuButtons(page).first().focus();
    await page.keyboard.press('Enter');
    const link = page.getByRole('menuitem', {
      name: /View on |View this colorway/,
    });
    await expect(link).toBeVisible();

    const popup = context.waitForEvent('page');
    await link.focus();
    await page.keyboard.press('Enter');
    await popup;
  });

  test('List view rows have the more menu', async ({ page }) => {
    await searchByName(page, 'Cream');
    await showList(page);
    await expect(
      colorways(page).filter({ hasText: 'Cream' }).first(),
    ).toBeVisible();
    await moreMenuButtons(page).first().click();
    await expect(
      page.getByRole('menuitem', {
        name: /View on |View this colorway/,
      }),
    ).toBeVisible();
    await expect(
      page.getByRole('menuitem', { name: /Copy hex #/ }),
    ).toBeVisible();
  });

  test('A color search sorts by best match, and other sorts can be chosen', async ({
    page,
  }) => {
    const colorInput = page.getByPlaceholder('e.g., pink, #c3f4d2');
    await colorInput.fill('#FFFDD0');
    // The color is read as it's typed (on key up)
    await colorInput.press('End');
    await expect(page.getByText(/close match/)).toBeVisible();

    await openView(page);
    await expect(sortItem(page, 'Best match')).toHaveAttribute(
      'aria-checked',
      'true',
    );
    await sortItem(page, 'Lightness').click();

    // The current sort chosen again reverses it, and Reverse stays on when
    // the sort changes
    await openView(page);
    await sortItem(page, 'Lightness').click();
    await openView(page);
    await expect(sortItem(page, 'Lightness, reversed')).toHaveAttribute(
      'aria-checked',
      'true',
    );
    await sortItem(page, 'Name').click();
    await openView(page);
    await expect(sortItem(page, 'Name, reversed')).toHaveAttribute(
      'aria-checked',
      'true',
    );
  });

  test('Show More adds to the end without moving the first colorways', async ({
    page,
  }) => {
    await openView(page);
    // Without a color, it sorts by yarn
    await expect(
      page.getByRole('menuitemradio', { name: 'Yarn', exact: true }),
    ).toHaveAttribute('aria-checked', 'true');
    await expect(sortItem(page, 'Best match')).toHaveCount(0);
    await sortItem(page, 'Lightness').click();

    const first = await colorways(page).first().textContent();
    const shown = await colorways(page).count();
    await page.getByRole('button', { name: 'Show More' }).click();
    await expect(colorways(page)).toHaveCount(shown * 2);
    expect(await colorways(page).first().textContent()).toBe(first);
  });

  test('A shared link keeps its sort', async ({ page }) => {
    await page.goto('/yarn-colorway-finder?n=Cream&s=name&r=1');
    await openView(page);
    await expect(sortItem(page, 'Name, reversed')).toHaveAttribute(
      'aria-checked',
      'true',
    );
  });
});
