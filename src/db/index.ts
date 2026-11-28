import { neon, Pool } from "@neondatabase/serverless";
import { drizzle as drizzleHttp } from "drizzle-orm/neon-http";
import { drizzle as drizzleServerless } from "drizzle-orm/neon-serverless";
import * as schema from "./schema";

function getConnectionString(): string {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL environment variable is not set.");
  }
  return url;
}

/**
 * Default Drizzle HTTP client (`neon-http`) for standard queries.
 * Passing `""` when DATABASE_URL is unset keeps build-time module imports safe;
 * executing a query without DATABASE_URL fails at query time.
 */
const sql = neon(process.env.DATABASE_URL ?? "");

export const db = drizzleHttp(sql, { schema });
export type Database = typeof db;

export type TransactionDb = Parameters<
  Parameters<ReturnType<typeof drizzleServerless<typeof schema>>["transaction"]>[0]
>[0];

/**
 * Runs an interactive transaction over a request-scoped Neon WebSocket Pool
 * and closes the pool immediately afterwards.
 */
export async function withTransaction<T>(
  fn: (tx: TransactionDb) => Promise<T>,
): Promise<T> {
  const pool = new Pool({ connectionString: getConnectionString() });
  const txDb = drizzleServerless(pool, { schema });
  try {
    return await txDb.transaction(fn);
  } finally {
    await pool.end();
  }
}
