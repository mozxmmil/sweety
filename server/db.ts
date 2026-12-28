import pg from "pg";
import dotenv from "dotenv";
import { readFileSync } from "node:fs";

dotenv.config({ quiet: true });
if (!process.env.DATABASE_URL)
  throw new Error("Set DATABASE_URL in .env first");
export const db = new pg.Pool({ connectionString: process.env.DATABASE_URL });
export const schema = readFileSync(
  new URL("./schema.sql", import.meta.url),
  "utf8",
);
