"use client";

import { useTranslations } from "next-intl";
import { useState, type FormEvent } from "react";
import { ErrorMessage } from "@/components/ui/error-message";
import { InvalidFieldsProvider, TextField } from "@/components/ui/form-fields";
import { useMutation } from "@/components/ui/use-mutation";
import { gqlRequest } from "@/graphql/client";
import { graphql } from "@/graphql/generated";
import type { PropertyInput } from "@/graphql/generated/graphql";
import { useRouter } from "@/i18n/navigation";

const CreatePropertyMutation = graphql(`
  mutation CreateProperty($input: PropertyInput!) {
    createProperty(input: $input) {
      id
    }
  }
`);
const UpdatePropertyMutation = graphql(`
  mutation UpdateProperty($id: ID!, $input: PropertyInput!) {
    updateProperty(id: $id, input: $input) {
      id
    }
  }
`);

/** "Appartement Chartrons" → "appartement-chartrons". */
function slugify(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/** Name, address, door code, wifi and standard times. A new property then opens on its guidebook. */
export function PropertyForm({ propertyId, initial }: { propertyId?: string; initial?: PropertyInput }) {
  const t = useTranslations("admin.properties.form");
  const router = useRouter();
  const [slug, setSlug] = useState(initial?.slug ?? "");
  const [slugEdited, setSlugEdited] = useState(Boolean(initial));
  const [saved, setSaved] = useState(false);
  const save = useMutation(async (input: PropertyInput) => {
    if (propertyId) return (await gqlRequest(UpdatePropertyMutation, { id: propertyId, input })).updateProperty;
    return (await gqlRequest(CreatePropertyMutation, { input })).createProperty;
  });

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const text = (name: string) => String(data.get(name) ?? "").trim();
    setSaved(false);
    const result = await save.run({
      slug,
      name: text("name"),
      address: text("address"),
      doorCode: text("doorCode"),
      wifiNetwork: text("wifiNetwork"),
      wifiPassword: text("wifiPassword"),
      checkInTime: text("checkInTime"),
      checkOutTime: text("checkOutTime"),
      guestLayout: data.get("guestLayout") === "story" ? "story" : "menu",
    });
    if (!result) return;
    if (propertyId) setSaved(true);
    else router.push({ pathname: `/admin/properties/${result.id}`, query: { tab: "guidebook" } });
  }

  return (
    <InvalidFieldsProvider fields={save.invalidFields}>
      <form onSubmit={onSubmit} className="card border border-base-300 bg-base-100">
        <div className="card-body gap-6">
          <fieldset className="grid gap-x-6 sm:grid-cols-2">
            <legend className="mb-2 font-semibold">{t("general")}</legend>
            <TextField
              name="name"
              label={t("name")}
              required
              maxLength={120}
              defaultValue={initial?.name}
              onChange={(event) => {
                if (!slugEdited) setSlug(slugify(event.target.value));
              }}
            />
            <TextField
              name="slug"
              label={t("slug")}
              hint={t("slugHint")}
              required
              pattern="[a-z0-9]+(-[a-z0-9]+)*"
              value={slug}
              onChange={(event) => {
                setSlugEdited(true);
                setSlug(event.target.value);
              }}
            />
            <TextField
              name="address"
              label={t("address")}
              required
              className="sm:col-span-2"
              defaultValue={initial?.address}
            />
            <TextField
              name="checkInTime"
              type="time"
              label={t("checkIn")}
              required
              defaultValue={initial?.checkInTime ?? "16:00"}
            />
            <TextField
              name="checkOutTime"
              type="time"
              label={t("checkOut")}
              required
              defaultValue={initial?.checkOutTime ?? "11:00"}
            />
          </fieldset>
          <fieldset className="grid gap-x-6 sm:grid-cols-3">
            <legend className="mb-1 font-semibold">{t("access")}</legend>
            <p className="mb-2 text-sm text-muted sm:col-span-3">{t("accessHint")}</p>
            <TextField
              name="doorCode"
              label={t("doorCode")}
              required
              autoComplete="off"
              defaultValue={initial?.doorCode}
            />
            <TextField
              name="wifiNetwork"
              label={t("wifiNetwork")}
              required
              autoComplete="off"
              defaultValue={initial?.wifiNetwork}
            />
            <TextField
              name="wifiPassword"
              label={t("wifiPassword")}
              required
              autoComplete="off"
              defaultValue={initial?.wifiPassword}
            />
          </fieldset>
          <fieldset className="flex flex-col gap-3">
            <legend className="mb-1 font-semibold">{t("layout.title")}</legend>
            <p className="text-sm text-muted">{t("layout.hint")}</p>
            <div className="grid gap-3 sm:grid-cols-2">
              {(["menu", "story"] as const).map((layout) => (
                <label
                  key={layout}
                  className="flex cursor-pointer gap-3 rounded-box border border-base-300 p-4 transition-colors has-checked:border-primary has-checked:bg-primary/5"
                >
                  <input
                    type="radio"
                    name="guestLayout"
                    value={layout}
                    defaultChecked={(initial?.guestLayout ?? "menu") === layout}
                    className="radio radio-primary radio-sm mt-0.5"
                  />
                  <span className="flex flex-col gap-1">
                    <span className="font-semibold">{t(`layout.${layout}.name`)}</span>
                    <span className="text-sm text-muted">{t(`layout.${layout}.description`)}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          {propertyId && <p className="text-xs text-muted">{t("timesHint")}</p>}
          <ErrorMessage code={save.errorCode} />
          {saved && (
            <p role="status" className="alert alert-success alert-soft text-sm">
              {t("saved")}
            </p>
          )}
          <div className="card-actions justify-end">
            <button className="btn btn-primary" disabled={save.pending}>
              {save.pending ? t("saving") : propertyId ? t("save") : t("create")}
            </button>
          </div>
        </div>
      </form>
    </InvalidFieldsProvider>
  );
}
