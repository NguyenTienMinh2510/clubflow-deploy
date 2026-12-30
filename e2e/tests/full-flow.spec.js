// One campaign from creation to the published result, through the screens of all four people.
import { expect, test } from "@playwright/test";
import { CV, screenshot, signIn } from "./helpers.js";

const CAMPAIGN = "Winter round 2026";
const POSITION = "Stage crew";
const COMMENT = "Calm under pressure, clear examples from past events.";

async function apply(page) {
  await page.goto("/campaign");
  await page.getByRole("link", { name: CAMPAIGN }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: CAMPAIGN }),
  ).toBeVisible();
  await page.getByRole("link", { name: `Apply for ${POSITION}` }).click();
  await page.getByRole("button", { name: "Next" }).click();
  await page.getByLabel("CV (PDF)").setInputFiles(CV);
  await page
    .getByLabel("Motivation statement")
    .fill("I built the sets of two faculty shows.");
  await page.getByRole("button", { name: "Next" }).click();
  await page.getByRole("button", { name: /09:00 windows/ }).click();
  await page.getByRole("button", { name: "Submit application" }).click();
  const link = page.getByRole("link", { name: /^View application A\d+$/ });
  await expect(link).toBeVisible();
  return (await link.textContent()).match(/A\d+/)[0];
}

async function openInScreening(page, id) {
  await page.goto("/executive/applications");
  await expect(
    page.getByLabel("Campaign", { exact: true }).locator("option:checked"),
  ).toHaveText(CAMPAIGN);
  await page.getByRole("button", { name: `View ${id}` }).click();
  await expect(page.locator("#screening-detail")).toContainText(id);
}

