import { chromium, expect } from "@playwright/test";
import { db, schema } from "./db";
import { createApp } from "./app";
import { randomBytes } from "node:crypto";
import pg from "pg";
import { once } from "node:events";

const namespace = "browser_" + randomBytes(8).toString("hex");
const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  options: "-c search_path=" + namespace,
});
await db.query("CREATE SCHEMA " + namespace);
const server = createApp(pool).listen(0, "127.0.0.1");
await once(server, "listening");
const address = server.address();
if (!address || typeof address === "string") throw Error("No HTTP port");
const browser = await chromium.launch(
  process.platform === "win32" ? { channel: "msedge" } : {},
);
const page = await browser.newPage({ viewport: { width: 1366, height: 980 } });
page.setDefaultTimeout(15000);
page.on("pageerror", (e) => console.log(e.message));
const button = (name: string) =>
  page.getByRole("button", { name, exact: true });
const click = (name: string) => button(name).click();
const glucose = page.getByLabel("Blood glucose (mg/dL)", { exact: false });
try {
  await pool.query(schema);
  await page.goto("http://127.0.0.1:" + address.port, {
    waitUntil: "domcontentloaded",
  });
  await click("Create account");
  await page.locator("input[name=name]").fill("Maya Patel");
  await page.locator("input[name=email]").fill("maya@example.test");
  const password = randomBytes(12).toString("hex");
  await page.locator("input[name=password]").fill(password);
  await click("Create account");
  await expect(page.getByText("Daily log")).toBeVisible();
  await click("Sign out");
  await page.locator("input[name=email]").fill("maya@example.test");
  await page.locator("input[name=password]").fill(password);
  await click("Sign in");
  await expect(page.getByText("Daily log")).toBeVisible();
  console.log("Account registration, logout and login passed.");
  const save = async (value: string, editing = false) => {
    await glucose.fill(value);
    await click(editing ? "Save changes" : "Save reading");
    await expect(glucose).toBeHidden();
  };
  const create = async (slot: string, value: string) => {
    await click("Add " + slot);
    await save(value);
    await expect(button("Edit " + slot)).toBeVisible();
  };
  const checkWidth = async () => {
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  };
  // Hold each response until we have checked the pending view. A slow
  // History response must never replace a newer Reports selection.
  const main = page.getByRole("main");
  const loading = main.locator(".bui-skeleton");
  const verifyLoading = async () => {
    await expect(main).toHaveAttribute("aria-busy", "true");
    await expect(loading.first()).toBeVisible();
    await expect(button("Sign out")).toBeEnabled();
    await checkWidth();
  };
  const gates = new Map<string, Promise<void>>();
  const pause = (path: string) => {
    let resume!: () => void;
    gates.set(
      path,
      new Promise<void>((resolve) => {
        resume = resolve;
      }),
    );
    return () => {
      gates.delete(path);
      resume();
    };
  };
  const pattern = /\/api\/(readings|reports)\?/;
  await page.route(pattern, async (route) => {
    await gates.get(new URL(route.request().url()).pathname);
    await route.continue();
  });
  const releaseHistory = pause("/api/readings");
  await click("History");
  await verifyLoading();
  await expect(page.getByRole("columnheader", { name: "Date" })).toBeVisible();
  const releaseReports = pause("/api/reports");
  await click("Reports");
  await verifyLoading();
  await expect(page.getByText("Average", { exact: true })).toBeVisible();
  await page.getByText("Month to date", { exact: true }).click();
  await verifyLoading();
  await expect(page.getByText("Daily average · mg/dL")).toBeVisible();
  releaseReports();
  await expect(main).toHaveAttribute("aria-busy", "false");
  const historyDone = page.waitForResponse("**/api/readings?*");
  releaseHistory();
  await (await historyDone).finished();
  await expect(loading).toHaveCount(0);
  await expect(page.getByText("Glucose reports")).toBeVisible();
  await page.setViewportSize({ width: 375, height: 800 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  const releaseOverview = pause("/api/reports");
  await click("Overview");
  await verifyLoading();
  await expect(loading.first()).toHaveCSS("animation-name", "none");
  await expect(button("Add Morning fasting")).toHaveCount(0);
  releaseOverview();
  await expect(button("Add Morning fasting")).toBeVisible();
  await expect(loading).toHaveCount(0);
  await page.unrouteAll({ behavior: "wait" });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.setViewportSize({ width: 1366, height: 980 });
  console.log("Pending tabs, rapid switching and reduced motion passed.");
  await create("Morning fasting", "99");
  await click("Edit Morning fasting");
  await save("123", true);
  await expect(page.locator("dl").getByText("123.0")).toBeVisible();
  await click("Previous day");
  await expect(button("Add Morning fasting")).toBeVisible();
  await create("After lunch", "100");
  await click("Next day");
  await expect(button("Edit Morning fasting")).toBeVisible();
  await expect(button("Add After lunch")).toBeVisible();
  await page.setViewportSize({ width: 375, height: 800 });
  await click("History");
  await expect(page.getByRole("row")).toHaveCount(3);
  await checkWidth();
  await page.getByRole("button", { name: /Edit After lunch/ }).click();
  await click("Delete reading");
  await click("Delete");
  await expect(page.getByRole("row")).toHaveCount(2);
  await click("Overview");
  await expect(button("Edit Morning fasting")).toBeVisible();
  console.log(
    "Daily create, selected date, edit, history and mobile delete passed.",
  );
  const issue = page.getByRole("alert");
  await click("Add After breakfast");
  for (const [value, feedback] of [
    ["", "Enter a glucose"],
    ["80.2", "whole number"],
    ["39", "at least 40"],
    ["601", "no more than 600"],
  ]) {
    await glucose.fill(value);
    await click("Save reading");
    await expect(issue).toContainText(feedback);
  }
  await page
    .getByRole("radio", { name: /Morning fasting/ })
    .check({ force: true });
  await expect(issue).toContainText("Morning fasting already");
  await expect(button("Save reading")).toBeDisabled();
  await page
    .getByRole("radio", { name: /After breakfast/ })
    .check({ force: true });
  await save("40");
  await create("After lunch", "600");
  await click("Edit After breakfast");
  await glucose.fill("900");
  await click("Save changes");
  await expect(issue).toContainText("no more than 600");
  await page.getByRole("radio", { name: /After lunch/ }).check({ force: true });
  await expect(issue).toContainText("After lunch already");
  await click("Cancel");
  await create("After dinner", "110");
  await expect(page.getByText(/All four slots are filled/)).toBeVisible();
  await expect(page.locator("dl").getByText("218.3")).toBeVisible();
  await click("History");
  await click("Add reading");
  await expect(issue).toContainText("All four slots");
  await expect(button("Save reading")).toBeDisabled();
  await click("Cancel");
  await click("Overview");
  await page.locator(".date-controls button").filter({ hasText: /\d/ }).click();
  const dateInput = page.getByRole("textbox", { name: "Date" });
  await dateInput.fill("30/02/2024");
  await dateInput.press("Tab");
  await expect(issue).toContainText("valid date");
  await expect(button("Apply")).toBeDisabled();
  await dateInput.fill("01/01/2099");
  await dateInput.press("Tab");
  await expect(issue).toContainText("today or an earlier date");
  await expect(button("Apply")).toBeDisabled();
  await click("Cancel");
  console.log(
    "Bounds, missing, decimal, duplicate, full-day and future-date feedback passed.",
  );
  const slider = page.getByRole("slider");
  await slider.focus();
  await slider.press("ArrowLeft");
  await expect(slider).toHaveAttribute("aria-valuenow", "5");
  await slider.press("End");
  await expect(slider).toHaveAttribute("aria-valuenow", "6");
  await click("Reports");
  await expect(page.locator("dl").getByText("218.3")).toBeVisible();
  await expect(page.getByRole("row")).toHaveCount(5);
  await page.getByText("Month to date", { exact: true }).click();
  await expect(page.getByText("Daily average · mg/dL")).toBeVisible();
  await expect(page.locator("dl").getByText("218.3")).toBeVisible();
  await checkWidth();
  await page.getByText("Previous month", { exact: true }).click();
  await expect(page.getByText(/No readings here/)).toBeVisible();
  await click("Sign out");
  await expect(button("Sign in")).toBeVisible();
  console.log("Keyboard chart and all three report views passed.");
} catch (e) {
  console.log((await page.locator("body").innerText()).slice(0, 700));
  await page.screenshot({ path: ".local/failure.png" });
  throw e;
} finally {
  await browser.close();
  server.close();
  await pool.end();
  await db.query("DROP SCHEMA " + namespace + " CASCADE");
  await db.end();
}
