import { ClientMessages } from "@/i18n/client-messages";

/** Back-office texts for its client components (login form included), never sent to guest pages. */
export default function AdminRootLayout({ children }: LayoutProps<"/[locale]/admin">) {
  return <ClientMessages namespaces={["app", "common", "admin"]}>{children}</ClientMessages>;
}
