import { Locator } from '@playwright/test';

/** Where each one is, in whole pixels. */
export function places(...locators: Locator[]) {
  return Promise.all(
    locators.map(async (locator) => {
      const box = await locator.first().boundingBox();
      if (!box) throw new Error(`${locator} is not visible`);
      return [box.x, box.y, box.width, box.height].map(Math.round);
    }),
  );
}
