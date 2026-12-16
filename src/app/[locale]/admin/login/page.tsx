import { getTranslations } from "next-intl/server";
import { BrandMark } from "@/components/ui/brand-mark";
import { redirect } from "@/i18n/navigation";
import { pageParams } from "@/i18n/page";
import { getAdminSession } from "@/server/auth/session";
import { LoginForm } from "./login-form";

export async function generateMetadata() {
  const t = await getTranslations("admin.login");
  return { title: t("title") };
}

export default async function LoginPage({ params, searchParams }: PageProps<"/[locale]/admin/login">) {
  const { locale } = await pageParams(params);
  const { next } = await searchParams;
  // Already signed in (an old bookmark, the back button): go straight to the back-office.
  if (await getAdminSession()) redirect({ href: "/admin", locale });
  const t = await getTranslations("admin.login");

  return (
    <main className="grid min-h-dvh place-items-center p-4">
      <div className="card w-full max-w-sm border border-base-300 bg-base-100 shadow-soft">
        <div className="card-body gap-4">
          <div className="flex items-center gap-3">
            <BrandMark />
            <h1 className="text-xl font-semibold">{t("title")}</h1>
          </div>
          <LoginForm next={typeof next === "string" ? next : undefined} />
        </div>
      </div>
    </main>
  );
}
