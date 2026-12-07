// Run from the repository root after npm run build in client/.
// DATABASE_URL/JWT_SECRET/APP_TODAY must point to an isolated test database.
// Uses real Express plus Vite preview proxy; no mocked API response or route adapter.
import assert from "node:assert/strict";
import { spawn, execFileSync } from "node:child_process";
import { createServer } from "node:net";
import { createRequire } from "node:module";
import { pathToFileURL, fileURLToPath } from "node:url";
import { resolve, dirname, join } from "node:path";
import { writeFileSync, mkdirSync } from "node:fs";
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const repo = process.cwd(),
  out = dirname(fileURLToPath(import.meta.url));
mkdirSync(out, { recursive: true });
const { preview } = await import(
  pathToFileURL(resolve(repo, "client/node_modules/vite/dist/node/index.js"))
);
async function freePort() {
  const s = createServer();
  await new Promise((r) => s.listen(0, "127.0.0.1", r));
  const p = s.address().port;
  await new Promise((r) => s.close(r));
  return p;
}
const apiPort = await freePort(),
  frontPort = await freePort();
const apiBase = `http://127.0.0.1:${apiPort}`;
const api = spawn(process.execPath, ["server/src/server.js"], {
  cwd: repo,
  env: { ...process.env, PORT: String(apiPort) },
  stdio: ["ignore", "pipe", "pipe"],
  windowsHide: true,
});
let apiLog = "",
  front,
  browser;
api.stdout.on("data", (s) => (apiLog += s));
api.stderr.on("data", (s) => (apiLog += s));
const checks = [],
  blocked = [],
  errors = [];
const fields = [
  "club",
  "name",
  "description",
  "instructions",
  "opensAt",
  "closesAt",
  "interviewDate",
  "interviewWindows",
  "positions",
];
const bodyOf = (c) =>
  Object.fromEntries(fields.map((k) => [k, structuredClone(c[k])]));
