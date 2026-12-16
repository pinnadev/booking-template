import "server-only";
import { z } from "zod";
import { DEFAULT_DATABASE_URL } from "@/server/db/local-file";

const optional = z
  .string()
  .optional()
  .transform((value) => (value && value.trim() !== "" ? value : undefined));

const envSchema = z.object({
  APP_URL: z.string().url().default("http://localhost:3000"),
  DATABASE_URL: optional.transform((value) => value ?? DEFAULT_DATABASE_URL),
  DATABASE_AUTH_TOKEN: optional,
  /** Signs the admin session cookie. Generate one with `openssl rand -base64 32`. */
  AUTH_SECRET: z.string().min(32, "AUTH_SECRET must be at least 32 characters"),
  /** Lets `?at=2027-01-08T15:00` replace the clock, to demo every moment of a stay. */
  ENABLE_TIME_TRAVEL: z
    .enum(["true", "false"])
    .default("false")
    .transform((value) => value === "true"),
  STRIPE_SECRET_KEY: optional,
  STRIPE_WEBHOOK_SECRET: optional,
  OPENAI_API_KEY: optional,
  OPENAI_MODEL: optional,
  /** Folder where uploaded photos are written. It must survive deployments (not inside the build). */
  UPLOAD_DIR: z.string().default("./data/uploads"),
});

export type Env = z.infer<typeof envSchema>;

let cached: Env | undefined;

/** Reads and validates the server environment once, on first use (not at build time). */
export function env(): Env {
  cached ??= envSchema.parse(process.env);
  return cached;
}
