import { neon, neonConfig, Pool } from "@neondatabase/serverless";
import { drizzle as drizzleHttp } from "drizzle-orm/neon-http";
import { drizzle as drizzleServerless } from "drizzle-orm/neon-serverless";
import * as schema from "./schema";

const TRANSIENT_CODES = new Set([
  "ECONNRESET",
  "ECONNREFUSED",
  "ETIMEDOUT",
  "EAI_AGAIN",
  "UND_ERR_CONNECT_TIMEOUT",
  "UND_ERR_SOCKET",
  "UND_ERR_HEADERS_TIMEOUT",
]);

function isTransientNetworkError(error: unknown): boolean {
  if (!(error instanceof Error)) {
    return false;
  }
  if (error instanceof TypeError) {
    return true;
  }
  const cause = (error as Error & { cause?: { code?: string }; code?: string }).cause;
  const code = (error as Error & { code?: string }).code ?? cause?.code;
  return Boolean(code && TRANSIENT_CODES.has(code));
}

function isRetryableHttpStatus(status: number): boolean {
  return status === 502 || status === 503 || status === 504;
}

export async function neonFetchWithRetry(
  input: RequestInfo | URL,
  init?: RequestInit,
  fetchImpl: typeof globalThis.fetch = globalThis.fetch,
): Promise<Response> {
  const delaysMs = [150, 400];
  let lastError: unknown;

  for (let attempt = 0; attempt <= delaysMs.length; attempt++) {
    try {
      const response = await fetchImpl(input, init);
      if (isRetryableHttpStatus(response.status) && attempt < delaysMs.length) {
        await response.body?.cancel().catch(() => undefined);
        await new Promise((resolve) => setTimeout(resolve, delaysMs[attempt]));
        continue;
      }
      return response;
    } catch (error) {
      lastError = error;
      if (init?.signal?.aborted || !isTransientNetworkError(error) || attempt >= delaysMs.length) {
        throw error;
      }
      await new Promise((resolve) => setTimeout(resolve, delaysMs[attempt]));
    }
  }

  throw lastError;
}

neonConfig.fetchFunction = (input: RequestInfo | URL, init?: RequestInit) =>
  neonFetchWithRetry(input, init);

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
const sql = neon(process.env.DATABASE_URL ?? "", {
  fetchOptions: { cache: "no-store" },
});

export const db = drizzleHttp(sql, { schema });
export type Database = typeof db;

export type TransactionDb = Parameters<
  Parameters<ReturnType<typeof drizzleServerless<typeof schema>>["transaction"]>[0]
>[0];

/**
 * Runs an interactive transaction over a request-scoped Neon WebSocket Pool
 * and closes the pool immediately afterwards.
 */
export async function withTransaction<T>(fn: (tx: TransactionDb) => Promise<T>): Promise<T> {
  const pool = new Pool({ connectionString: getConnectionString() });
  const txDb = drizzleServerless(pool, { schema });
  try {
    return await txDb.transaction(fn);
  } finally {
    await pool.end();
  }
}
