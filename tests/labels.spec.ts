import { test, expect } from '@playwright/test';
import { applyQuarantine } from './quarantine';

/**
 * Functional checks of #103 in a real browser: the arrow of an upstream gate and the texts supplied by the
 * application. No screenshots here.
 */

applyQuarantine(test);

const story = (id: string) => `/iframe.html?id=${id}&viewMode=story`;

test.describe('Upstream gate', () => {
  test('is marked by an up arrow, without italics or underline, on every tone', async ({ page }) => {
    await page.goto(story('components-gategrid--upstream-gates'));
    const upstream = page.locator('#storybook-root .csk-penalty-chip--upstream');
    await expect(upstream).toHaveCount(12);
    for (const chip of await upstream.all()) {
      const style = await chip.evaluate((el) => {
        const own = getComputedStyle(el);
        const arrow = getComputedStyle(el, '::before');
        return {
          fontStyle: own.fontStyle,
          underline: own.textDecorationLine,
          arrow: arrow.content,
        };
      });
      expect(style.fontStyle).toBe('normal');
      expect(style.underline).toBe('none');
      expect(style.arrow).toBe('"↑"');
    }
    const plain = page.locator('#storybook-root .csk-penalty-chip--gate:not(.csk-penalty-chip--upstream)').first();
    expect(await plain.evaluate((el) => getComputedStyle(el, '::before').content)).toBe('none');
  });

  test('the accessible name says upstream, in the language the application supplied', async ({ page }) => {
    await page.goto(story('components-gategrid--upstream-gates-english'));
    const root = page.locator('#storybook-root');
    await expect(root.getByRole('group', { name: 'Gate penalties' })).toBeVisible();
    await expect(root.getByRole('img', { name: 'Gate 4: 2 s, upstream' })).toBeVisible();
    await expect(root.getByRole('img', { name: 'Gate 3: 2 s' })).toBeVisible();
  });
});

test.describe('Texts supplied by the application', () => {
  test('a component set in a second language shows no Czech default', async ({ page }) => {
    await page.goto(story('context-labels-in-use--second-language'));
    const root = page.locator('#storybook-root');
    await expect(root.getByRole('link', { name: /Races/ })).toBeVisible();
    await expect(root.getByRole('columnheader', { name: 'Athlete' }).first()).toBeVisible();
    await expect(root.getByRole('navigation', { name: 'Pagination' })).toBeVisible();
    const czech = ['Závody', 'Závodník', 'Oddíl', 'Výsledek', 'Ztráta', 'Předběžné', 'Oficiální', 'aktualizováno', 'Na trati', 'v cíli'];
    const text = (await root.innerText()) + (await root.evaluate((el) => el.innerHTML));
    for (const word of czech) expect(text, word).not.toContain(word);
  });
});
