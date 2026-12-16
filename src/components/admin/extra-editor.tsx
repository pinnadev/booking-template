"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { ErrorMessage } from "@/components/ui/error-message";
import { InvalidFieldsProvider, LocalizedField, TextField, useIsInvalid } from "@/components/ui/form-fields";
import { ListEditor } from "@/components/ui/list-editor";
import { useMutation } from "@/components/ui/use-mutation";
import { useUnsavedChangesWarning } from "@/components/ui/use-unsaved-changes-warning";
import {
  DEFAULT_PRICING_MODE,
  EXTRA_KINDS,
  PRICING_MODES,
  type Deadline,
  type ExtraInput,
  type ExtraKind,
  type ExtraOption,
  type Pricing,
} from "@/domain/extras";
import { gqlRequest } from "@/graphql/client";
import { graphql } from "@/graphql/generated";
import { useRouter } from "@/i18n/navigation";
import { ImageField } from "./image-upload";

const CreateExtraMutation = graphql(`
  mutation CreateExtra($propertyId: ID!, $input: ExtraInput!) {
    createExtra(propertyId: $propertyId, input: $input) {
      id
    }
  }
`);
const UpdateExtraMutation = graphql(`
  mutation UpdateExtra($id: ID!, $input: ExtraInput!) {
    updateExtra(id: $id, input: $input) {
      id
    }
  }
`);

type ExtraValues = Omit<ExtraInput, "includes" | "providerId"> & { includes: ExtraKind[]; providerId: string | null };

const newOption = (): ExtraOption => ({ id: crypto.randomUUID().slice(0, 8), name: { fr: "", en: "" }, priceCents: 0 });

/** Keeps the prices already typed when the pricing mode changes. */
function convertPricing(pricing: Pricing, mode: Pricing["mode"]): Pricing {
  const options = "options" in pricing ? pricing.options : [{ ...newOption(), priceCents: pricing.priceCents }];
  const priceCents = "priceCents" in pricing ? pricing.priceCents : (options[0]?.priceCents ?? 0);
  switch (mode) {
    case "flat":
    case "perUnitPerDay":
      return { mode, priceCents };
    case "items":
    case "optionPerPerson":
    case "route":
      return { mode, options };
  }
}

/** A price typed in euros (`12,50` or `12.50`), stored in cents. */
function EuroField({
  label,
  cents,
  onChange,
  path,
}: {
  label: string;
  cents: number;
  onChange: (cents: number) => void;
  path: string;
}) {
  const [text, setText] = useState((cents / 100).toFixed(2));
  const invalid = useIsInvalid(path);
  return (
    <label className="fieldset">
      <span className="fieldset-legend">{label}</span>
      <label className={`input w-36 ${invalid ? "input-error" : ""}`}>
        <input
          inputMode="decimal"
          value={text}
          aria-invalid={invalid || undefined}
          onChange={(event) => {
            setText(event.target.value);
            const value = Number(event.target.value.replace(",", "."));
            if (Number.isFinite(value) && value >= 0) onChange(Math.round(value * 100));
          }}
        />
        <span className="text-muted">€</span>
      </label>
    </label>
  );
}

