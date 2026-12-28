import { randomBytes } from "node:crypto";
import bcrypt from "bcrypt";
import { db } from "./db.ts";
import { offset, today } from "../shared/readings.ts";

const password =
  process.env.DEMO_PASSWORD || randomBytes(12).toString("base64url");
const client = await db.connect();
try {
  if (password.length < 8 || Buffer.byteLength(password) > 72)
    throw new Error("Invalid DEMO_PASSWORD");
  await client.query("BEGIN");
  const { rows } = await client.query(
    "INSERT INTO users (name,email,password_hash) VALUES ($1,$2,$3) ON CONFLICT (email) DO NOTHING RETURNING id",
    ["Maya Patel", "maya@example.test", await bcrypt.hash(password, 12)],
  );
  if (!rows.length) {
    console.log("Demo account already exists. Left existing data unchanged.");
  } else {
    const end = today();
    const changes = [0, 14, -5, 6, -8, 8, -4, 5, 10, -1, -10];
    for (let i = 0; i < 62; i++) {
      for (const [slot, base] of [94, 132, 118, 109].entries()) {
        if (!i && slot === 3) continue;
        await client.query(
          "INSERT INTO readings(user_id,day,slot,value) VALUES ($1,$2,$3,$4)",
          [
            rows[0].id,
            offset(end, -i),
            slot,
            base + changes[i % changes.length] + ((i * slot) % 7),
          ],
        );
      }
    }
  }
  await client.query("COMMIT");
  if (rows.length)
    console.log(
      "Seeded maya@example.test",
      process.env.DEMO_PASSWORD
        ? "with DEMO_PASSWORD"
        : "with generated password " + password,
    );
} catch (error) {
  await client.query("ROLLBACK");
  throw error;
} finally {
  client.release();
  await db.end();
}
