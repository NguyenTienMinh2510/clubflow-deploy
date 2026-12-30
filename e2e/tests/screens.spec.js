// Every screen opens directly, has one heading, logs no error and fits phones, tablets and laptops.
import { expect, test } from "@playwright/test";
import { vi } from "../../client/src/locales/vi/index.js";
import { CV, screenshot, signIn } from "./helpers.js";

const SCREENS = {
  visitor: ["/", "/campaign", "/sign-in", "/sign-up", "/no-such-page"],
  exec: [
    "/executive",
    "/executive/campaign",
    "/executive/campaigns/new",
    "/executive/campaigns/sab-2026/edit",
    "/executive/campaigns/sab-2026/publish",
    "/executive/interview-setup",
    "/executive/applications?campaignId=sab-2026",
    "/executive/applications?campaignId=sab-2026&applicationId=A01",
    "/executive/schedule",
    "/executive/schedule/confirm",
    "/executive/results",
  ],
  studenta: [
    "/applicant",
    "/applicant/applications",
    "/applicant/applications/A01",
    "/applicant/apply?campaignId=sab-2026&positionId=p-events",
    "/applicant/notifications",
  ],
  "int-content": ["/interviewer", "/interviewer/interviews"],
};

// Visible English sentences that have a Vietnamese translation, so they were not passed through t()
const leftovers = (page) =>
  page.evaluate(
    (known) => {
      const english = new Set(known);
      const found = new Set();
      const texts = document.createTreeWalker(
        document.body,
        NodeFilter.SHOW_TEXT,
      );
      while (texts.nextNode()) found.add(texts.currentNode.textContent.trim());
      for (const element of document.querySelectorAll(
        "[aria-label], [placeholder], [title]",
      ))
        for (const name of ["aria-label", "placeholder", "title"])
          found.add(element.getAttribute(name));
      return [...found].filter((text) => english.has(text));
    },
    Object.keys(vi).filter((english) => vi[english] !== english),
  );

const RUNS = ["en-US", "vi-VN"].flatMap((locale) =>
  Object.entries(SCREENS).map(([account, paths]) => [locale, account, paths]),
);
for (const [locale, account, paths] of RUNS) {
  test(`${account} screens fit 360, 768 and 1280 px (${locale})`, async ({
    browser,
  }, testInfo) => {
    const page =
      account === "visitor"
        ? await (await browser.newContext({ locale })).newPage()
        : await signIn(browser, account);
    const problems = [];
    page.on(
      "console",
      (message) =>
        message.type() === "error" &&
        problems.push(`${page.url()}: ${message.text()}`),
    );
    if (locale === "vi-VN" && account !== "visitor")
      await page.evaluate(() =>
        localStorage.setItem("clubflow.language", "vi"),
      );
    for (const path of paths) {
      await page.goto(path);
      await page.waitForLoadState("networkidle");
      expect
        .soft(
          await page.getByRole("heading", { level: 1 }).count(),
          `${path}: headings`,
        )
        .toBe(1);
      await expect
        .soft(
          page.getByRole("button", { name: /^(Retry|Thử lại)$/ }),
          `${path}: load error`,
        )
        .toHaveCount(0);
      if (locale === "vi-VN")
        expect
          .soft(await leftovers(page), `${path}: still in English`)
          .toEqual([]);
      for (const width of [360, 768, 1280]) {
        await page.setViewportSize({ width, height: 900 });
        const scrollWidth = await page.evaluate(
          () => document.documentElement.scrollWidth,
        );
        expect
          .soft(scrollWidth, `${path} at ${width}px`)
          .toBeLessThanOrEqual(width);
        expect
          .soft(
            (await page.locator(".site-header").boundingBox()).height,
            `${path}: menu in one row`,
          )
          .toBeLessThan(90);
        if (width !== 768)
          await screenshot(page, testInfo, `${path} ${width}px ${locale}`);
      }
    }
    expect(problems).toEqual([]);
  });
}

