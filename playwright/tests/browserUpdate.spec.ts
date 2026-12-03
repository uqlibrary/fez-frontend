import { expect, test } from '../test';

test('shows the browser incompatibility error above page content when forced', async ({ page }) => {
    await page.goto('/#test-bu');

    const browserError = page.locator('#old-browser-error');
    await expect(browserError).toBeVisible();

    const browserErrorIsTopmostAtCenter = await browserError.evaluate(element => {
        const bounds = element.getBoundingClientRect();
        const topmostElement = document.elementFromPoint(
            bounds.left + bounds.width / 2,
            bounds.top + bounds.height / 2,
        );

        return topmostElement === element || element.contains(topmostElement);
    });

    expect(browserErrorIsTopmostAtCenter).toBe(true);
});
