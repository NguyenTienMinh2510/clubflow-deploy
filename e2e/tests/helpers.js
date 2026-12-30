import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { expect } from "@playwright/test";

const file = (path) => fileURLToPath(new URL(`../../${path}`, import.meta.url));
const users = JSON.parse(readFileSync(file("mock/data/users.json"), "utf8"));
// Added by server/src/seed.js, not in the mock data
users.push({
  email: "studentb@clubflow.test",
  password: "studentb-demo",
  role: "applicant",
});

export const CV = file("mock/data/cv.pdf");

// A page of its own for one signed-in person, signed in through the form.
export async function signIn(browser, account) {
  const { email, password, role } = users.find(
    (user) => user.email === `${account}@clubflow.test`,
  );
  const context = await browser.newContext();
  const page = await context.newPage();
  page.on("pageerror", (error) => {
    throw error;
  });
  await page.goto("/sign-in");
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`/${role}$`));
  return page;
}

export async function screenshot(page, testInfo, name) {
  const path = testInfo.outputPath(`${name.replace(/[^\w ]+/g, "_")}.png`);
  await page.screenshot({ path, fullPage: true });
  await testInfo.attach(name, { path, contentType: "image/png" });
}
