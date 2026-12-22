import "server-only";
import { Pool } from "pg";
import { attachDatabasePool } from "@vercel/functions";
import { parseEnv } from "@neon/env";
import neonConfig from "../../neon";
import { requireDatabaseConfiguration } from "./media-config";
const state = globalThis as typeof globalThis & { salonDatabase?: Pool };
export function database() {
  requireDatabaseConfiguration();
  if (!state.salonDatabase) {
    const { postgres } = parseEnv(neonConfig, ["DATABASE_URL"]);
    state.salonDatabase = new Pool({
      connectionString: postgres.databaseUrl,
      max: 3,
      idleTimeoutMillis: 10000,
      connectionTimeoutMillis: 10000,
    });
    attachDatabasePool(state.salonDatabase);
  }
  return state.salonDatabase;
}
