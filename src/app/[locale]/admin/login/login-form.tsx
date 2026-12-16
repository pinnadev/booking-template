"use client";

import { useTranslations } from "next-intl";
import { useActionState } from "react";
import { login, type LoginState } from "./actions";

export function LoginForm({ next }: { next?: string }) {
  const t = useTranslations("admin.login");
  const [state, action, pending] = useActionState<LoginState, FormData>(login, { error: null, email: "" });

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="next" value={next ?? ""} />
      <label className="fieldset">
        <span className="fieldset-legend">{t("email")}</span>
        <input
          name="email"
          type="email"
          autoComplete="username"
          required
          className="input w-full"
          placeholder="email@example.com"
          defaultValue={state.email}
          key={state.email}
        />
      </label>
      <label className="fieldset">
        <span className="fieldset-legend">{t("password")}</span>
        <input
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className="input w-full"
          autoFocus={Boolean(state.error)}
        />
      </label>
      {state.error && (
        <p role="alert" className="text-sm text-error">
          {t(state.error)}
        </p>
      )}
      <button className="btn btn-primary" disabled={pending}>
        {pending ? t("submitting") : t("submit")}
      </button>
    </form>
  );
}
