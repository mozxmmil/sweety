import express, { type ErrorRequestHandler } from "express";
import type { Pool } from "pg";
import { z } from "zod";
import { auth } from "./auth.ts";
import { range, slots, today, type Reading } from "../shared/readings.ts";

const date = z.iso
  .date("Choose a valid date.")
  .refine(
    (d) => d >= "0002-01-01" && d <= today(),
    "Choose today or an earlier date.",
  );
const reading = z.object({
  date,
  slot: z.enum(slots, { error: "Choose a time slot." }),
  value: z
    .number("Enter a glucose value.")
    .int("Use a whole number.")
    .min(40, "The minimum is 40 mg/dL.")
    .max(600, "The maximum is 600 mg/dL."),
});
const report = z.object({
  date,
  period: z.enum(["daily", "mtd", "monthly", "week"]),
});
const pagination = z.object({
  page: z.coerce.number().int().positive().max(1000000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
const id = z.coerce.number().int().positive().max(2147483647);
const fields = "id, to_char(day,'YYYY-MM-DD') AS date, slot, value";
function asReading(row: Omit<Reading, "slot"> & { slot: number }): Reading {
  return { ...row, slot: slots[row.slot] };
}

export function createApp(db: Pool) {
  const app = express();
  app.disable("x-powered-by");
  app.get("/api/health", async (_req, res) => {
    res.set("Cache-Control", "no-store");
    await db.query("SELECT 1 FROM readings LIMIT 1");
    res.json({ status: "ok" });
  });
  app.use(
    "/api",
    (req, res, next) => {
      res.set("Cache-Control", "no-store");
      if (req.get("Sec-Fetch-Site") === "cross-site")
        return res.status(403).json({ error: "Cross-site request denied." });
      if (["POST", "PUT"].includes(req.method) && !req.is("application/json")) {
        return res.status(415).json({ error: "Send JSON." });
      }
      next();
    },
    express.json({ limit: "8kb" }),
    auth(db),
  );

  app.get("/api/readings", async (req, res) => {
    const { page, limit } = pagination.parse(req.query);
    const result = await db.query(
      "SELECT " +
        fields +
        " FROM readings WHERE user_id=$1 ORDER BY day DESC,slot ASC LIMIT $2 OFFSET $3",
      [res.locals.user.id, limit + 1, (page - 1) * limit],
    );
    res.json({
      readings: result.rows.slice(0, limit).map(asReading),
      more: result.rows.length > limit,
    });
  });
  app.post("/api/readings", async (req, res) => {
    const { date, slot, value } = reading.parse(req.body);
    const result = await db.query(
      "INSERT INTO readings(user_id,day,slot,value) VALUES($1,$2,$3,$4) RETURNING " +
        fields,
      [res.locals.user.id, date, slots.indexOf(slot), value],
    );
    res.status(201).json(asReading(result.rows[0]));
  });
  app.put("/api/readings/:id", async (req, res) => {
    const { date, slot, value } = reading.parse(req.body);
    const result = await db.query(
      "UPDATE readings SET day=$1,slot=$2,value=$3 WHERE id=$4 AND user_id=$5 RETURNING " +
        fields,
      [
        date,
        slots.indexOf(slot),
        value,
        id.parse(req.params.id),
        res.locals.user.id,
      ],
    );
    if (!result.rowCount)
      return res.status(404).json({ error: "Reading not found." });
    res.json(asReading(result.rows[0]));
  });
  app.delete("/api/readings/:id", async (req, res) => {
    const result = await db.query(
      "DELETE FROM readings WHERE id=$1 AND user_id=$2",
      [id.parse(req.params.id), res.locals.user.id],
    );
    if (!result.rowCount)
      return res.status(404).json({ error: "Reading not found." });
    res.sendStatus(204);
  });
  app.get("/api/reports", async (req, res) => {
    const { period, date } = report.parse(req.query);
    const { start, end } = range(period, date);
    const result = await db.query(
      "SELECT " +
        fields +
        " FROM readings WHERE user_id=$1 AND day BETWEEN $2 AND $3 ORDER BY day,slot",
      [res.locals.user.id, start, end],
    );
    const readings = result.rows.map(asReading);
    const values = readings.map((r) => r.value);
    const count = values.length;
    res.json({
      start,
      end,
      readings,
      count,
      lowest: count ? Math.min(...values) : null,
      highest: count ? Math.max(...values) : null,
      average: count
        ? Math.round((values.reduce((sum, v) => sum + v, 0) * 10) / count) / 10
        : null,
    });
  });
  const errors: ErrorRequestHandler = (error, _req, res, _next) => {
    if (error instanceof z.ZodError)
      return res.status(400).json({ error: error.issues[0].message });
    if (error.code === "23505")
      return res.status(409).json({
        error:
          "This slot already has a reading. Choose another slot or edit the existing entry. Each day has four slots.",
      });
    if ([400, 413].includes(error.status))
      return res.status(error.status).json({ error: "Invalid request body." });
    console.error("Request failed", error.code);
    res
      .status(500)
      .json({ error: "Could not complete this request. Please try again." });
  };
  app.use(errors);
  app.use(express.static("dist"));
  return app;
}
