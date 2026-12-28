import { createApp } from "./app.ts";
import { db } from "./db.ts";

await db.query("SELECT 1 FROM readings LIMIT 1");
const host = process.env.HOST || "127.0.0.1";
createApp(db).listen(3081, host, () =>
  console.log("Sweety listening on " + host + ":3081"),
);
