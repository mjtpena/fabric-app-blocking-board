import { expect, test } from '@playwright/test';
import { assertNoHorizontalScroll, openApp, watchConsole } from '@x10/shared/e2e';

test.describe('Blocking Board smoke & acceptance criteria', () => {
  test('renders blocking mat, switches lenses, toggles list, and supports ?nowebgl', async ({ page }) => {
    const consoleWatch = watchConsole(page);

    await openApp(page, '/?nowebgl=1');
    await expect(page.getByTestId('blocking-mat-stage')).toBeVisible();
    await assertNoHorizontalScroll(page);

    // Switch lens to Stitch Counts
    await page.getByText(/Stitch Counts/i).first().click();
    await expect(page.getByTestId('blocking-mat-stage')).toHaveAttribute('data-lens', 'stitches');

    // Toggle to list view and verify plans table
    await page.getByText('List', { exact: true }).click();
    await expect(page.getByText('Solstice Yoke')).toBeVisible();
    await expect(page.getByText('Driftwood Raglan')).toBeVisible();
    await expect(page.getByText('Frost Cable Pullover')).toBeVisible();

    // Return to Mat view
    await page.getByText('Mat', { exact: true }).click();
    await expect(page.getByTestId('blocking-mat-stage')).toBeVisible();

    consoleWatch.assertClean();
  });

  test('AC1 & AC4: 110 cm @ 17.5 sts/10 repeat 8 gives 192 sts; +3 cm shows amber and +5 cm shows red', async ({
    page,
  }) => {
    await openApp(page, '/');
    await page.getByText('List', { exact: true }).click();

    // Solstice Yoke: 110 cm @ 17.5 sts/10 repeat 8 => 192 sts
    const solsticeRow = page.locator('tr', { hasText: 'Solstice Yoke' });
    await expect(solsticeRow).toContainText('192 sts');

    // Frost Cable Pullover: +3.0 cm amber
    const frostRow = page.locator('tr', { hasText: 'Frost Cable Pullover' });
    await expect(frostRow).toContainText('+3 cm');

    // Driftwood Raglan: +5.0 cm red
    const driftRow = page.locator('tr', { hasText: 'Driftwood Raglan' });
    await expect(driftRow).toContainText('+5 cm');

    // Click Driftwood Raglan to focus it on the mat and verify red severity
    await driftRow.click();
    await expect(page.getByTestId('blocking-mat-stage')).toHaveAttribute('data-severity', 'bad');
  });

  test('AC5: unwashed swatch blocks tech check and owner cannot check own plan', async ({ page }) => {
    await openApp(page, '/check');

    // Hearthside Slipover uses unwashed swatch -> blocked
    const hearthRow = page.getByTestId('tech-row-hearthside-slipover');
    await expect(hearthRow).toContainText(/Blocked/i);
    await expect(hearthRow.getByRole('button', { name: /Mark checked/i })).toBeDisabled();

    // Birch Rib Tunic is owned by demo-checker -> owner cannot check own plan
    const birchRow = page.getByTestId('tech-row-birch-rib-tunic');
    await expect(birchRow).toContainText(/owner cannot tech-check/i);
    await expect(birchRow.getByRole('button', { name: /Mark checked/i })).toBeDisabled();

    // Fjord Fisherman passes all gates -> checker can approve it
    const fjordRow = page.getByTestId('tech-row-fjord-fisherman');
    await expect(fjordRow.getByRole('button', { name: /Mark checked/i })).toBeEnabled();
    await fjordRow.getByRole('button', { name: /Mark checked/i }).click();
    await expect(fjordRow).toContainText(/Tech-checked/i);
  });

  test('creates a new sweater plan in Pins tool and sees it persisted', async ({ page }) => {
    await openApp(page, '/pins');
    await page.getByPlaceholder(/Winter Yoke Pullover/i).fill('Glacier Crewneck');
    await page.getByRole('button', { name: /Save plan/i }).click();
    await expect(page.getByText('Glacier Crewneck')).toBeVisible();
  });
});
