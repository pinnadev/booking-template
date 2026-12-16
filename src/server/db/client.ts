import "server-only";
import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { env } from "@/lib/env";
import { ensureDatabaseFolder } from "./local-file";
import * as schema from "./schema";

function createDb() {
  const client = createClient({ url: ensureDatabaseFolder(env().DATABASE_URL), authToken: env().DATABASE_AUTH_TOKEN });
  return drizzle(client, { schema });
}

type Db = ReturnType<typeof createDb>;

// Reuse one connection across hot reloads in development, but not a stale schema:
// after a schema change the reloaded module brings new tables, so the instance is rebuilt.
const globalForDb = globalThis as unknown as { db?: Db; dbSchema?: typeof schema };

export function db(): Db {
  if (!globalForDb.db || globalForDb.dbSchema !== schema) {
    globalForDb.db = createDb();
    globalForDb.dbSchema = schema;
  }
  return globalForDb.db;
}
