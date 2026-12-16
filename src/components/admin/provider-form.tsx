"use client";

import { useTranslations } from "next-intl";
import type { FormEvent } from "react";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { ErrorMessage } from "@/components/ui/error-message";
import { InvalidFieldsProvider, TextField } from "@/components/ui/form-fields";
import { useMutation } from "@/components/ui/use-mutation";
import { PROVIDER_ROLES, type ProviderRole } from "@/domain/providers";
import { gqlRequest } from "@/graphql/client";
import { graphql } from "@/graphql/generated";
import type { ProviderInput } from "@/graphql/generated/graphql";
import { useRouter } from "@/i18n/navigation";

const CreateProviderMutation = graphql(`
  mutation CreateProvider($input: ProviderInput!) {
    createProvider(input: $input) {
      id
    }
  }
`);
const UpdateProviderMutation = graphql(`
  mutation UpdateProvider($id: ID!, $input: ProviderInput!) {
    updateProvider(id: $id, input: $input) {
      id
    }
  }
`);
const DeleteProviderMutation = graphql(`
  mutation DeleteProvider($id: ID!) {
    deleteProvider(id: $id)
  }
`);

export interface ProviderFormValues {
  name: string;
  role: ProviderRole;
  phone: string | null;
  email: string | null;
}

/** Creates a provider, or with `providerId` edits or deletes one. Goes back to the list when done. */
export function ProviderForm({ providerId, initial }: { providerId?: string; initial?: ProviderFormValues }) {
  const t = useTranslations("admin.providers");
  const router = useRouter();
  const save = useMutation(
    async (input: ProviderInput) => {
      if (providerId) return (await gqlRequest(UpdateProviderMutation, { id: providerId, input })).updateProvider;
      return (await gqlRequest(CreateProviderMutation, { input })).createProvider;
    },
    { refresh: false },
  );
  const remove = useMutation(() => gqlRequest(DeleteProviderMutation, { id: providerId ?? "" }), { refresh: false });

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const text = (name: string) => String(data.get(name) ?? "").trim() || null;
    const result = await save.run({
      name: text("name") ?? "",
      role: data.get("role") as ProviderRole,
      phone: text("phone"),
      email: text("email"),
    });
    if (result) {
      router.push("/admin/providers");
      router.refresh();
    }
  }

  return (
    <InvalidFieldsProvider fields={save.invalidFields}>
      <form onSubmit={onSubmit} className="card border border-base-300 bg-base-100">
        <div className="card-body gap-4">
          <div className="grid gap-x-6 sm:grid-cols-2">
            <TextField name="name" label={t("columns.name")} required maxLength={120} defaultValue={initial?.name} />
            <label className="fieldset">
              <span className="fieldset-legend">{t("columns.role")}</span>
              <select name="role" className="select w-full" defaultValue={initial?.role ?? "transport"}>
                {PROVIDER_ROLES.map((role) => (
                  <option key={role} value={role}>
                    {t(`roles.${role}`)}
                  </option>
                ))}
              </select>
            </label>
            <TextField name="phone" type="tel" label={t("phone")} defaultValue={initial?.phone ?? ""} />
            <TextField name="email" type="email" label={t("email")} defaultValue={initial?.email ?? ""} />
          </div>
          <ErrorMessage code={save.errorCode ?? remove.errorCode} />
          <div className="card-actions items-center justify-between">
            {providerId ? (
              <ConfirmButton
                className="btn btn-ghost text-error"
                label={t("delete")}
                title={t("deleteTitle")}
                body={t("deleteConfirm")}
                confirmLabel={t("delete")}
                danger
                disabled={remove.pending}
                onConfirm={async () => {
                  if (await remove.run()) {
                    router.push("/admin/providers");
                    router.refresh();
                  }
                }}
              />
            ) : (
              <span />
            )}
            <button className="btn btn-primary" disabled={save.pending}>
              {save.pending ? t("saving") : t("save")}
            </button>
          </div>
        </div>
      </form>
    </InvalidFieldsProvider>
  );
}
