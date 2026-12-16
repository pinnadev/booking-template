/** Imported first by every script: `.env` when present, the host's variables otherwise. */
import { loadEnvFileIfPresent } from "../src/server/db/local-file";

loadEnvFileIfPresent();
