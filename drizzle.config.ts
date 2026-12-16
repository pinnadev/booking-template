import { defineConfig } from "drizzle-kit";
import { DEFAULT_DATABASE_URL, ensureDatabaseFolder, loadEnvFileIfPresent } from "./src/server/db/local-file";

loadEnvFileIfPresent();

export default defineConfig({
  schema: "./src/server/db/schema.ts",
  out: "./drizzle",
  dialect: "turso",
  dbCredentials: {
    url: ensureDatabaseFolder(process.env.DATABASE_URL || DEFAULT_DATABASE_URL),
    authToken: process.env.DATABASE_AUTH_TOKEN || undefined,
  },
});
