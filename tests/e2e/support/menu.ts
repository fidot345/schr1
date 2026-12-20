import type { Locator, Page } from "@playwright/test";

/*
 * The menu of the site opens over the whole window from "Menü" in the
 * header at every width (decision 15, session 79). Until then the header
 * of a computer had the pages and DE | EN in its row, and the tests
 * clicked them there.
 */

/** Opens the menu of the page and returns it. */
export async function openMenu(page: Page): Promise<Locator> {
  const english = (await page.locator("html").getAttribute("lang")) === "en";
  await page
    .locator("body > header")
    .getByRole("button", { name: english ? "Menu" : "Menü", exact: true })
    .click();
  const menu = page.getByRole("dialog", { name: english ? "Menu" : "Menü" });
  await menu.waitFor({ state: "visible" });
  return menu;
}

/** Follows a link of the menu: a page, or the other language ("EN – English"). */
export async function followMenuLink(page: Page, name: string): Promise<void> {
  const menu = await openMenu(page);
  await menu.getByRole("link", { name, exact: true }).click();
}