test("a campaign goes from draft to published results", async ({
  browser,
}, testInfo) => {
  const exec = await signIn(browser, "exec");
  const studentA = await signIn(browser, "studenta");
  const studentB = await signIn(browser, "studentb");
  const interviewer = await signIn(browser, "int-content");
  const shot = (page, name) => screenshot(page, testInfo, name);
  let accepted, refused;

  await test.step("the executive creates a draft campaign", async () => {
    await exec.goto("/executive/campaign");
    await exec.getByRole("link", { name: "New campaign" }).click();
    await exec.getByRole("button", { name: "Next: interview times" }).click();
    await expect(exec.getByText("Enter the campaign name.")).toBeVisible();
    await expect(exec.getByText("Enter the position title.")).toBeVisible();
    await expect(exec.getByLabel("Club name")).toHaveValue(
      "Student Activities Board (SAB)",
    );
    await exec.getByLabel("Campaign name").fill(CAMPAIGN);
    const point = (name) =>
      exec.getByRole("button", { name: new RegExp(`^${name}`) });
    await expect(point("Opens")).toContainText("Tue 20 Oct");
    await expect(point("Closes")).toContainText("Tue 3 Nov");
    await expect(point("Interviews")).toContainText("Tue 10 Nov");
    // From the month beside the field; the interview date moves along so it stays after the closing date
    await point("Closes").click();
    await shot(exec, "00 dates panel");
    await exec.getByRole("button", { name: "Fri 20 Nov" }).click();
    await expect(point("Closes")).toContainText("Fri 20 Nov");
    await expect(point("Closes")).toContainText("23:59");
    await point("Interviews").click();
    await expect(exec.getByLabel("Interview date")).toHaveValue("2026-11-27");
    await exec.getByLabel("Interview date").fill("2026-11-07");
    await expect(
      exec.getByText("Interview date must be after the acceptance period."),
    ).toBeVisible();
    await exec.getByLabel("Interview date").fill("2026-11-28");
    await shot(exec, "01 create campaign");
    await exec.getByRole("button", { name: "Save as Draft" }).click();
    await expect(exec.getByText("Saved working draft")).toBeVisible();
    await expect(
      exec.getByLabel("Campaign", { exact: true }).locator("option:checked"),
    ).toHaveText(`${CAMPAIGN} (draft)`);
  });

  await test.step("adds a position and saves the draft", async () => {
    await exec
      .getByLabel("Campaign description")
      .fill("Help us run the winter shows.");
    for (const [label, value] of [
      ["Title", POSITION],
      ["Department", "Events"],
      ["Recruitment target", "2"],
      ["Description", "Build and move sets."],
      ["Requirements", "Free on show days."],
    ])
      await exec.getByLabel(`${label} — position 1`).fill(value);
    await shot(exec, "02 campaign draft");
    await exec.getByRole("button", { name: "Next: interview times" }).click();
    await expect(
      exec.getByRole("heading", { level: 1, name: "Interview setup" }),
    ).toBeVisible();
  });

  await test.step("sets interview times, rooms and an interviewer on the time grid", async () => {
    const windows = exec.getByRole("group", { name: "Offered windows" });
    const cell = (label) => windows.getByRole("button", { name: label });
    // A range from the two lists, taken back with its chip
    await windows.getByLabel("From", { exact: true }).selectOption("13:00");
    await windows.getByLabel("To", { exact: true }).selectOption("14:20");
    await windows.getByRole("button", { name: "Add time" }).click();
    await expect(windows.getByRole("status")).toHaveText(
      "Selected: 13:00–14:20",
    );
    await windows.getByRole("button", { name: "Remove 13:00–14:20" }).click();
    await expect(windows.getByRole("status")).toHaveText("No time selected.");
    await windows.getByText("Pick single times").click();
    await windows
      .getByRole("button", { name: "Select the hour 09:00" })
      .click();
    // Drag from 10:00 to 10:40
    await cell("10:00 to 10:20").hover();
    await exec.mouse.down();
    await cell("10:20 to 10:40").hover();
    await cell("10:40 to 11:00").hover();
    await exec.mouse.up();
    await expect(windows.getByRole("status")).toHaveText(
      "Selected: 09:00–11:00",
    );
    // The keyboard changes one time
    await cell("10:40 to 11:00").press("Space");
    await expect(windows.getByRole("status")).toHaveText(
      "Selected: 09:00–10:40",
    );

    await exec
      .getByLabel("Add interviewer")
      .selectOption({ label: "Ngô Thanh Tâm" });
    await exec
      .getByRole("button", { name: "Add selected interviewer" })
      .click();
    await expect(
      exec.getByText("Ngô Thanh Tâm · 1 position · all offered windows"),
    ).toBeVisible();
    await shot(exec, "03 interview setup");
    await exec
      .getByRole("button", { name: "Next: review and publish" })
      .click();
  });

  await test.step("publishes", async () => {
    await expect(
      exec.getByRole("definition").filter({ hasText: "09:00–10:40" }),
    ).toBeVisible();
    await expect(exec.getByText("20 November 2026 at 23:59")).toBeVisible();
    await expect(exec.getByText(`${POSITION}, target 2`)).toBeVisible();
    await shot(exec, "03b review");
    await exec.getByRole("button", { name: "Publish Campaign" }).click();
    await expect(exec.getByText("Campaign published.")).toBeVisible();
  });

  await test.step("two students apply", async () => {
    accepted = await apply(studentA);
    await shot(studentA, "04 application sent");
    refused = await apply(studentB);
  });

  await test.step("the executive shortlists one and rejects the other", async () => {
    await openInScreening(exec, accepted);
    await shot(exec, "05 screening");
    await exec.getByRole("button", { name: "Shortlist Candidate" }).click();
    await expect(
      exec.locator("#screening-detail").getByText("Shortlisted"),
    ).toBeVisible();
    await openInScreening(exec, refused);
    await exec
      .getByLabel("Public rejection reason (optional)")
      .fill("No show days free.");
    await exec.getByRole("button", { name: "Reject Candidate" }).click();
    await expect(
      exec.locator("#screening-detail").getByText("Rejected", { exact: true }),
    ).toBeVisible();
  });

  await test.step("closes applications early", async () => {
    await exec.getByRole("link", { name: "Campaign", exact: true }).click();
    await exec.getByRole("button", { name: "Close Applications" }).click();
    await exec.getByRole("button", { name: "Confirm close" }).click();
    await expect(exec.getByText("Applications closed.")).toBeVisible();
  });

  await test.step("generates, edits and confirms the schedule", async () => {
    await exec.goto("/executive/schedule");
    await exec.getByRole("button", { name: "Generate Draft" }).click();
    const row = exec.getByRole("row", { name: new RegExp(accepted) });
    await expect(row).toContainText("Proposed");
    await expect(row).toContainText("09:00–09:20");
    await expect(
      exec.getByRole("row", { name: new RegExp(refused) }),
    ).toHaveCount(0);
    await row.getByRole("button", { name: "Edit" }).click();
    await row.getByLabel("Start time").selectOption({ label: "09:20" });
    await exec.getByRole("button", { name: "Save Changes" }).click();
    await expect(row).toContainText("09:20–09:40");
    await shot(exec, "06 schedule");
    await exec
      .getByRole("link", { name: "Continue to schedule confirmation" })
      .click();
    await exec
      .getByRole("button", { name: "Approve & Confirm Schedule" })
      .click();
    await expect(
      exec.getByText("The confirmed schedule is read-only."),
    ).toBeVisible();
    await shot(exec, "07 confirmed schedule");
  });

  await test.step("the interviewer reads the CV and sends an assessment", async () => {
    await interviewer
      .getByRole("link", { name: "My interviews", exact: true })
      .click();
    await expect(interviewer.getByText(CAMPAIGN)).toBeVisible();
    await interviewer
      .getByRole("link", { name: `View interview ${accepted}` })
      .click();
    await interviewer.getByLabel("Written assessment (required)").fill(COMMENT);
    await interviewer.getByLabel("Communication").fill("4");
    await interviewer
      .getByLabel("Recommendation (optional)")
      .selectOption("pass");
    await shot(interviewer, "08 assessment");
    await interviewer.getByRole("button", { name: /Submit/ }).click();
    await expect(
      interviewer.getByLabel("Written assessment (required)"),
    ).toHaveCount(0);
  });

  await test.step("the executive reads the assessment, decides and publishes", async () => {
    await exec.goto("/executive/results");
    await exec
      .getByRole("button", { name: `Read assessment of ${accepted}` })
      .click();
    const details = exec.getByRole("region", {
      name: `Assessment of ${accepted}`,
    });
    await expect(details).toContainText(COMMENT);
    await expect(details).toContainText("4 / 5");
    await exec.getByRole("button", { name: "Pass", exact: true }).click();
    await expect(exec.getByText("1 Pass")).toBeVisible();
    await shot(exec, "09 results with the assessment");
    await exec.getByRole("button", { name: "Publish Results" }).click();
    await expect(
      exec.getByText("Results are published and read-only."),
    ).toBeVisible();
  });

  await test.step("a link to another campaign carries through the menu", async () => {
    await exec.goto("/executive/results?campaignId=sab-2026");
    await expect(exec.getByText("No results to display")).toBeVisible();
    await exec.getByRole("link", { name: "Schedule", exact: true }).click();
    await expect(
      exec.getByLabel("Campaign", { exact: true }).locator("option:checked"),
    ).toHaveText("SAB Recruitment 2026");
  });

  await test.step("each student sees their own outcome", async () => {
    await studentA.goto("/applicant/notifications");
    await expect(
      studentA.getByRole("heading", { name: `Application ${accepted}` }),
    ).toBeVisible();
    await shot(studentA, "10 notification");
    await studentB.goto(`/applicant/applications/${refused}`);
    await expect(studentB.getByText("No show days free.")).toBeVisible();
    await studentB.goto("/applicant/notifications");
    await expect(
      studentB.getByRole("heading", { name: `Application ${refused}` }),
    ).toHaveCount(0);
  });
});
