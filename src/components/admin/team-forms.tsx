"use client";

import { useTranslations } from "next-intl";
import { useState, type FormEvent } from "react";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { ErrorMessage } from "@/components/ui/error-message";
import { InvalidFieldsProvider, TextField } from "@/components/ui/form-fields";
import { useMutation } from "@/components/ui/use-mutation";
import { gqlRequest } from "@/graphql/client";
import { graphql } from "@/graphql/generated";

const CreateAdminUserMutation = graphql(`
  mutation CreateAdminUser($input: AdminUserInput!) {
    createAdminUser(input: $input) {
      id
      email
    }
  }
`);
const DeleteAdminUserMutation = graphql(`
  mutation DeleteAdminUser($id: ID!) {
    deleteAdminUser(id: $id)
  }
`);
const ChangeMyPasswordMutation = graphql(`
  mutation ChangeMyPassword($currentPassword: String!, $newPassword: String!) {
    changeMyPassword(currentPassword: $currentPassword, newPassword: $newPassword)
  }
`);

const field = (form: HTMLFormElement, name: string) => String(new FormData(form).get(name) ?? "");

/** Gives a colleague their own access. They can change the password once signed in. */
export function AddAdminForm({ minPasswordLength }: { minPasswordLength: number }) {
  const t = useTranslations("admin.team");
  const [added, setAdded] = useState<string | null>(null);
  const create = useMutation((form: HTMLFormElement) =>
    gqlRequest(CreateAdminUserMutation, {
      input: { email: field(form, "email"), name: field(form, "name"), password: field(form, "password") },
    }),
  );

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setAdded(null);
    const result = await create.run(form);
    if (result) {
      setAdded(result.createAdminUser.email);
      form.reset();
    }
  }

  return (
    <InvalidFieldsProvider fields={create.invalidFields}>
      <form onSubmit={onSubmit} className="card border border-base-300 bg-base-100">
        <div className="card-body gap-4">
          <h2 className="font-semibold">{t("addTitle")}</h2>
          <div className="grid gap-x-6 sm:grid-cols-3">
            <TextField name="name" label={t("name")} required maxLength={80} />
            <TextField name="email" type="email" label={t("email")} required autoComplete="off" />
            <TextField
              name="password"
              type="password"
              label={t("password")}
              required
              minLength={minPasswordLength}
              autoComplete="new-password"
              hint={t("passwordHint", { count: minPasswordLength })}
            />
          </div>
          <ErrorMessage code={create.errorCode} />
          {added && (
            <p role="status" className="alert alert-success alert-soft text-sm">
              {t("added", { email: added })}
            </p>
          )}
          <div className="card-actions justify-end">
            <button className="btn btn-primary" disabled={create.pending}>
              {t("add")}
            </button>
          </div>
        </div>
      </form>
    </InvalidFieldsProvider>
  );
}

export function DeleteAdminButton({ id, email }: { id: string; email: string }) {
  const t = useTranslations("admin.team");
  const remove = useMutation(() => gqlRequest(DeleteAdminUserMutation, { id }));
  return (
    <div className="flex flex-col items-end gap-1">
      <ConfirmButton
        className="btn btn-ghost btn-sm text-error"
        label={t("remove")}
        title={t("removeTitle", { email })}
        body={t("removeConfirm")}
        confirmLabel={t("remove")}
        danger
        disabled={remove.pending}
        onConfirm={() => remove.run()}
      />
      <ErrorMessage code={remove.errorCode} />
    </div>
  );
}

export function ChangePasswordForm({ minPasswordLength }: { minPasswordLength: number }) {
  const t = useTranslations("admin.team");
  const [done, setDone] = useState(false);
  const change = useMutation(
    (form: HTMLFormElement) =>
      gqlRequest(ChangeMyPasswordMutation, {
        currentPassword: field(form, "currentPassword"),
        newPassword: field(form, "newPassword"),
      }),
    { refresh: false },
  );

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setDone(false);
    if (await change.run(form)) {
      setDone(true);
      form.reset();
    }
  }

  return (
    <form onSubmit={onSubmit} className="card border border-base-300 bg-base-100">
      <div className="card-body gap-4">
        <h2 className="font-semibold">{t("passwordTitle")}</h2>
        <div className="grid gap-x-6 sm:grid-cols-2">
          <TextField
            name="currentPassword"
            type="password"
            label={t("currentPassword")}
            required
            autoComplete="current-password"
          />
          <TextField
            name="newPassword"
            type="password"
            label={t("newPassword")}
            required
            minLength={minPasswordLength}
            autoComplete="new-password"
            hint={t("passwordHint", { count: minPasswordLength })}
          />
        </div>
        <ErrorMessage code={change.errorCode} />
        {done && (
          <p role="status" className="alert alert-success alert-soft text-sm">
            {t("passwordChanged")}
          </p>
        )}
        <div className="card-actions justify-end">
          <button className="btn" disabled={change.pending}>
            {t("changePassword")}
          </button>
        </div>
      </div>
    </form>
  );
}
