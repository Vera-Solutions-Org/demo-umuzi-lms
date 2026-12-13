import { expect, type Page } from "@playwright/test";

export const ADMIN = "Sam Ortiz";
export const LEARNER = "Maya Thompson";

/** "Logs in" by picking a demo persona on the landing page. */
export async function continueAs(page: Page, who: "admin" | "learner") {
  await page.goto("/");
  const name = who === "admin" ? ADMIN : LEARNER;
  await page.getByRole("button", { name: new RegExp(`Continue as ${name}`) }).click();
  await expect(page).toHaveURL(who === "admin" ? /\/admin$/ : /\/learn$/);
}

/** Fills question n (from 1) in the admin's exam editor and marks one option (from 1) correct. */
export async function fillQuestion(page: Page, n: number, question: string, options: string[], correct: number) {
  await page.getByLabel(`Question ${n}`, { exact: true }).fill(question);
  for (const [i, text] of options.entries()) await page.getByLabel(`Question ${n}, option ${i + 1}`, { exact: true }).fill(text);
  await page.getByLabel(`Question ${n}: option ${correct} is correct`).check();
}

export async function switchPersona(page: Page) {
  await page.getByTestId("persona-menu").click();
  await page.getByRole("menuitem", { name: "Switch persona" }).click();
  await expect(page).toHaveURL(/\/$/);
}
