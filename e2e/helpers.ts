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

/** Picks an option for one question of the learner's exam, by the question's and the option's text. */
export async function answer(page: Page, question: string, option: string) {
  await page.getByRole("group", { name: question }).getByLabel(option, { exact: true }).check();
}

/** Picks the first option of every question of the learner's exam. */
export async function answerAllFirst(page: Page) {
  const groups = page.getByTestId("exam").getByRole("group");
  for (let i = 0; i < (await groups.count()); i++) await groups.nth(i).getByRole("radio").first().check();
}

export async function switchPersona(page: Page) {
  await page.getByTestId("persona-menu").click();
  await page.getByRole("menuitem", { name: "Switch persona" }).click();
  await expect(page).toHaveURL(/\/$/);
}
