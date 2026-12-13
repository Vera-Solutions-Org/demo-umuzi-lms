import { expect, test } from "@playwright/test";
import { COURSES } from "../db/seed/seed.mjs";
import { answer, continueAs, fillQuestion, switchPersona } from "./helpers";

// One shared, freshly seeded database (e2e/test-server.mjs). Tests run in order, one at a time.
// These tests create, publish and complete courses, so they never run against a deployed app (BASE_URL).
test.skip(!!process.env.BASE_URL, "Writes data and needs a fresh seed: local test server only. Use smoke.spec.ts for a deploy.");

test.describe("personas", () => {
  test("landing shows both personas and each lands on its own home", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Choose a demo persona" })).toBeVisible();

    await continueAs(page, "learner");
    await expect(page.getByRole("heading", { name: "Your courses" })).toBeVisible();

    await switchPersona(page);
    await continueAs(page, "admin");
    await expect(page.getByRole("heading", { name: "Courses", exact: true })).toBeVisible();
  });

  test("a learner can't open admin pages", async ({ page }) => {
    await continueAs(page, "learner");
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole("heading", { name: "Choose a demo persona" })).toBeVisible();
  });
});

test.describe("learner", () => {
  test("sees only Live courses; a Draft course is not found, even by URL", async ({ page }) => {
    await continueAs(page, "learner");
    const cards = page.getByTestId("course-card");
    await expect(cards).toHaveCount(3);
    await expect(page.getByText("Welcome to Launchpad Works")).toBeVisible();
    await expect(page.getByText("Running an Inclusive Event")).toHaveCount(0);

    await page.goto("/learn/courses/running-an-inclusive-event");
    await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
  });

  // Allowed: the learner reads to the end and submits the exam; Submit stays disabled until every question is answered.
  // Checks that the exam is the final screen and that submitting it completes the course (AC-5, AC-6).
  test("AC-5 · reads one page at a time and completes the course by submitting the exam on the last page", async ({ page }) => {
    await continueAs(page, "learner");
    await page.getByRole("link", { name: /Volunteer Safety Essentials/ }).click();

    const counter = page.getByTestId("page-counter");
    await expect(counter).toHaveText("Page 1 of 5");
    await expect(page.getByRole("button", { name: "Previous" })).toBeDisabled();
    await expect(page.getByRole("heading", { name: "Why safety comes first" })).toBeVisible();

    for (let n = 2; n <= 5; n++) {
      await expect(page.getByTestId("exam")).toHaveCount(0);
      await page.getByRole("button", { name: "Next", exact: true }).click();
      await expect(counter).toHaveText(`Page ${n} of 5`);
    }
    await expect(page.getByRole("heading", { name: "Reporting an incident" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Next", exact: true })).toHaveCount(0);

    await page.getByRole("button", { name: "Previous" }).click();
    await expect(counter).toHaveText("Page 4 of 5");
    await page.getByRole("button", { name: "Next", exact: true }).click();

    // The exam is the final screen: three questions, no Complete button, Submit only once all are answered.
    await expect(page.getByTestId("exam").getByRole("group")).toHaveCount(3);
    await expect(page.getByRole("button", { name: "Complete course" })).toHaveCount(0);
    const submit = page.getByRole("button", { name: "Submit answers" });
    await expect(submit).toBeDisabled();
    await answer(page, "Where should you meet a participant?", "In a centre or an agreed public space");
    await answer(page, "Which account do you use to message a participant?", "Your Launchpad Works account");
    await expect(submit).toBeDisabled();
    await answer(page, "When do you report an incident?", "At the end of the month");
    await expect(submit).toBeEnabled();

    await submit.click();
    await expect(page).toHaveURL(/\/learn\/courses\/volunteer-safety-essentials\/done$/);
    await expect(page.getByText("Course complete", { exact: true })).toBeVisible();

    await page.getByRole("link", { name: "Back to my courses" }).click();
    const card = page.getByTestId("course-card").filter({ hasText: "Volunteer Safety Essentials" });
    await expect(card.getByText(/Completed/)).toBeVisible();
  });

  // Allowed: the result after submitting two of three right. Checks that the done page shows the stored score as a percent (AC-7).
  test("AC-7 · the done page shows the score of the submitted exam", async ({ page }) => {
    await continueAs(page, "learner");
    await page.goto("/learn/courses/volunteer-safety-essentials/done");
    await expect(page.getByText("Course complete", { exact: true })).toBeVisible();
    await expect(page.getByText("Score 67%")).toBeVisible();
  });

  // Refused: a second try. Checks that reopening a submitted course shows the date and score, not the exam (AC-8, Q2).
  test("AC-8 · reopening a submitted course shows its date and score and no Submit button", async ({ page }) => {
    await continueAs(page, "learner");
    await page.getByRole("link", { name: /Volunteer Safety Essentials/ }).click();
    for (let i = 0; i < 4; i++) await page.getByRole("button", { name: "Next", exact: true }).click();
    await expect(page.getByText(/You completed this course on .* · Score 67%/)).toBeVisible();
    await expect(page.getByTestId("exam")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Submit answers" })).toHaveCount(0);
  });

  // Limit: a completion from before exams. Checks that the course shows only its completion date, no score and no exam (AC-7, Q2).
  test("AC-7 · a seeded completion with no score shows only its date", async ({ page }) => {
    await continueAs(page, "learner");
    await page.getByRole("link", { name: /Welcome to Launchpad Works/ }).click();
    for (let i = 0; i < 3; i++) await page.getByRole("button", { name: "Next", exact: true }).click();
    await expect(page.getByText(/You completed this course on/)).toBeVisible();
    await expect(page.getByText(/Score/)).toHaveCount(0);
    await expect(page.getByTestId("exam")).toHaveCount(0);
  });

  test("progress isn't saved: leaving or refreshing starts again at page 1", async ({ page }) => {
    await continueAs(page, "learner");
    await page.getByRole("link", { name: /Protecting Personal Information/ }).click();
    const counter = page.getByTestId("page-counter");
    await page.getByRole("button", { name: "Next", exact: true }).click();
    await page.getByRole("button", { name: "Next", exact: true }).click();
    await expect(counter).toHaveText("Page 3 of 4");

    await page.reload();
    await expect(counter).toHaveText("Page 1 of 4");

    await page.getByRole("button", { name: "Next", exact: true }).click();
    await page.getByRole("link", { name: "All courses" }).click();
    await page.getByRole("link", { name: /Protecting Personal Information/ }).click();
    await expect(counter).toHaveText("Page 1 of 4");
  });

  test("a completed course shows its completion date instead of the Complete button", async ({ page }) => {
    await continueAs(page, "learner");
    await page.getByRole("link", { name: /Welcome to Launchpad Works/ }).click();
    for (let i = 0; i < 3; i++) await page.getByRole("button", { name: "Next", exact: true }).click();
    await expect(page.getByText(/You completed this course on/)).toBeVisible();
    await expect(page.getByRole("button", { name: "Complete course" })).toHaveCount(0);
  });
});

test.describe("admin", () => {
  // Allowed: the seeded Live courses. Checks that each one opens in the exam editor with its seeded exam (AC-4).
  test("AC-4 · each seeded Live course has an exam in the exam editor", async ({ page }) => {
    const live = COURSES.filter((c) => c.status === "live");
    expect(live).toHaveLength(3);
    await continueAs(page, "admin");
    for (const course of live) {
      await page.goto("/admin");
      await page.getByTestId("admin-course-row").filter({ hasText: course.title }).click();
      await page.getByRole("link", { name: "Exam", exact: true }).click();
      await expect(page.getByRole("heading", { name: "Exam", exact: true })).toBeVisible();
      for (const [i, q] of (course.exam ?? []).entries()) {
        await expect(page.getByLabel(`Question ${i + 1}`, { exact: true })).toHaveValue(q.question);
        await expect(page.getByLabel(`Question ${i + 1}: option ${q.correctOption} is correct`)).toBeChecked();
      }
      const count = course.slug === "volunteer-safety-essentials" ? 3 : 2;
      await expect(page.getByLabel(`Question ${count}`, { exact: true })).not.toHaveValue("");
      await expect(page.getByLabel(`Question ${count + 1}`, { exact: true })).toHaveCount(0);
    }
  });

  test("creates a course with rich-text pages, sets it Live, and the learner sees it", async ({ page }) => {
    await continueAs(page, "admin");
    await page.getByRole("link", { name: "New course" }).click();
    await page.getByLabel("Title").fill("Food Bank Shift Basics");
    await page.getByLabel("Summary").fill("Everything you need for your first food bank shift.");
    await page.getByRole("button", { name: "Create course" }).click();
    await expect(page.getByRole("heading", { name: "Food Bank Shift Basics" })).toBeVisible();
    await expect(page.getByText("No pages yet")).toBeVisible();

    // Page 1: bold text and a bulleted list
    await page.getByRole("link", { name: "Add a page" }).click();
    await page.getByLabel("Page header").fill("Before you arrive");
    const editor = page.getByTestId("rich-text-editor");
    await editor.click();
    await page.getByRole("button", { name: "Bold" }).click();
    await page.keyboard.type("Wear closed shoes.");
    await page.getByRole("button", { name: "Bold" }).click();
    await page.keyboard.press("Enter");
    await page.getByRole("button", { name: "Bulleted list" }).click();
    await page.keyboard.type("Bring water");
    await page.keyboard.press("Enter");
    await page.keyboard.type("Sign in at the desk");
    await page.getByRole("button", { name: "Add page" }).click();
    await expect(page.getByTestId("page-list").getByText("Before you arrive")).toBeVisible();

    // Page 2
    await page.getByRole("link", { name: "Add page" }).click();
    await page.getByLabel("Page header").fill("During your shift");
    await page.getByTestId("rich-text-editor").click();
    await page.keyboard.type("Ask your shift lead if anything is unclear.");
    await page.getByRole("button", { name: "Add page" }).click();
    await expect(page.getByTestId("page-list").getByRole("listitem")).toHaveCount(2);

    // No exam yet, so it can't go Live (AC-4)
    await page.getByRole("switch", { name: "Live" }).click();
    await expect(page.getByText("Add an exam before setting the course Live.")).toBeVisible();

    // Write a one-question exam in the editor
    await page.getByRole("link", { name: "Exam", exact: true }).click();
    await fillQuestion(page, 1, "Who do you ask if anything is unclear?", ["Nobody", "Your shift lead", "A visitor", "The delivery driver"], 2);
    await page.getByRole("button", { name: "Save exam" }).click();
    await expect(page.getByText("Exam saved.")).toBeVisible();
    await page.getByRole("link", { name: "Food Bank Shift Basics" }).click();

    // Go Live
    await page.getByRole("switch", { name: "Live" }).click();
    await expect(page.getByText("The course is Live. Learners can see it now.")).toBeVisible();

    // The learner sees it, with the formatting
    await switchPersona(page);
    await continueAs(page, "learner");
    await page.getByRole("link", { name: /Food Bank Shift Basics/ }).click();
    await expect(page.getByTestId("page-counter")).toHaveText("Page 1 of 2");
    await expect(page.locator("article strong", { hasText: "Wear closed shoes." })).toBeVisible();
    await expect(page.locator("article li", { hasText: "Sign in at the desk" })).toBeVisible();
    await page.getByRole("button", { name: "Next", exact: true }).click();
    await expect(page.getByRole("heading", { name: "During your shift" })).toBeVisible();
    await expect(page.getByRole("group", { name: "Who do you ask if anything is unclear?" })).toBeVisible();
  });

  test("can't set a course with no pages Live", async ({ page }) => {
    await continueAs(page, "admin");
    await page.getByTestId("admin-course-row").filter({ hasText: "Grant Reporting Basics" }).click();
    await page.getByRole("switch", { name: "Live" }).click();
    await expect(page.getByText("Add at least one page before setting the course Live.")).toBeVisible();
    await page.reload();
    await expect(page.getByRole("switch", { name: "Live" })).not.toBeChecked();
  });

  // Allowed: an admin writes a two-question exam. Checks that the exam editor saves it and opens with it again (AC-1).
  test("AC-1 · writes a two-question exam, saves it and sees it again after a refresh", async ({ page }) => {
    await continueAs(page, "admin");
    await page.getByTestId("admin-course-row").filter({ hasText: "Running an Inclusive Event" }).click();
    await page.getByRole("link", { name: "Exam", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Exam", exact: true })).toBeVisible();

    await fillQuestion(page, 1, "Where should the event be held?", ["Up a flight of stairs", "Somewhere step-free", "At a volunteer's home", "Wherever is cheapest"], 2);
    await page.getByRole("button", { name: "Add question" }).click();
    await fillQuestion(page, 2, "Which food options should be labelled?", ["None of them", "Only the desserts", "Vegetarian, vegan and halal", "Only the drinks"], 3);
    await page.getByRole("button", { name: "Save exam" }).click();
    await expect(page.getByText("Exam saved.")).toBeVisible();

    await page.reload();
    await expect(page.getByLabel("Question 1", { exact: true })).toHaveValue("Where should the event be held?");
    await expect(page.getByLabel("Question 1, option 2", { exact: true })).toHaveValue("Somewhere step-free");
    await expect(page.getByLabel("Question 1: option 2 is correct")).toBeChecked();
    await expect(page.getByLabel("Question 2", { exact: true })).toHaveValue("Which food options should be labelled?");
    await expect(page.getByLabel("Question 2: option 3 is correct")).toBeChecked();
    await expect(page.getByLabel("Question 3", { exact: true })).toHaveCount(0);
  });

  // Refused: an empty option. Checks that saving shows the rule's reason and keeps the saved exam unchanged (AC-1, AC-3).
  test("AC-3 · saving an exam with an empty option shows the reason and changes nothing", async ({ page }) => {
    await continueAs(page, "admin");
    await page.getByTestId("admin-course-row").filter({ hasText: "Running an Inclusive Event" }).click();
    await page.getByRole("link", { name: "Exam", exact: true }).click();
    await page.getByLabel("Question 2, option 4", { exact: true }).fill("");
    await page.getByRole("button", { name: "Save exam" }).click();
    await expect(page.getByRole("alert").filter({ hasText: "Question 2, option 4 is empty." })).toBeVisible();

    await page.reload();
    await expect(page.getByLabel("Question 2, option 4", { exact: true })).toHaveValue("Only the drinks");
  });

  // Limit: five questions. Checks that the exam editor lets an admin add up to five questions and no more (AC-2).
  test("AC-2 · the Add question button is disabled at five questions", async ({ page }) => {
    await continueAs(page, "admin");
    await page.getByTestId("admin-course-row").filter({ hasText: "Running an Inclusive Event" }).click();
    await page.getByRole("link", { name: "Exam", exact: true }).click();
    const add = page.getByRole("button", { name: "Add question" });
    for (let n = 3; n <= 5; n++) {
      await expect(add).toBeEnabled();
      await add.click();
      await expect(page.getByLabel(`Question ${n}`, { exact: true })).toBeVisible();
    }
    await expect(add).toBeDisabled();
  });

  test("reorders pages, and learners read them in the new order", async ({ page }) => {
    await continueAs(page, "admin");
    await page.getByTestId("admin-course-row").filter({ hasText: "Running an Inclusive Event" }).click();
    const rows = page.getByTestId("page-list").getByRole("listitem");
    await expect(rows.nth(2)).toContainText("On the day");

    await page.getByRole("button", { name: 'Move "On the day" up' }).click();
    await expect(rows.nth(1)).toContainText("On the day");
    await expect(rows.nth(2)).toContainText("Timing and food");

    await page.getByRole("switch", { name: "Live" }).click();
    await expect(page.getByText("The course is Live. Learners can see it now.")).toBeVisible();

    await switchPersona(page);
    await continueAs(page, "learner");
    await page.getByRole("link", { name: /Running an Inclusive Event/ }).click();
    await page.getByRole("button", { name: "Next", exact: true }).click();
    await expect(page.getByRole("heading", { name: "On the day" })).toBeVisible();
  });

  test("edits and deletes a page; the rest are renumbered", async ({ page }) => {
    await continueAs(page, "admin");
    await page.getByTestId("admin-course-row").filter({ hasText: "Food Bank Shift Basics" }).click();
    await page.getByRole("link", { name: 'Edit "During your shift"' }).click();
    await page.getByLabel("Page header").fill("On shift");
    await page.getByRole("button", { name: "Save page" }).click();
    await expect(page.getByText("Page saved.")).toBeVisible();

    await page.getByRole("link", { name: "Food Bank Shift Basics" }).click();
    await page.getByRole("button", { name: 'Delete "Before you arrive"' }).click();
    await page.getByRole("button", { name: "Delete page" }).click();
    const rows = page.getByTestId("page-list").getByRole("listitem");
    await expect(rows).toHaveCount(1);
    await expect(rows.first()).toContainText("1");
    await expect(rows.first()).toContainText("On shift");
  });
});
