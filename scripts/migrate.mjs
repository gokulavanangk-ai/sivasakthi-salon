import { readFile } from "node:fs/promises";
import pg from "pg";
import { loadEnvironment, envFileArgument } from "./load-env.mjs";

await loadEnvironment(envFileArgument());
const connectionString = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
if (!connectionString) throw new Error("Set DATABASE_URL_UNPOOLED before running the database migration.");
if (new URL(connectionString).hostname.includes("-pooler")) throw new Error("Migrations require DATABASE_URL_UNPOOLED. Run neon env pull to fetch the direct connection.");
const client = new pg.Client({ connectionString, connectionTimeoutMillis: 15000 });
try {
  await client.connect();
  await client.query("BEGIN");
  await client.query(await readFile(new URL("../db/schema.sql", import.meta.url), "utf8"));
  await client.query("COMMIT");
  console.log(`Database schema installed on ${process.env.NEON_BRANCH || "configured branch"} using the direct connection.`);
} catch (error) {
  await client.query("ROLLBACK").catch(() => {});
  throw error;
} finally {
  await client.end();
}
