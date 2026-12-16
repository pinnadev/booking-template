"use client";

import { useLocale, useTranslations } from "next-intl";
import { useState, type FormEvent } from "react";
import { CopyButton } from "@/components/ui/copy-button";
import { ErrorMessage } from "@/components/ui/error-message";
import { InvalidFieldsProvider, TextField } from "@/components/ui/form-fields";
import { useMutation } from "@/components/ui/use-mutation";
import type { Locale } from "@/domain/localized";
import { gqlRequest } from "@/graphql/client";
import { graphql } from "@/graphql/generated";
import type { ReservationInput } from "@/graphql/generated/graphql";
import { useRouter } from "@/i18n/navigation";

const CreateReservationMutation = graphql(`
  mutation CreateReservation($input: ReservationInput!) {
    createReservation(input: $input) {
      id
      reference
      guestLink
    }
  }
`);

const UpdateReservationMutation = graphql(`
  mutation UpdateReservation($id: ID!, $input: ReservationInput!) {
    updateReservation(id: $id, input: $input) {
      id
    }
  }
`);

export interface ReservationFormValues {
  propertyId: string;
  reference: string;
  guestName: string;
  guestEmail: string;
  guestCount: number | null;
  locale: Locale;
  arrivalDay: string;
  departureDay: string;
}

function readForm(form: HTMLFormElement): ReservationInput {
  const data = new FormData(form);
  const text = (name: string) => String(data.get(name) ?? "").trim();
  const guestCount = Number(data.get("guestCount"));
  return {
    propertyId: text("propertyId"),
    reference: text("reference"),
    guestName: text("guestName"),
    guestEmail: text("guestEmail") || null,
    guestCount: guestCount > 0 ? guestCount : null,
    locale: text("locale") === "en" ? "en" : "fr",
    arrivalDay: text("arrivalDay"),
    departureDay: text("departureDay"),
  };
}

/**
 * Creates a reservation (then shows its guest link, ready to paste into the welcome email)
 * or, with `reservationId`, edits one.
 */
export function ReservationForm({
  properties,
  reservationId,
  initial,
}: {
  properties: { id: string; name: string }[];
  reservationId?: string;
  initial?: ReservationFormValues;
}) {
  const t = useTranslations("admin.reservations.form");
  const uiLocale = useLocale() as Locale;
  const router = useRouter();
  const [created, setCreated] = useState<{ id: string; reference: string; guestLink: string } | null>(null);
  const [saved, setSaved] = useState(false);
  const [arrivalDay, setArrivalDay] = useState(initial?.arrivalDay ?? "");
  const save = useMutation(async (input: ReservationInput) => {
    if (reservationId) {
      await gqlRequest(UpdateReservationMutation, { id: reservationId, input });
      return { updated: true as const };
    }
    return (await gqlRequest(CreateReservationMutation, { input })).createReservation;
  });

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setSaved(false);
    const result = await save.run(readForm(form));
    if (!result) return; // the error is shown from `save.errorCode`
    if ("updated" in result) {
      setSaved(true);
    } else {
      setCreated(result);
      form.reset();
      setArrivalDay("");
    }
  }

  if (created) {
    return (
      <div role="status" className="card border border-success/30 bg-base-100 shadow-soft">
        <div className="card-body gap-4">
          <h2 className="text-lg font-semibold">{t("created", { reference: created.reference })}</h2>
          <p className="text-sm text-muted">{t("createdBody")}</p>
          <div className="flex items-center gap-2 rounded-field bg-base-200 p-3">
            <code className="flex-1 truncate text-sm">{created.guestLink}</code>
            <CopyButton value={created.guestLink} label={t("link")} className="btn btn-primary btn-sm" />
          </div>
          <div className="card-actions justify-end">
            <button type="button" className="btn btn-ghost" onClick={() => setCreated(null)}>
              {t("createAnother")}
            </button>
            <button type="button" className="btn" onClick={() => router.push(`/admin/reservations/${created.id}`)}>
              {t("openReservation")}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <InvalidFieldsProvider fields={save.invalidFields}>
      <form onSubmit={onSubmit} className="card border border-base-300 bg-base-100">
        <div className="card-body gap-4">
          <div className="grid gap-x-6 sm:grid-cols-2">
            <label className="fieldset">
              <span className="fieldset-legend">{t("property")}</span>
              <select name="propertyId" className="select w-full" required defaultValue={initial?.propertyId}>
                {properties.map((property) => (
                  <option key={property.id} value={property.id}>
                    {property.name}
                  </option>
                ))}
              </select>
            </label>
            <TextField
              name="reference"
              label={t("reference")}
              required
              maxLength={40}
              placeholder="R-102"
              defaultValue={initial?.reference}
            />
            <TextField
              name="guestName"
              label={t("guestName")}
              required
              maxLength={120}
              placeholder={t("guestNamePlaceholder")}
              defaultValue={initial?.guestName}
            />
            <TextField
              name="guestEmail"
              type="email"
              label={t("guestEmail")}
              placeholder="email@example.com"
              defaultValue={initial?.guestEmail}
            />
            <TextField
              name="arrivalDay"
              type="date"
              label={t("arrival")}
              required
              value={arrivalDay}
              onChange={(event) => setArrivalDay(event.target.value)}
            />
            <TextField
              name="departureDay"
              type="date"
              label={t("departure")}
              required
              min={arrivalDay || undefined}
              defaultValue={initial?.departureDay}
            />
            <TextField
              name="guestCount"
              type="number"
              label={t("guestCount")}
              min={1}
              max={20}
              defaultValue={initial?.guestCount ?? undefined}
            />
            <label className="fieldset">
              <span className="fieldset-legend">{t("language")}</span>
              <select name="locale" className="select w-full" defaultValue={initial?.locale ?? uiLocale}>
                <option value="fr">Français</option>
                <option value="en">English</option>
              </select>
            </label>
          </div>
          <p className="text-xs text-muted">{t("timesHint")}</p>
          <ErrorMessage code={save.errorCode} />
          {saved && (
            <p role="status" className="alert alert-success alert-soft text-sm">
              {t("saved")}
            </p>
          )}
          <div className="card-actions justify-end">
            <button className="btn btn-primary" disabled={save.pending}>
              {save.pending ? t("saving") : reservationId ? t("save") : t("submit")}
            </button>
          </div>
        </div>
      </form>
    </InvalidFieldsProvider>
  );
}
