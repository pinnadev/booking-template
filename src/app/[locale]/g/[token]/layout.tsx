import { ClientMessages } from "@/i18n/client-messages";
import { GuestProvider } from "@/components/guest/guest-context";
import { GuestShell } from "@/components/guest/guest-shell";
import { pageParams } from "@/i18n/page";
import { listConversation } from "@/server/services/assistant";
import { loadGuestView } from "./data";

export default async function GuestLayout({ children, params }: LayoutProps<"/[locale]/g/[token]">) {
  const { token } = await pageParams(params);
  const view = await loadGuestView(token);
  const conversation = await listConversation(view.reservation.id);
  const assistantHistory = conversation.flatMap((exchange) => [
    { role: "user" as const, content: exchange.question },
    { role: "assistant" as const, content: exchange.answer },
  ]);

  return (
    <ClientMessages namespaces={["app", "common", "guest"]}>
      <GuestProvider token={token}>
        <GuestShell
          basePath={`/g/${token}`}
          propertyName={view.property.name}
          layout={view.property.guestLayout}
          assistantHistory={assistantHistory}
        >
          {children}
        </GuestShell>
      </GuestProvider>
    </ClientMessages>
  );
}
