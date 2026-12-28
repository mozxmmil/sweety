import { createApp } from "./app";
import { db } from "./db";

await db.query("SELECT 1 FROM readings LIMIT 1");
createApp(db).listen(3081, "127.0.0.1", () =>
  console.log("Sweety at http://127.0.0.1:3081"),
);
