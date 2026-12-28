import pg from "pg";
import dotenv from "dotenv";
import { readFileSync } from "node:fs";

dotenv.config({ quiet: true });
if (!process.env.DATABASE_URL && !process.env.PGHOST)
  throw new Error(
    "Set DATABASE_URL or the PostgreSQL connection variables first",
  );
export const db = new pg.Pool({ connectionString: process.env.DATABASE_URL });
export const schema = readFileSync(
  new URL("./schema.sql", import.meta.url),
  "utf8",
);
