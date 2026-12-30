// Interview Setup: compact hours, "Available for all offered windows" checkbox, and preserving wider saved availability.
import { expect, test } from "@playwright/test";
import { screenshot, signIn } from "./helpers.js";

const CAMPAIGN = "Setup UI round 2026";
const POSITION = "Sound tech";

test("offered windows compact hours, all-windows checkbox, and wider saved availability", async ({
  browser,
}, testInfo) => {
  const exec = await signIn(browser, "exec");

  // Create a fresh 1-position draft campaign so this test is isolated from sab-2026.
  await exec.goto("/executive/campaigns/new");
  await exec.getByLabel("Club name").fill("Student Activities Board (SAB)");
  await exec.getByLabel("Campaign name").fill(CAMPAIGN);
  await exec.getByRole("button", { name: /^Closes/ }).click();
  await exec.getByLabel("Applications close: Date").fill("2026-11-25");
  await exec.getByRole("button", { name: /^Interviews/ }).click();
  await exec.getByLabel("Interview date").fill("2026-12-05");
  await exec.getByLabel("Campaign description").fill("Join the sound team.");
  for (const [label, value] of [
    ["Title", POSITION],
    ["Department", "Events"],
    ["Recruitment target", "2"],
    ["Description", "Run stage audio."],
    ["Requirements", "Available on show day."],
  ]) {
    await exec.getByLabel(`${label} — position 1`).fill(value);
  }
  await exec.getByRole("button", { name: "Next: interview times" }).click();
  await expect(
    exec.getByRole("heading", { level: 1, name: "Interview setup" }),
  ).toBeVisible();

  // Goal 6: Offered windows shows 08:00-17:59 first, with "Show earlier and later hours",
  // and always shows hours that already hold a window.
  const windows = exec.getByRole("group", { name: "Offered windows" });
  await windows.getByText("Pick single times").click();
  await expect(
    windows.getByRole("button", { name: /hour 08:00/ }),
  ).toBeVisible();
  await expect(
    windows.getByRole("button", { name: /hour 17:00/ }),
  ).toBeVisible();
  await expect(windows.getByRole("button", { name: /hour 07:00/ })).toHaveCount(
    0,
  );
  await expect(windows.getByRole("button", { name: /hour 18:00/ })).toHaveCount(
    0,
  );

  await windows
    .getByRole("button", { name: "Show earlier and later hours" })
    .click();
  await expect(
    windows.getByRole("button", { name: /hour 07:00/ }),
  ).toBeVisible();
  await expect(
    windows.getByRole("button", { name: /hour 20:00/ }),
  ).toBeVisible();

  await windows.getByRole("button", { name: "07:00 to 07:20" }).click();
  await windows
    .getByRole("button", { name: "Hide earlier and later hours" })
    .click();
  await expect(
    windows.getByRole("button", { name: /hour 07:00/ }),
  ).toBeVisible();
  await expect(windows.getByRole("button", { name: /hour 18:00/ })).toHaveCount(
    0,
  );
  await windows.getByRole("button", { name: "Clear all" }).click();

  // Select 09:00-10:40 (20-min slots)
  await windows.getByRole("button", { name: "Select the hour 09:00" }).click();
  await windows.getByRole("button", { name: "10:00 to 10:20" }).click();
  await windows.getByRole("button", { name: "10:20 to 10:40" }).click();
  await expect(windows.getByRole("status")).toHaveText("Selected: 09:00–10:40");

  // Goal 1, 3, 4, 5: Newly added interviewer starts checked with single position selected, collapsed by default.
  await exec
    .getByLabel("Add interviewer")
    .selectOption({ label: "Ngô Thanh Tâm" });
  await exec.getByRole("button", { name: "Add selected interviewer" }).click();
  const card = exec.locator("details.editor-group").first();
  await expect(card).not.toHaveAttribute("open", "");
  await expect(card.locator("summary")).toContainText(
    "Ngô Thanh Tâm · 1 position · all offered windows",
  );

  await card.locator("summary").click();
  await expect(card).toHaveAttribute("open", "");
  const allWindowsBox = card.getByRole("checkbox", {
    name: "Available for all offered windows",
  });
  await expect(allWindowsBox).toBeChecked();
  await expect(card.getByRole("checkbox", { name: POSITION })).toBeChecked();
  await expect(
    card.getByRole("group", { name: /Availability for/ }),
  ).toHaveCount(0);

  // Screenshots (checked) + overflow checks at 360, 768, 1280
  await exec.evaluate(() => window.scrollTo(0, 0));
  for (const width of [360, 768, 1280]) {
    await exec.setViewportSize({ width, height: 900 });
    const scrollWidth = await exec.evaluate(
      () => document.documentElement.scrollWidth,
    );
    expect(scrollWidth, `checked at ${width}px`).toBeLessThanOrEqual(width);
    if (width !== 768)
      await screenshot(exec, testInfo, `interview-setup-checked-${width}px`);
  }
  await exec.setViewportSize({ width: 1280, height: 900 });

  // Goal 1: Checked availability follows window, slot length and date changes.
  await windows.getByRole("button", { name: "Select the hour 14:00" }).click();
  await exec.getByLabel("Slot length (minutes)").selectOption("30");
  await exec.getByLabel("Interview date").fill("2026-12-06");

  const putPromise = exec.waitForRequest(
    (req) => req.method() === "PUT" && req.url().includes("/interview-setup"),
  );
  await exec.getByRole("button", { name: "Save Interview Setup" }).click();
  const firstPut = await putPromise;
  const firstBody = firstPut.postDataJSON();
  expect(firstBody.interviewDate).toBe("2026-12-06");
  expect(firstBody.slotMinutes).toBe(30);
  expect(firstBody.assignments[0].availability).toEqual([
    { start: "2026-12-06T09:00:00+07:00", end: "2026-12-06T10:30:00+07:00" },
    { start: "2026-12-06T14:00:00+07:00", end: "2026-12-06T15:00:00+07:00" },
  ]);
  await expect(exec.getByText("Interview setup saved.")).toBeVisible();

  // Goal 1: Unchecked shows a TimeGrid with ONLY the hours of the offered windows, starting from current availability.
  await card.locator("summary").click();
  await allWindowsBox.uncheck();
  const availGrid = card.getByRole("group", {
    name: "Availability for Ngô Thanh Tâm",
  });
  await expect(availGrid).toBeVisible();
  await expect(availGrid.getByRole("status")).toHaveText(
    "Selected: 09:00–10:30, 14:00–15:00",
  );
  const availHours = await availGrid
    .locator(".time-grid-hour")
    .allTextContents();
  expect(availHours).toEqual(["09:00", "10:00", "14:00"]);

  // Screenshots (unchecked) + overflow checks at 360, 768, 1280
  await exec.evaluate(() => window.scrollTo(0, 0));
  for (const width of [360, 768, 1280]) {
    await exec.setViewportSize({ width, height: 900 });
    const scrollWidth = await exec.evaluate(
      () => document.documentElement.scrollWidth,
    );
    expect(scrollWidth, `unchecked at ${width}px`).toBeLessThanOrEqual(width);
    if (width !== 768)
      await screenshot(exec, testInfo, `interview-setup-unchecked-${width}px`);
  }
  await exec.setViewportSize({ width: 1280, height: 900 });

  // Goal 2: Saved setup with wider availability opens checked and never silently shrinks it on save.
  const token = await exec.evaluate(
    () => JSON.parse(localStorage.getItem("clubflow.auth") || "{}").token,
  );
  const campaignId = firstPut
    .url()
    .match(/\/executive\/campaigns\/([^/]+)\/interview-setup/)[1];
  const widerRes = await exec.request.put(firstPut.url(), {
    headers: { Authorization: `Bearer ${token}` },
    data: {
      interviewDate: "2026-12-06",
      slotMinutes: 30,
      roomIds: firstBody.roomIds,
      interviewWindows: [
        {
          id: "w-setup-0900",
          start: "2026-12-06T09:00:00+07:00",
          end: "2026-12-06T09:30:00+07:00",
        },
        {
          id: "w-setup-0930",
          start: "2026-12-06T09:30:00+07:00",
          end: "2026-12-06T10:00:00+07:00",
        },
      ],
      assignments: [
        {
          interviewerId: firstBody.assignments[0].interviewerId,
          positionIds: firstBody.assignments[0].positionIds,
          availability: [
            {
              start: "2026-12-06T08:00:00+07:00",
              end: "2026-12-06T11:00:00+07:00",
            },
          ],
        },
      ],
    },
  });
  expect(widerRes.ok()).toBe(true);

  await exec.goto(
    `/executive/interview-setup?campaignId=${encodeURIComponent(campaignId)}`,
  );
  await expect(card).not.toHaveAttribute("open", "");
  await expect(card.locator("summary")).toContainText("all offered windows");
  await card.locator("summary").click();
  await expect(
    card.getByRole("checkbox", { name: "Available for all offered windows" }),
  ).toBeChecked();

  const secondPutPromise = exec.waitForRequest(
    (req) => req.method() === "PUT" && req.url().includes("/interview-setup"),
  );
  await exec.getByRole("button", { name: "Save Interview Setup" }).click();
  const secondPut = await secondPutPromise;
  expect(secondPut.postDataJSON().assignments[0].availability).toEqual([
    { start: "2026-12-06T08:00:00+07:00", end: "2026-12-06T11:00:00+07:00" },
  ]);
  await expect(exec.getByText("Interview setup saved.")).toBeVisible();
});