/** Creates or edits one extra: texts, price, booking deadline, provider and visibility. */
export function ExtraEditor({
  propertyId,
  extraId,
  initial,
  providers,
}: {
  propertyId: string;
  extraId?: string;
  initial: ExtraValues;
  providers: { id: string; name: string }[];
}) {
  const t = useTranslations("admin.extras");
  const router = useRouter();
  const [values, setValues] = useState(initial);
  const [dirty, setDirty] = useState(false);
  useUnsavedChangesWarning(dirty);
  const save = useMutation(
    async () => {
      if (extraId) return (await gqlRequest(UpdateExtraMutation, { id: extraId, input: values })).updateExtra;
      return (await gqlRequest(CreateExtraMutation, { propertyId, input: values })).createExtra;
    },
    { refresh: false },
  );

  const edit = (patch: Partial<ExtraValues>) => {
    setDirty(true);
    setValues((current) => ({ ...current, ...patch }));
  };
  const { pricing, deadline } = values;
  const editDeadline = (patch: Partial<Deadline>) => edit({ deadline: { ...deadline, ...patch } as Deadline });

  async function onSave() {
    if (await save.run()) {
      setDirty(false);
      router.push({ pathname: `/admin/properties/${propertyId}`, query: { tab: "extras" } });
      router.refresh();
    }
  }

  return (
    <InvalidFieldsProvider fields={save.invalidFields}>
      <form
        className="flex flex-col gap-6"
        onSubmit={(event) => {
          event.preventDefault();
          void onSave();
        }}
      >
        <section className="card border border-base-300 bg-base-100">
          <div className="card-body gap-4">
            <h2 className="font-semibold">{t("general")}</h2>
            <div className="grid gap-x-6 sm:grid-cols-2">
              <label className="fieldset">
                <span className="fieldset-legend">{t("kind")}</span>
                <select
                  className="select w-full"
                  value={values.kind}
                  onChange={(event) => {
                    const kind = event.target.value as ExtraKind;
                    edit({ kind, pricing: convertPricing(pricing, DEFAULT_PRICING_MODE[kind]) });
                  }}
                >
                  {EXTRA_KINDS.map((kind) => (
                    <option key={kind} value={kind}>
                      {t(`kinds.${kind}`)}
                    </option>
                  ))}
                </select>
              </label>
              <TextField
                label={t("slug")}
                hint={t("slugHint")}
                path="slug"
                required
                pattern="[a-z0-9]+(-[a-z0-9]+)*"
                value={values.slug}
                onChange={(event) => edit({ slug: event.target.value })}
              />
            </div>
            <LocalizedField
              label={t("name")}
              value={values.name}
              onChange={(name) => edit({ name })}
              path="name"
              required
            />
            <LocalizedField
              label={t("description")}
              value={values.description}
              onChange={(description) => edit({ description })}
              multiline
              path="description"
            />
            <ImageField
              label={t("photo")}
              value={values.imageUrl}
              onChange={(imageUrl) => edit({ imageUrl: imageUrl ?? null })}
            />
            {values.kind === "bundle" && (
              <fieldset className="fieldset">
                <legend className="fieldset-legend">{t("includes")}</legend>
                <div className="flex flex-wrap gap-4">
                  {EXTRA_KINDS.filter((kind) => kind !== "bundle").map((kind) => (
                    <label key={kind} className="label cursor-pointer gap-2 text-base-content">
                      <input
                        type="checkbox"
                        className="checkbox checkbox-sm"
                        checked={values.includes.includes(kind)}
                        onChange={(event) =>
                          edit({
                            includes: event.target.checked
                              ? [...values.includes, kind]
                              : values.includes.filter((included) => included !== kind),
                          })
                        }
                      />
                      {t(`kinds.${kind}`)}
                    </label>
                  ))}
                </div>
              </fieldset>
            )}
          </div>
        </section>

        <section className="card border border-base-300 bg-base-100">
          <div className="card-body gap-4">
            <div className="flex flex-col gap-1">
              <h2 className="font-semibold">{t("pricing")}</h2>
              <p className="text-sm text-muted">{t("pricingHint")}</p>
            </div>
            <label className="fieldset max-w-sm">
              <span className="fieldset-legend">{t("pricingMode")}</span>
              <select
                className="select w-full"
                value={pricing.mode}
                onChange={(event) => edit({ pricing: convertPricing(pricing, event.target.value as Pricing["mode"]) })}
              >
                {PRICING_MODES.map((mode) => (
                  <option key={mode} value={mode}>
                    {t(`modes.${mode}`)}
                  </option>
                ))}
              </select>
            </label>
            {"priceCents" in pricing ? (
              <EuroField
                key={pricing.mode}
                label={pricing.mode === "flat" ? t("price") : t("pricePerUnitPerDay")}
                cents={pricing.priceCents}
                path="pricing.priceCents"
                onChange={(priceCents) => edit({ pricing: { ...pricing, priceCents } })}
              />
            ) : (
              <ListEditor
                items={pricing.options}
                onChange={(options) => edit({ pricing: { ...pricing, options } })}
                createItem={newOption}
                addLabel={t("addOption")}
                itemLabel={(index) => pricing.options[index]?.name.fr || t("option", { number: index + 1 })}
                renderItem={(option, update, index) => (
                  <div className="flex flex-col gap-1">
                    <LocalizedField
                      label={t("optionName")}
                      value={option.name}
                      onChange={(name) => update({ ...option, name })}
                      path={`pricing.options.${index}.name`}
                      required
                    />
                    <EuroField
                      label={
                        pricing.mode === "optionPerPerson"
                          ? t("pricePerPerson")
                          : pricing.mode === "route"
                            ? t("pricePerTrip")
                            : t("price")
                      }
                      cents={option.priceCents}
                      path={`pricing.options.${index}.priceCents`}
                      onChange={(priceCents) => update({ ...option, priceCents })}
                    />
                  </div>
                )}
              />
            )}
          </div>
        </section>

        <section className="card border border-base-300 bg-base-100">
          <div className="card-body gap-4">
            <div className="flex flex-col gap-1">
              <h2 className="font-semibold">{t("deadline")}</h2>
              <p className="text-sm text-muted">{t("deadlineHint")}</p>
            </div>
            <div className="grid gap-x-6 sm:grid-cols-2 lg:grid-cols-4">
              <label className="fieldset">
                <span className="fieldset-legend">{t("deadlineType")}</span>
                <select
                  className="select w-full"
                  value={deadline.type}
                  onChange={(event) =>
                    edit({
                      deadline:
                        event.target.value === "hoursBefore"
                          ? { type: "hoursBefore", anchor: deadline.anchor, hours: 12 }
                          : { type: "dayBefore", anchor: deadline.anchor, daysBefore: 1, time: "18:00" },
                    })
                  }
                >
                  <option value="dayBefore">{t("deadlineTypes.dayBefore")}</option>
                  <option value="hoursBefore">{t("deadlineTypes.hoursBefore")}</option>
                </select>
              </label>
              <label className="fieldset">
                <span className="fieldset-legend">{t("anchor")}</span>
                <select
                  className="select w-full"
                  value={deadline.anchor}
                  onChange={(event) => editDeadline({ anchor: event.target.value as Deadline["anchor"] })}
                >
                  {(["arrival", "departure", "service"] as const).map((anchor) => (
                    <option key={anchor} value={anchor}>
                      {t(`anchors.${anchor}`)}
                    </option>
                  ))}
                </select>
              </label>
              {deadline.type === "dayBefore" ? (
                <>
                  <TextField
                    type="number"
                    min={0}
                    max={30}
                    label={t("daysBefore")}
                    path="deadline.daysBefore"
                    value={deadline.daysBefore}
                    onChange={(event) =>
                      editDeadline({ daysBefore: Math.max(0, Math.round(Number(event.target.value) || 0)) })
                    }
                  />
                  <TextField
                    type="time"
                    label={t("at")}
                    path="deadline.time"
                    value={deadline.time}
                    onChange={(event) => editDeadline({ time: event.target.value })}
                  />
                </>
              ) : (
                <TextField
                  type="number"
                  min={1}
                  max={240}
                  label={t("hours")}
                  path="deadline.hours"
                  value={deadline.hours}
                  onChange={(event) =>
                    editDeadline({ hours: Math.max(1, Math.round(Number(event.target.value) || 1)) })
                  }
                />
              )}
            </div>
          </div>
        </section>

        <section className="card border border-base-300 bg-base-100">
          <div className="card-body gap-4">
            <h2 className="font-semibold">{t("operations")}</h2>
            <div className="grid gap-x-6 sm:grid-cols-3">
              <label className="fieldset">
                <span className="fieldset-legend">{t("provider")}</span>
                <select
                  className="select w-full"
                  value={values.providerId ?? ""}
                  onChange={(event) => edit({ providerId: event.target.value || null })}
                >
                  <option value="">{t("noProvider")}</option>
                  {providers.map((provider) => (
                    <option key={provider.id} value={provider.id}>
                      {provider.name}
                    </option>
                  ))}
                </select>
              </label>
              <TextField
                type="number"
                min={0}
                max={999}
                label={t("position")}
                hint={t("positionHint")}
                path="position"
                value={values.position}
                onChange={(event) => edit({ position: Math.max(0, Math.round(Number(event.target.value) || 0)) })}
              />
              <label className="label mt-8 cursor-pointer gap-3 self-start text-base-content">
                <input
                  type="checkbox"
                  className="toggle toggle-primary"
                  checked={values.active}
                  onChange={(event) => edit({ active: event.target.checked })}
                />
                {t("active")}
              </label>
            </div>
          </div>
        </section>

        <div className="sticky bottom-4 z-10 flex flex-wrap items-center justify-end gap-3 rounded-box border border-base-300 bg-base-100 p-3 shadow-soft">
          <ErrorMessage code={save.errorCode} className="flex-1" />
          <button className="btn btn-primary" disabled={save.pending}>
            {save.pending ? t("saving") : t("save")}
          </button>
        </div>
      </form>
    </InvalidFieldsProvider>
  );
}
