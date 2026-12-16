import type { formats } from "@/i18n/formats";
import type { routing } from "@/i18n/routing";
import type messages from "../messages/fr.json";

// Makes `useTranslations` and `getTranslations` type-checked against the French
// messages: a missing or misspelled key is a compile error.
declare module "next-intl" {
  interface AppConfig {
    Locale: (typeof routing.locales)[number];
    Messages: typeof messages;
    Formats: typeof formats;
  }
}
