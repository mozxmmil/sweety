import { db, schema } from "./db";

try {
  await db.query(schema);
  console.log("Sweety tables are ready.");
} finally {
  await db.end();
}