test("a protected screen asks for sign-in, then opens; another role is refused", async ({
  browser,
}) => {
  const visitor = await (await browser.newContext()).newPage();
  await visitor.goto("/executive/results");
  await expect(visitor).toHaveURL(/\/sign-in$/);

  const student = await signIn(browser, "studenta");
  await student.goto("/executive/results");
  await expect(student).toHaveURL(/\/applicant$/);
});

test("sign-in keeps the e-mail after a wrong password, and Google says it is not connected", async ({
  page,
}) => {
  await page.goto("/sign-in");
  await page.getByLabel("E-mail").fill("exec@clubflow.test");
  await page.getByLabel("Password").fill("wrong");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("not correct");
  await expect(page.getByLabel("E-mail")).toHaveValue("exec@clubflow.test");
  await page.getByRole("button", { name: "Sign in with Google" }).click();
  await expect(page.getByText("Google is not connected yet.")).toBeVisible();
});

test("applicant availability grid supports click, drag, keyboard, select/clear all and fits 360/768/1280 px", async ({
  browser,
}, testInfo) => {
  const page = await signIn(browser, "studenta");
  await page.goto("/applicant/apply?campaignId=sab-2026&positionId=p-events");
  await page.getByRole("button", { name: "Next" }).click();
  await page.getByLabel("CV (PDF)").setInputFiles(CV);
  await page
    .getByLabel("Motivation statement")
    .fill("I enjoy coordinating campus events.");
  await page.getByRole("button", { name: "Next" }).click();

  const summary = page.locator(".selection-total");
  await expect(summary).toHaveText("0 windows selected");
  await expect(page.getByRole("button", { name: "Clear all" })).toBeDisabled();

  for (const width of [360, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    const scrollWidth = await page.evaluate(
      () => document.documentElement.scrollWidth,
    );
    expect
      .soft(scrollWidth, `step3 empty at ${width}px`)
      .toBeLessThanOrEqual(width);
    if (width !== 768)
      await screenshot(page, testInfo, `apply-step3-empty-${width}px`);
  }

  // Trigger validation error with fewer than 3 windows selected
  await page.getByRole("button", { name: "Submit application" }).click();
  await expect(
    page.getByText("Choose at least three distinct offered windows."),
  ).toBeVisible();
  await expect(page.locator(".time-grid-rows").first()).toHaveAttribute(
    "aria-invalid",
    "true",
  );

  for (const width of [360, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    const scrollWidth = await page.evaluate(
      () => document.documentElement.scrollWidth,
    );
    expect
      .soft(scrollWidth, `step3 error at ${width}px`)
      .toBeLessThanOrEqual(width);
    if (width !== 768)
      await screenshot(page, testInfo, `apply-step3-error-${width}px`);
  }

  // Hour click, mouse drag, and keyboard toggle
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.getByRole("button", { name: /09:00 windows/ }).click();
  await expect(summary).toHaveText("3 windows selected: 09:00 – 10:00");

  const cell1000 = page.getByRole("button", { name: "10:00 – 10:20" });
  const cell1020 = page.getByRole("button", { name: "10:20 – 10:40" });
  await cell1000.hover();
  await page.mouse.down();
  await cell1020.hover();
  await page.mouse.up();
  await expect(summary).toHaveText("5 windows selected: 09:00 – 10:40");

  await cell1020.press("Space");
  await expect(summary).toHaveText("4 windows selected: 09:00 – 10:20");

  for (const width of [360, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    const scrollWidth = await page.evaluate(
      () => document.documentElement.scrollWidth,
    );
    expect
      .soft(scrollWidth, `step3 chosen at ${width}px`)
      .toBeLessThanOrEqual(width);
    if (width !== 768)
      await screenshot(page, testInfo, `apply-step3-chosen-${width}px`);
  }

  // Select all and Clear all
  await page.getByRole("button", { name: "Select all" }).click();
  await expect(summary).toHaveText("9 windows selected: 09:00 – 12:00");
  await expect(page.getByRole("button", { name: "Select all" })).toBeDisabled();
  await page.getByRole("button", { name: "Clear all" }).click();
  await expect(summary).toHaveText("0 windows selected");
});

async function checkPanel(page, trigger, name, testInfo) {
  for (const width of [360, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await trigger.evaluate((button) =>
      button.scrollIntoView({ block: "center", inline: "center" }),
    );
    await trigger.click();
    const panel = page.locator(":popover-open");
    await expect(panel.locator("input:focus")).toBeVisible();
    const box = await panel.boundingBox();
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(width);
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.y + box.height).toBeLessThanOrEqual(900);
    await page.screenshot({
      path: testInfo.outputPath(`${name}-${width}.png`),
    });
    await page.keyboard.press("Escape");
    await expect(trigger).toBeFocused();
  }
}

test("the schedule table filters by name, position and status", async ({
  browser,
}, testInfo) => {
  const page = await signIn(browser, "exec");
  await page.goto("/executive/schedule?campaignId=sab-2026");
  await page.getByRole("button", { name: "Generate Draft" }).click();
  const slots = page
    .getByRole("region", { name: "Interview slots" })
    .locator("tbody tr");
  const application = page.getByRole("button", {
    name: /^Filter by Application/,
  });
  const search = page.getByRole("searchbox", { name: "Search" });
  await expect(slots).not.toHaveCount(0);
  const total = await slots.count();
  await checkPanel(page, application, "schedule", testInfo);

  await application.click();
  await expect(search).toBeFocused();
  await search.fill("nguyen hoai an");
  await expect(slots).toHaveCount(2);
  await page.getByRole("radio", { name: "Communications Officer" }).click();
  await expect(application).toBeFocused();
  await expect(slots).toHaveCount(1);
  await expect(slots).toContainText("A02");
  await slots.getByRole("button").click();
  await application.click();
  await search.fill("nobody");
  await page.keyboard.press("Escape");
  await expect(application).toBeFocused();
  await expect(slots).toContainText("A02"); // still being edited
  await slots.getByRole("button", { name: "Cancel edit" }).click();
  await expect(slots).toHaveText("No interview matches these filters.");
  await page.getByRole("button", { name: "Clear filters" }).click();
  await expect(slots).toHaveCount(total);
  await page.getByRole("button", { name: /Conflict$/ }).click();
  await expect(
    page.getByRole("status").filter({ hasText: `of ${total} interviews` }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Filter by Status, on" }).click();
  await expect(page.getByRole("radio", { name: "Conflict" })).toBeChecked();
  await page.getByRole("radio", { name: "All statuses" }).click();
  await expect(slots).toHaveCount(total);
});

test("screening filters, removes a chip and sorts in the headers", async ({
  browser,
}, testInfo) => {
  const page = await signIn(browser, "exec");
  await page.goto("/executive/applications?campaignId=sab-2026");
  const status = page.getByRole("button", { name: "Filter by Status" });
  await checkPanel(page, status, "applications", testInfo);
  await status.click();
  await page.getByRole("radio", { name: "Shortlisted" }).click();
  await expect(page).toHaveURL(/status=shortlisted/);
  await expect(page.locator("tbody tr").first()).toContainText("Shortlisted");
  await page
    .getByRole("button", { name: "Remove filter Status: Shortlisted" })
    .click();
  await expect(page).not.toHaveURL(/status=/);
  const sort = page.getByRole("button", { name: "Sort by Applicant" });
  const header = page.getByRole("columnheader").filter({ has: sort });
  await sort.click();
  await expect(header).toHaveAttribute("aria-sort", "ascending");
  await sort.click();
  await expect(header).toHaveAttribute("aria-sort", "descending");
  await page.getByRole("button", { name: "Filter by Applicant" }).click();
  const search = page.getByRole("searchbox");
  await search.fill("nobody");
  await expect(page.getByText("No matching applications")).toBeVisible();
  await expect(search).toBeFocused();
  await search.fill("x".repeat(101));
  await expect(
    page.getByText("Use at most 100 characters for search."),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Clear filters" }).click();
  await expect(page.locator("tbody tr").first()).toBeVisible();
});

test("a student creates an account with an e-mail and password", async ({
  page,
}) => {
  await page.goto("/sign-up");
  const next = page.getByRole("button", { name: "Next", exact: true });
  await next.click();
  await expect(page.getByLabel("E-mail")).toHaveAttribute(
    "aria-invalid",
    "true",
  );
  await page.getByLabel("E-mail").fill("studenta@clubflow.test"); // taken
  await page.getByLabel("Password").fill("winter-round-26");
  await next.click();
  await expect(page.getByLabel("Full name")).toBeFocused();
  await page.getByLabel("Full name").fill("Lê Minh Khang");
  await page.getByLabel("Student ID").fill("24127999");
  await page.getByLabel("Faculty").selectOption("Information Technology");
  await page.getByLabel("Phone").fill("0901 234 599");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByRole("alert")).toContainText("already exists");
  await page.getByLabel("E-mail").fill("khang.le@example.com");
  await next.click();
  await expect(page.getByLabel("Phone")).toHaveValue("0901 234 599");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/applicant$/);
  await expect(page.getByText("Lê Minh Khang").first()).toBeVisible();
});

test("changes to a published campaign go through the same three steps", async ({
  browser,
}) => {
  const page = await signIn(browser, "exec");
  await page.goto("/executive/campaigns/sab-2026/edit");
  await page.getByRole("button", { name: "Save as Draft" }).click();
  await page.getByRole("button", { name: "Next: interview times" }).click();
  await page.getByRole("button", { name: "Next: review and publish" }).click();
  await page.getByRole("button", { name: "Publish Campaign" }).click();
  await expect(page.getByText("Campaign published.")).toBeVisible();
});

test("arrow keys walk through a column filter, a click applies and closes it", async ({
  browser,
}) => {
  const page = await signIn(browser, "exec");
  await page.goto("/executive/applications?campaignId=sab-2026");
  const panel = page.getByRole("group", { name: "Status", exact: true });
  await page.getByRole("button", { name: "Filter by Status" }).click();
  // The panel focuses the current choice once it has opened
  await expect(
    panel.getByRole("radio", { name: "All statuses" }),
  ).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(
    panel.getByRole("radio", { name: "Pending Review" }),
  ).toBeChecked();
  await page.keyboard.press("ArrowDown");
  await expect(panel.getByRole("radio", { name: "Shortlisted" })).toBeChecked();
  await panel.getByText("Rejected").click();
  await expect(panel).toBeHidden();
  await expect(
    page.getByRole("button", { name: "Remove filter Status: Rejected" }),
  ).toBeVisible();
});

test("switching the language keeps what is typed, and the choice survives a reload", async ({
  browser,
}) => {
  const page = await signIn(browser, "exec");
  await page.goto("/executive/campaigns/new");
  await page.getByLabel("Campaign name").fill("Spring 2027");
  await page.getByRole("button", { name: "Tiếng Việt" }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "vi");
  await expect(page.getByRole("button", { name: "Đăng xuất" })).toBeVisible();
  await expect(page.locator("input").first()).toHaveValue("Spring 2027");
  await page.reload();
  await expect(page.getByRole("button", { name: "Đăng xuất" })).toBeVisible();
  await page.getByRole("button", { name: "English" }).click();
  await expect(page.getByRole("button", { name: "Sign out" })).toBeVisible();
});

for (const locale of ["en-US", "vi-VN"]) {
  test.describe(`footer (${locale})`, () => {
    test.use({ locale, viewport: { width: 1280, height: 720 } });

    test("stays at the bottom of the screen on every short page", async ({
      page,
    }) => {
      const expectFooterAtBottom = async (name) => {
        const { y, height } = await page.locator(".site-footer").boundingBox();
        expect.soft(Math.round(y + height), name).toBe(720);
      };
      for (const path of ["/", "/sign-in", "/no-such-page", "/sign-up"]) {
        await page.goto(path);
        if (path.startsWith("/sign"))
          await page.locator(".google-placeholder").waitFor();
        await expectFooterAtBottom(path);
      }
      await page.locator("#signup-email").fill("nvan2410@clc.fitus.edu.vn");
      await page.locator("#signup-password").fill("a-long-password");
      await page.locator('.sign-up-page form button[type="submit"]').click();
      await page.locator("#signup-name").waitFor();
      await expectFooterAtBottom("/sign-up, step 2");
    });
  });
}
