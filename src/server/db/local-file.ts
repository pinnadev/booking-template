import { existsSync, mkdirSync } from "node:fs";
import path from "node:path";

/** Used when DATABASE_URL is empty: a SQLite file next to the code, fine for development only. */
export const DEFAULT_DATABASE_URL = "file:./data/dev.db";

/**
 * SQLite cannot create the folder of its file and fails with a bare "error 14"
 * (`SQLITE_CANTOPEN`). For a local `file:` URL, create the folder first.
 * Remote URLs (`libsql://…` on Turso) are left alone.
 */
export function ensureDatabaseFolder(url: string): string {
  if (url.startsWith("file:")) {
    const file = url.slice("file:".length).split("?")[0];
    if (file && file !== ":memory:") mkdirSync(path.dirname(path.resolve(file)), { recursive: true });
  }
  return url;
}

/**
 * Reads `.env` when there is one, for the command-line scripts (db:push, db:seed,
 * admin:create). On a server the variables may come from the host instead (Plesk):
 * a missing file is not an error, and a variable already set is never overwritten.
 */
export function loadEnvFileIfPresent(file = ".env"): void {
  if (existsSync(file)) process.loadEnvFile(file);
}
