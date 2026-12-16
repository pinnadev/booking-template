/**
 * Creates a back-office account, or resets its password if the email exists.
 * Does not touch any other data (unlike `db:seed`).
 *
 *   npm run admin:create -- --email you@example.com --name "Your Name"
 *
 * The password is read from ADMIN_PASSWORD, or asked for when it is empty.
 */
import "./load-env";
import { parseArgs } from "node:util";
import { createInterface } from "node:readline/promises";
import { MIN_PASSWORD_LENGTH } from "../src/server/auth/password";
import { createAdminUser } from "../src/server/services/admin-users";

async function askPassword(): Promise<string> {
  const prompt = createInterface({ input: process.stdin, output: process.stdout });
  const answer = await prompt.question(`Password (${MIN_PASSWORD_LENGTH} characters minimum): `);
  prompt.close();
  return answer;
}

async function main() {
  const { values } = parseArgs({
    options: { email: { type: "string" }, name: { type: "string", default: "Admin" } },
  });
  const email = values.email ?? process.env.ADMIN_EMAIL;
  if (!email) throw new Error("Give an email: npm run admin:create -- --email you@example.com");
  const password = process.env.ADMIN_PASSWORD || (await askPassword());

  const user = await createAdminUser({ email, name: values.name ?? "Admin", password }, { overwrite: true });
  console.log(`Account ready: ${user.email}. Sign in at ${process.env.APP_URL ?? "http://localhost:3000"}/fr/admin`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
