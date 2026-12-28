import { afterAll, beforeAll, test, expect } from "vitest";
import request from "supertest";
import { randomBytes } from "node:crypto";
import pg from "pg";
import { db, schema } from "./db";
import { createApp } from "./app";
import { today, offset, range, slots } from "../shared/readings";

const namespace = "test_" + randomBytes(8).toString("hex");
const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  options: "-c search_path=" + namespace,
});
const app = createApp(pool);
const a = request.agent(app),
  b = request.agent(app);
const user = {
  name: "A",
  email: "a@example.test",
  password: randomBytes(10).toString("hex"),
};
const sample = { slot: slots[0], date: "2024-12-31", value: 91 };
beforeAll(async () => {
  await db.query("CREATE SCHEMA " + namespace);
  await pool.query(schema);
  await a.post("/api/signup").send(user).expect(201);
  await b
    .post("/api/signup")
    .send({ ...user, email: "b@example.test" })
    .expect(201);
});
afterAll(async () => {
  await pool.end();
  await db.query("DROP SCHEMA " + namespace + " CASCADE");
  await db.end();
});

test("bcrypt, duplicate email, login and session invalidation", async () => {
  expect(
    (await pool.query("select password_hash from users")).rows[0].password_hash,
  ).toMatch(/^\$2/);
  const c = request.agent(app);
  await c
    .post("/api/signup")
    .send({ ...user, email: user.email.toUpperCase() })
    .expect(409);
  await c
    .post("/api/login")
    .send({ ...user, password: "incorrect" })
    .expect(401);
  await c.post("/api/login").send(user).expect(200);
  await c.get("/api/session").expect(200);
  await c.delete("/api/session").expect(204);
  await c.get("/api/readings").expect(401);
});
test("whole values, slot and date validation", async () => {
  for (const value of [undefined, null, "90", 39, 601, 80.5])
    await a
      .post("/api/readings")
      .send({ ...sample, value })
      .expect(400);
  for (const date of [offset(today(), 1), "2025-02-29", ""])
    await a
      .post("/api/readings")
      .send({ ...sample, date })
      .expect(400);
  await a
    .post("/api/readings")
    .send({ ...sample, slot: "night" })
    .expect(400);
});
test("one per slot, including update conflicts and concurrent submissions", async () => {
  const date = "2024-02-29";
  const responses = await Promise.all(
    [1, 2].map(() =>
      a.post("/api/readings").send({ ...sample, date, value: 40 }),
    ),
  );
  expect(responses.map((r) => r.status).sort()).toEqual([201, 409]);
  for (const slot of slots.slice(1))
    await a.post("/api/readings").send({ slot, date, value: 600 }).expect(201);
  const path =
    "/api/readings/" + responses.find((r) => r.status === 201)!.body.id;
  await a
    .put(path)
    .send({ ...sample, date, slot: slots[1] })
    .expect(409);
  await a
    .put(path)
    .send({ ...sample, date, value: 99 })
    .expect(200);
  await a.delete(path).expect(204);
  await a.delete(path).expect(404);
});
test("separate accounts cannot read, edit or delete each other's data", async () => {
  const { body } = await a.post("/api/readings").send(sample).expect(201);
  expect((await b.get("/api/readings")).body.readings).toEqual([]);
  expect(
    (await b.get("/api/reports?period=daily&date=" + sample.date)).body.count,
  ).toBe(0);
  await b
    .put("/api/readings/" + body.id)
    .send(sample)
    .expect(404);
  await b.delete("/api/readings/" + body.id).expect(404);
  await b
    .post("/api/readings")
    .send({ ...sample, date: "2023-07-12" })
    .expect(201);
});
test("monthly includes previous December, MTD excludes later days, daily rounds and orders slots", async () => {
  expect(range("monthly", "2024-03-05")).toEqual({
    start: "2024-02-01",
    end: "2024-02-29",
  });
  const get = async (period: string, date = "2025-01-02") =>
    (await b.get("/api/reports").query({ period, date }).expect(200)).body;
  for (const [date, value, index] of [
    ["2024-12-01", 91, 0],
    ["2024-12-31", 91, 0],
    ["2025-01-01", 40, 0],
    ["2025-01-02", 101, 2],
    ["2025-01-02", 100, 0],
    ["2025-01-02", 100, 1],
    ["2025-01-03", 500, 0],
  ] as const)
    await b
      .post("/api/readings")
      .send({ date, value, slot: slots[index] })
      .expect(201);
  expect(await get("monthly")).toMatchObject({
    start: "2024-12-01",
    end: "2024-12-31",
    count: 2,
    average: 91,
  });
  expect(await get("mtd")).toMatchObject({
    count: 4,
    lowest: 40,
    highest: 101,
    average: 85.3,
  });
  const daily = await get("daily");
  expect(daily.average).toBe(100.3);
  expect(daily.readings.map((r: { slot: string }) => r.slot)).toEqual(
    slots.slice(0, 3),
  );
  expect(await get("daily", "2023-01-01")).toMatchObject({
    count: 0,
    average: null,
    lowest: null,
    highest: null,
  });
  expect(
    (await b.get("/api/readings?page=2&limit=1")).body.readings[0].date,
  ).toBe("2025-01-02");
});
