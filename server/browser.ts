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
page.setDefaultTimeout(5500);
page.on("pageerror", (e) => console.log(e.message));
const button = (name: string) =>
  page.getByRole("button", { name, exact: true });
const click = (name: string) => button(name).click();
const glucose = page.getByLabel("Blood glucose (mg/dL)", { exact: false });
try {
  await pool.query(schema);
  await page.goto("http://127.0.0.1:" + address.port);
  await click("Create account");
  await page.locator("input[name=name]").fill("Maya Patel");
  await page.locator("input[name=email]").fill("maya@example.test");
  await page
    .locator("input[name=password]")
    .fill(randomBytes(12).toString("hex"));
  await click("Create account");
  await expect(page.getByText("Daily log")).toBeVisible();
  await click("Add reading");
  await glucose.fill("39");
  await click("Save reading");
  await expect(page.getByRole("alert")).toContainText("whole number");
  await glucose.fill("99");
  await click("Save reading");
  await click("Edit Morning fasting");
  await glucose.fill("123");
  await click("Save changes");
  await expect(page.getByText("123.0")).toBeVisible();
  await click("Reports");
  await expect(page.getByText("123.0")).toBeVisible();
  await page.getByText("Month to date", { exact: true }).click();
  await expect(page.getByText("Daily average · mg/dL")).toBeVisible();
  await expect(page.getByText("123.0")).toBeVisible();
  await page.getByText("Previous month", { exact: true }).click();
  await expect(page.getByText(/No readings here/)).toBeVisible();
  await page.setViewportSize({ width: 375, height: 800 });
  await click("History");
  await page.getByRole("button", { name: /Edit Morning fasting/ }).click();
  await click("Delete reading");
  await click("Delete");
  await expect(page.getByText(/No readings here/)).toBeVisible();
  await click("Sign out");
  await expect(button("Sign in")).toBeVisible();
  console.log(
    "Signup, validation, create, edit, reports, mobile delete and sign out passed.",
  );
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
