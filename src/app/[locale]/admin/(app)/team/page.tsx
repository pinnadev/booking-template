import { getFormatter, getTranslations } from "next-intl/server";
import { AdminPageHeader } from "@/components/admin/page-header";
import { AddAdminForm, ChangePasswordForm, DeleteAdminButton } from "@/components/admin/team-forms";
import { pageParams } from "@/i18n/page";
import { MIN_PASSWORD_LENGTH } from "@/server/auth/password";
import { getAdminSession } from "@/server/auth/session";
import { listAdminUsers } from "@/server/services/admin-users";
import { requireAdminPage } from "@/server/auth/require-admin";

export async function generateMetadata() {
  const t = await getTranslations("admin.team");
  return { title: t("title") };
}

export default async function TeamPage({ params }: PageProps<"/[locale]/admin/team">) {
  await pageParams(params);
  await requireAdminPage();
  const t = await getTranslations("admin.team");
  const format = await getFormatter();
  const [users, session] = await Promise.all([listAdminUsers(), getAdminSession()]);

  return (
    <div className="flex max-w-4xl flex-col gap-8">
      <AdminPageHeader title={t("title")} description={t("description")} />
      <ul className="list rounded-box border border-base-300 bg-base-100">
        {users.map((user) => (
          <li key={user.id} className="list-row items-center">
            <span className="grid size-10 place-items-center rounded-full bg-primary/5 font-semibold text-primary">
              {user.name.slice(0, 1).toUpperCase()}
            </span>
            <div className="list-col-grow">
              <p className="font-semibold">
                {user.name}
                {user.id === session?.userId && <span className="badge badge-ghost badge-sm ml-2">{t("you")}</span>}
              </p>
              <p className="text-sm text-muted">
                {user.email} · {t("since", { date: format.dateTime(user.createdAt, "shortDay") })}
              </p>
            </div>
            {user.id !== session?.userId && <DeleteAdminButton id={user.id} email={user.email} />}
          </li>
        ))}
      </ul>
      <AddAdminForm minPasswordLength={MIN_PASSWORD_LENGTH} />
      <ChangePasswordForm minPasswordLength={MIN_PASSWORD_LENGTH} />
    </div>
  );
}