const requests = [];
async function json(method, path, body, token) {
  const r = await fetch(apiBase + path, {
    method,
    headers: {
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await r.json();
  assert.equal(r.status, 200, JSON.stringify(data));
  return data;
}
async function metric(page, label, width) {
  await page.evaluate(() => document.fonts.ready);
  const m = await page.evaluate(() => ({
    viewport: innerWidth,
    scrollWidth: document.documentElement.scrollWidth,
    h1: document.querySelectorAll("h1").length,
    emptyLabels: [
      ...document.querySelectorAll("input:not([type=hidden]),select,textarea"),
    ].filter(
      (e) =>
        !e.labels?.length &&
        !e.getAttribute("aria-label") &&
        !e.getAttribute("aria-labelledby"),
    ).length,
  }));
  assert.ok(m.scrollWidth <= m.viewport, `${label}: horizontal overflow`);
  assert.equal(m.h1, 1);
  assert.equal(m.emptyLabels, 0);
  await page.screenshot({
    path: join(out, `${label}-${width}.png`),
    fullPage: true,
  });
  checks.push({ width, label, ...m });
}
try {
  for (let i = 0; i < 100; i++) {
    try {
      await fetch(apiBase + "/api/campaigns");
      break;
    } catch {
      await new Promise((r) => setTimeout(r, 100));
    }
  }
  front = await preview({
    root: resolve(repo, "client"),
    configFile: resolve(repo, "client/vite.config.js"),
    preview: {
      host: "127.0.0.1",
      port: frontPort,
      strictPort: true,
      proxy: { "/api": { target: apiBase } },
    },
  });
  const base = `http://127.0.0.1:${frontPort}`;
  browser = await chromium.launch({
    headless: true,
    executablePath:
      process.env.CHROME_BIN ||
      "C:/Program Files/Google/Chrome/Application/chrome.exe",
  });
  for (const width of [360, 768, 1280]) {
    execFileSync(process.execPath, ["src/seed.js"], {
      cwd: resolve(repo, "server"),
      env: process.env,
      stdio: "pipe",
    });
    const ctx = await browser.newContext({
      viewport: { width, height: 960 },
      reducedMotion: "reduce",
    });
    await ctx.route("**/*", (route) => {
      const u = new URL(route.request().url());
      if (["127.0.0.1", "localhost"].includes(u.hostname))
        return route.continue();
      blocked.push(u.origin);
      return route.abort();
    });
    const page = await ctx.newPage();
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("response", (r) => {
      if (new URL(r.url()).pathname.startsWith("/api/"))
        requests.push({
          width,
          method: r.request().method(),
          path: new URL(r.url()).pathname,
          status: r.status(),
        });
    });
    try {
      const seed = (await json("GET", "/api/campaigns")).campaigns[0];
      await page.goto(base + "/campaign");
      await page
        .getByRole("heading", { level: 1, name: seed.name, exact: true })
        .waitFor();
      await metric(page, "c1", width);
      const editor = "/executive/campaigns/sab-2026/edit";
      await page.goto(base + editor);
      await page
        .getByRole("heading", { level: 1, name: "Sign in", exact: true })
        .waitFor();
      await page
        .getByLabel("E-mail", { exact: true })
        .fill("exec@clubflow.test");
      await page.getByLabel("Password", { exact: true }).fill("exec-demo");
      const loginPromise = page.waitForResponse(
        (r) =>
          r.url().endsWith("/api/auth/login") &&
          r.request().method() === "POST",
      );
      await page.getByRole("button", { name: "Sign in", exact: true }).click();
      const login = await (await loginPromise).json();
      const token = login.token;
      await page.waitForURL(base + editor);
      await page.getByLabel("Campaign name", { exact: true }).waitFor();
      const name = `SAB real API ${width}`;
      await page.getByLabel("Campaign name", { exact: true }).fill(name);
      const savePromise = page.waitForResponse(
        (r) => r.url().endsWith("/draft") && r.request().method() === "PUT",
      );
      await page
        .getByRole("button", { name: "Save as Draft", exact: true })
        .click();
      assert.equal((await savePromise).status(), 200);
      assert.equal(
        (await json("GET", "/api/campaigns/sab-2026")).campaign.name,
        seed.name,
        "draft must not change public content",
      );
      await page.reload();
      await page.getByLabel("Campaign name", { exact: true }).waitFor();
      assert.equal(
        await page.getByLabel("Campaign name", { exact: true }).inputValue(),
        name,
      );
      await metric(page, "c3", width);
      const publishPromise = page.waitForResponse(
        (r) => r.url().endsWith("/publish") && r.request().method() === "POST",
      );
      await page
        .getByRole("button", { name: "Publish Campaign", exact: true })
        .click();
      assert.equal((await publishPromise).status(), 200);
      assert.equal(
        (await json("GET", "/api/campaigns/sab-2026")).campaign.name,
        name,
      );
      const setupPath = "/executive/campaigns/sab-2026/interview-setup";
      await page.goto(base + setupPath);
      const rooms = page.getByRole("group", {
        name: "Selected rooms",
        exact: true,
      });
      await rooms.waitFor();
      const roomChecks = rooms.getByRole("checkbox");
      assert.equal(await roomChecks.count(), 3);
      for (let i = 0; i < 3; i++) await roomChecks.nth(i).uncheck();
      const setupSave = page.waitForResponse(
        (r) =>
          r.url().endsWith("/interview-setup") &&
          r.request().method() === "PUT",
      );
      await page
        .getByRole("button", { name: "Save Interview Setup", exact: true })
        .click();
      const result = await setupSave;
      assert.equal(result.status(), 200);
      assert.deepEqual((await result.json()).setup.roomIds, []);
      await page.reload();
      await rooms.waitFor();
      for (let i = 0; i < 3; i++)
        assert.equal(await roomChecks.nth(i).isChecked(), false);
      await metric(page, "c4", width);
      if (width === 1280) {
        const original = (await json("GET", "/api/campaigns/sab-2026"))
          .campaign;
        const body = bodyOf(original);
        body.positions.push({
          title: "UI stale position",
          department: "Demo",
          quota: 1,
          description: "Demo description",
          requirements: "Demo requirements",
        });
        const created = (
          await json(
            "POST",
            "/api/executive/campaigns/sab-2026/publish",
            body,
            token,
          )
        ).campaign;
        await page.reload();
        const interviewer = page.getByRole("group", {
          name: "Ngô Thanh Tâm",
          exact: true,
        });
        const stale = interviewer.getByRole("checkbox", {
          name: "UI stale position",
          exact: true,
        });
        await stale.waitFor();
        await json(
          "POST",
          "/api/executive/campaigns/sab-2026/publish",
          bodyOf(original),
          token,
        );
        await stale.check();
        const badPromise = page.waitForResponse(
          (r) =>
            r.url().endsWith("/interview-setup") &&
            r.request().method() === "PUT",
        );
        await page
          .getByRole("button", { name: "Save Interview Setup", exact: true })
          .click();
        const bad = await badPromise;
        assert.equal(bad.status(), 400);
        const badData = await bad.json();
        assert.ok(
          Object.keys(badData.error.fields).some((k) =>
            k.startsWith("assignments[0].positionIds"),
          ),
        );
        await page
          .locator("#setup-position-errors-0")
          .getByText("Choose an existing campaign position.", { exact: true })
          .waitFor();
        assert.equal(
          await stale.isChecked(),
          true,
          "retain input after real server rejection",
        );
        const group = interviewer.getByRole("group", {
          name: "Positions for Ngô Thanh Tâm",
          exact: true,
        });
        assert.equal(await group.getAttribute("aria-invalid"), "true");
        assert.equal(
          await group.getAttribute("aria-describedby"),
          "setup-position-errors-0",
        );
        await metric(page, "c4-real-400", width);
        checks.push({
          width,
          label: "real indexed 400",
          fieldKeys: Object.keys(badData.error.fields),
          retained: true,
          ariaInvalid: true,
          createdPositionId: created.positions.at(-1).id,
        });
      }
    } finally {
      await ctx.close();
    }
  }
  assert.deepEqual(blocked, [], "all assets must come from localhost");
  assert.deepEqual(errors, []);
  writeFileSync(
    join(out, "results.json"),
    JSON.stringify(
      {
        completed: true,
        checks,
        requests,
        blockedExternal: blocked,
        pageErrors: errors,
        scope:
          "C1/C3/C4 positive and indexed-400 paths on integrated main; separate session expiry checks are recorded independently",
      },
      null,
      2,
    ),
  );
  console.log(
    JSON.stringify({
      completed: true,
      checks: checks.length,
      blockedExternal: blocked.length,
      pageErrors: errors.length,
    }),
  );
} catch (e) {
  writeFileSync(
    join(out, "failure.json"),
    JSON.stringify(
      {
        error: String(e),
        checks,
        requests,
        blockedExternal: blocked,
        pageErrors: errors,
      },
      null,
      2,
    ),
  );
  throw e;
} finally {
  if (browser) await browser.close();
  if (front) {
    front.httpServer.closeAllConnections();
    front.httpServer.close();
  }
  if (api.exitCode === null) {
    const exited = new Promise((r) => api.once("exit", r));
    api.kill();
    await exited;
  }
  writeFileSync(join(out, "server.log"), apiLog);
}
