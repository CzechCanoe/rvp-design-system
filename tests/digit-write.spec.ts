import { test, expect } from '@playwright/test';

/**
 * Cost of one digit write, measured in a real Chromium trace: how many layout objects one write dirties and
 * how many layouts three writes in one frame cost. A digit write must not grow the layout work of the page
 * (it was 20 dirty objects of about 660 in the live page story, the whole chain from the text to the document,
 * until the digits became a size- and layout-contained layer over an invisible in-flow copy: Blink needs size
 * and layout containment together to make a layout root; containment on the inline element or on an ancestor
 * did not shorten the chain).
 */
test.describe('digit write cost', () => {
  test.skip(({ browserName }) => browserName !== 'chromium', 'tracing is Chromium only');

  test('three running times written in one frame cost one layout of a bounded number of objects', async ({
    page,
    browser,
  }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    await page.goto('/iframe.html?id=live--running&viewMode=story');
    await page.waitForSelector('.csk-running-time');
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(300);
    expect(await page.locator('.csk-running-time').count()).toBeGreaterThanOrEqual(3);

    await browser.startTracing(page, { categories: ['devtools.timeline', 'disabled-by-default-devtools.timeline'] });
    await page.evaluate(async () => {
      const digits = [...document.querySelectorAll('.csk-running-time .csk-time-value')];
      for (let frame = 0; frame < 5; frame++) {
        digits.forEach((el, k) => {
          // The digits live in a layer over the invisible copy that gives the box its size.
          (el.querySelector('.csk-time-value__live')!.firstChild as Text).nodeValue = `${40 + k}.${frame}`;
        });
        await new Promise((resolve) => requestAnimationFrame(resolve));
      }
    });
    const events = JSON.parse((await browser.stopTracing()).toString()).traceEvents as Array<{
      name: string;
      ph: string;
      args: {
        beginData?: { dirtyObjects: number; totalObjects: number };
        endData?: { layoutRoots: Array<{ nodeName: string }> };
      };
    }>;
    const layouts = events.filter((e) => e.name === 'Layout' && e.ph === 'X');

    // One layout per frame for all three writes, not one per write.
    expect(layouts.length).toBeLessThanOrEqual(5);
    expect(layouts.length).toBeGreaterThanOrEqual(1);
    for (const layout of layouts) {
      const { dirtyObjects } = layout.args.beginData!;
      // Each written digit layer is its own layout root (two objects: the layer and its text), so three writes
      // dirty a handful of objects, and the root is not the document.
      expect(dirtyObjects).toBeLessThanOrEqual(12);
      for (const root of layout.args.endData!.layoutRoots) expect(root.nodeName).not.toBe('#document');
    }
  });
});
