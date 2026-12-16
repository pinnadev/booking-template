"use client";

import { useFormatter, useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { useRouter } from "@/i18n/navigation";
import { ExtraValidationError, priceLine, type ExtraDefinition, type OrderLineInput } from "@/domain/extras";
import { localize, type Locale, type Localized } from "@/domain/localized";
import { Stepper } from "@/components/ui/stepper";
import { dayAsDate } from "@/lib/time";
import { useCartStore } from "@/stores/cart-store";
import { useGuest } from "./guest-context";

interface ExtraFormProps {
  extra: ExtraDefinition & { name: Localized };
  /** Paris days of the stay (`yyyy-MM-dd`), for the day picker. */
  stayDays: string[];
}

/** The server accepts at most 20 of anything in one line (see `orderLineInputSchema`). */
const MAX_QUANTITY = 20;

/** Configures one extra (day, quantity, options) and adds it to the cart. */
export function ExtraForm({ extra, stayDays }: ExtraFormProps) {
  const t = useTranslations("guest.extraForm");
  const format = useFormatter();
  const locale = useLocale() as Locale;
  const router = useRouter();
  const { basePath } = useGuest();
  const add = useCartStore((state) => state.add);
  const { pricing } = extra;
  const hasFixedDay = extra.kind === "earlyCheckIn" || extra.kind === "lateCheckOut" || extra.kind === "bundle";

  const [input, setInput] = useState<OrderLineInput>(() => ({
    extraId: extra.id,
    serviceDay: hasFixedDay ? undefined : (stayDays[1] ?? stayDays[0]),
    quantity: 1,
    days: 1,
    optionId: "options" in pricing && pricing.mode !== "items" ? pricing.options[0].id : undefined,
    roundTrip: false,
    items: [],
  }));
  const update = (patch: Partial<OrderLineInput>) => setInput((current) => ({ ...current, ...patch }));

  let estimate: number | null = null;
  try {
    estimate = priceLine(extra, input);
  } catch (error) {
    if (!(error instanceof ExtraValidationError)) throw error;
  }

  function itemQuantity(optionId: string) {
    return input.items?.find((item) => item.optionId === optionId)?.quantity ?? 0;
  }
  function setItemQuantity(optionId: string, quantity: number) {
    const others = (input.items ?? []).filter((item) => item.optionId !== optionId);
    update({ items: quantity > 0 ? [...others, { optionId, quantity }] : others });
  }

  function addToCart() {
    if (estimate === null) return;
    const day = input.serviceDay ? format.dateTime(dayAsDate(input.serviceDay), "shortDay") : null;
    add({ input, name: extra.name, estimatedCents: estimate, summary: day ?? "" });
    router.push(`${basePath}/cart`);
  }

  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={(event) => {
        event.preventDefault();
        addToCart();
      }}
    >
      {!hasFixedDay && (
        <fieldset className="fieldset">
          <legend className="fieldset-legend">{t("day")}</legend>
          <div className="flex flex-wrap gap-2">
            {stayDays.map((day) => (
              <label
                key={day}
                className={`btn has-focus-visible:outline-2 ${input.serviceDay === day ? "btn-primary btn-outline bg-primary/5" : ""}`}
              >
                <input
                  type="radio"
                  name="serviceDay"
                  value={day}
                  className="sr-only"
                  checked={input.serviceDay === day}
                  onChange={() => update({ serviceDay: day })}
                />
                {format.dateTime(dayAsDate(day), "shortDay")}
              </label>
            ))}
          </div>
        </fieldset>
      )}

      {pricing.mode === "items" && (
        <fieldset className="fieldset">
          <legend className="fieldset-legend">{t("items")}</legend>
          <ul className="list rounded-box border border-base-300 bg-base-100">
            {pricing.options.map((option) => (
              <li key={option.id} className="list-row items-center">
                <div className="list-col-grow">
                  <p className="font-semibold">{localize(option.name, locale)}</p>
                  <p className="text-sm text-muted">{format.number(option.priceCents / 100, "price")}</p>
                </div>
                <Stepper
                  label={localize(option.name, locale)}
                  labelHidden
                  value={itemQuantity(option.id)}
                  min={0}
                  max={MAX_QUANTITY}
                  onChange={(quantity) => setItemQuantity(option.id, quantity)}
                />
              </li>
            ))}
          </ul>
        </fieldset>
      )}

      {(pricing.mode === "optionPerPerson" || pricing.mode === "route") && (
        <fieldset className="fieldset">
          <legend className="fieldset-legend">{pricing.mode === "route" ? t("route") : t("menu")}</legend>
          {pricing.options.map((option) => (
            <label
              key={option.id}
              className={`label cursor-pointer justify-between rounded-field border bg-base-100 p-4 text-base-content transition-colors ${input.optionId === option.id ? "border-primary bg-primary/5" : "border-base-300"}`}
            >
              <span className="flex items-center gap-3">
                <input
                  type="radio"
                  name="option"
                  className="radio radio-primary"
                  checked={input.optionId === option.id}
                  onChange={() => update({ optionId: option.id })}
                />
                {localize(option.name, locale)}
              </span>
              <span className="text-sm">{format.number(option.priceCents / 100, "price")}</span>
            </label>
          ))}
        </fieldset>
      )}

      {pricing.mode === "route" && (
        <>
          <label className="fieldset">
            <span className="fieldset-legend">{t("pickupTime")}</span>
            <input
              type="time"
              className="input"
              value={input.serviceTime ?? ""}
              onChange={(event) => update({ serviceTime: event.target.value || undefined })}
            />
          </label>
          <label className="label cursor-pointer gap-3 rounded-field border border-base-300 bg-base-100 p-4 text-base-content">
            <input
              type="checkbox"
              className="checkbox checkbox-primary"
              checked={Boolean(input.roundTrip)}
              onChange={(event) => update({ roundTrip: event.target.checked })}
            />
            {t("roundTrip")}
          </label>
        </>
      )}

      {(pricing.mode === "perUnitPerDay" || pricing.mode === "optionPerPerson") && (
        <div className="rounded-field border border-base-300 bg-base-100 p-4">
          <Stepper
            label={pricing.mode === "perUnitPerDay" ? t("units") : t("people")}
            value={input.quantity ?? 1}
            min={1}
            max={MAX_QUANTITY}
            onChange={(quantity) => update({ quantity })}
          />
          {pricing.mode === "perUnitPerDay" && (
            <div className="mt-4 border-t border-base-300 pt-4">
              <Stepper
                label={t("days")}
                value={input.days ?? 1}
                min={1}
                max={stayDays.length}
                onChange={(days) => update({ days })}
              />
            </div>
          )}
        </div>
      )}

      <div className="sticky bottom-20 z-10 flex items-center gap-3 rounded-box border border-base-300 bg-base-100 p-3 shadow-soft lg:bottom-4">
        <div className="flex-1">
          <p className="text-xs text-muted">{t("total")}</p>
          <p className="text-2xl font-semibold tabular-nums">
            {estimate === null ? "–" : format.number(estimate / 100, "price")}
          </p>
        </div>
        <button type="submit" className="btn btn-primary" disabled={estimate === null}>
          {t("addToCart")}
        </button>
      </div>
    </form>
  );
}
