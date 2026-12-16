"use client";

import { useTranslations } from "next-intl";
import { useState, type ReactNode } from "react";
import { ErrorMessage } from "@/components/ui/error-message";
import { InvalidFieldsProvider, LocalizedField, TextField } from "@/components/ui/form-fields";
import { Icon, type IconName } from "@/components/ui/icon";
import { ListEditor } from "@/components/ui/list-editor";
import { useMutation } from "@/components/ui/use-mutation";
import { useUnsavedChangesWarning } from "@/components/ui/use-unsaved-changes-warning";
import {
  GUIDEBOOK_SECTIONS,
  PLACE_CATEGORIES,
  type Guidebook,
  type GuidebookSection,
  type PlaceCategory,
} from "@/domain/guidebook";
import type { Localized } from "@/domain/localized";
import { gqlRequest } from "@/graphql/client";
import { graphql } from "@/graphql/generated";
import { ImageField, PhotoGallery } from "./image-upload";

const UpdateGuidebookMutation = graphql(`
  mutation UpdateGuidebook($propertyId: ID!, $guidebook: JSON!) {
    updateGuidebook(propertyId: $propertyId, guidebook: $guidebook)
  }
`);

const blank = (): Localized => ({ fr: "", en: "" });
const MAX_PHOTOS = 12;

const SECTION_ICONS: Record<GuidebookSection, IconName> = {
  welcome: "home",
  arrival: "key",
  accommodation: "bed",
  rules: "list",
  places: "pin",
  contacts: "phone",
};

function Block({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="card border border-base-300 bg-base-100">
      <div className="card-body gap-4">
        <div className="flex flex-col gap-1">
          <h3 className="font-semibold">{title}</h3>
          {hint && <p className="text-sm text-muted">{hint}</p>}
        </div>
        {children}
      </div>
    </section>
  );
}

/** One line for a folded list item: optional thumbnail, title, and a muted detail. */
function Summary({ title, detail, photo }: { title: string; detail?: string; photo?: string }) {
  return (
    <span className="flex items-center gap-3">
      {photo ? (
        // eslint-disable-next-line @next/next/no-img-element -- uploads are already resized by the server
        <img src={photo} alt="" className="size-9 shrink-0 rounded-field object-cover" />
      ) : null}
      <span className="min-w-0">
        <span className="block truncate font-semibold">{title}</span>
        {detail && <span className="block truncate text-sm text-muted">{detail}</span>}
      </span>
    </span>
  );
}

/**
 * Edits a guidebook section by section. The whole document is saved at once and
 * validated on the server by the same schema the guest pages rely on; changes in
 * several sections are kept until saved.
 */
export function GuidebookEditor({
  propertyId,
  initial,
  initialSection,
}: {
  propertyId: string;
  initial: Guidebook;
  initialSection: GuidebookSection;
}) {
  const t = useTranslations("admin.guidebook");
  const [book, setBook] = useState(initial);
  const [savedBook, setSavedBook] = useState(initial);
  const [justSaved, setJustSaved] = useState(false);
  const [section, setSection] = useState<GuidebookSection>(initialSection);
  const dirty = book !== savedBook;
  useUnsavedChangesWarning(dirty);
  const save = useMutation(() => gqlRequest(UpdateGuidebookMutation, { propertyId, guidebook: book }));

  const edit = (patch: Partial<Guidebook>) => {
    setJustSaved(false);
    setBook((current) => ({ ...current, ...patch }));
  };
  const editArrival = (patch: Partial<Guidebook["arrival"]>) => edit({ arrival: { ...book.arrival, ...patch } });
  const invalidUnder = (prefix: string) =>
    save.invalidFields.some((field) => field === prefix || field.startsWith(`${prefix}.`));
  const sectionInvalid = (id: GuidebookSection) =>
    GUIDEBOOK_SECTIONS.find((candidate) => candidate.id === id)!.keys.some((key) => invalidUnder(key));
  const counts: Record<GuidebookSection, number | null> = {
    welcome: book.photos.length,
    arrival: book.arrival.steps.length,
    accommodation: book.equipment.length,
    rules: book.checkoutChecklist.length,
    places: book.places.length,
    contacts: null,
  };

  function open(next: GuidebookSection) {
    setSection(next);
    // Keep the section in the address, so a reload or a shared link opens it.
    const url = new URL(window.location.href);
    url.searchParams.set("section", next);
    window.history.replaceState(window.history.state, "", url);
  }

  async function onSave() {
    const result = await save.run();
    if (result) {
      setSavedBook(book);
      setJustSaved(true);
    } else {
      // Show the first section the server rejected.
      const rejected = GUIDEBOOK_SECTIONS.find((candidate) => sectionInvalid(candidate.id));
      if (rejected) open(rejected.id);
    }
  }

  return (
    <InvalidFieldsProvider fields={save.invalidFields}>
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        <nav aria-label={t("sectionsLabel")} className="lg:sticky lg:top-20 lg:w-56 lg:shrink-0">
          <ul className="-mx-1 flex gap-1 overflow-x-auto px-1 [scrollbar-width:none] lg:flex-col lg:overflow-visible">
            {GUIDEBOOK_SECTIONS.map((candidate) => {
              const active = candidate.id === section;
              const count = counts[candidate.id];
              return (
                <li key={candidate.id} className="shrink-0">
                  <button
                    type="button"
                    aria-current={active ? "true" : undefined}
                    onClick={() => open(candidate.id)}
                    className={`flex w-full items-center gap-3 rounded-field px-3 py-2.5 text-left text-sm transition-colors ${
                      active ? "bg-primary/5 font-semibold text-primary" : "text-base-content hover:bg-base-200"
                    }`}
                  >
                    <Icon name={SECTION_ICONS[candidate.id]} className="size-4" />
                    <span className="flex-1 whitespace-nowrap">{t(`sections.${candidate.id}`)}</span>
                    {sectionInvalid(candidate.id) ? (
                      <span className="size-2 rounded-full bg-error" aria-label={t("sectionInvalid")} />
                    ) : (
                      count !== null && <span className="text-xs text-muted tabular-nums">{count}</span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="flex min-w-0 flex-1 flex-col gap-6 pb-24">
          <header className="flex flex-col gap-1">
            <h2 className="text-lg font-semibold">{t(`sections.${section}`)}</h2>
            <p className="text-sm text-muted">{t(`sectionHints.${section}`)}</p>
          </header>

          {section === "welcome" && (
            <>
              <Block title={t("photos")} hint={t("photosHint")}>
                <PhotoGallery photos={book.photos} onChange={(photos) => edit({ photos })} max={MAX_PHOTOS} />
              </Block>
              <Block title={t("welcome")}>
                <LocalizedField
                  label={t("welcomeText")}
                  value={book.welcome}
                  onChange={(welcome) => edit({ welcome })}
                  multiline
                  path="welcome"
                />
              </Block>
            </>
          )}

          {section === "arrival" && (
            <>
              <Block title={t("arrivalSteps")} hint={t("arrivalStepsHint")}>
                <ListEditor
                  items={book.arrival.steps}
                  onChange={(steps) => editArrival({ steps })}
                  createItem={(): Guidebook["arrival"]["steps"][number] => ({ text: blank() })}
                  addLabel={t("addStep")}
                  itemLabel={(index) => t("step", { number: index + 1 })}
                  isInvalid={(index) => invalidUnder(`arrival.steps.${index}`)}
                  renderItem={(step, update, index) => (
                    <div className="flex flex-col gap-3 sm:flex-row">
                      <div className="pt-3">
                        <ImageField
                          variant="thumb"
                          label={t("stepPhoto", { number: index + 1 })}
                          value={step.photoUrl}
                          onChange={(photoUrl) => update({ ...step, photoUrl })}
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <LocalizedField
                          label={t("step", { number: index + 1 })}
                          value={step.text}
                          onChange={(text) => update({ ...step, text })}
                          multiline
                          path={`arrival.steps.${index}.text`}
                        />
                      </div>
                    </div>
                  )}
                />
              </Block>

              <Block title={t("routes")}>
                <ListEditor
                  items={book.arrival.routes}
                  onChange={(routes) => editArrival({ routes })}
                  createItem={() => ({ from: blank(), directions: blank(), duration: blank() })}
                  addLabel={t("addRoute")}
                  itemLabel={(index) => book.arrival.routes[index]?.from.fr || t("route", { number: index + 1 })}
                  isInvalid={(index) => invalidUnder(`arrival.routes.${index}`)}
                  summary={(route, index) => (
                    <Summary
                      title={route.from.fr || t("route", { number: index + 1 })}
                      detail={route.duration.fr || route.directions.fr}
                    />
                  )}
                  renderItem={(route, update, index) => (
                    <div className="flex flex-col gap-1">
                      <LocalizedField
                        label={t("routeFrom")}
                        value={route.from}
                        onChange={(from) => update({ ...route, from })}
                        path={`arrival.routes.${index}.from`}
                      />
                      <LocalizedField
                        label={t("routeDirections")}
                        value={route.directions}
                        onChange={(directions) => update({ ...route, directions })}
                        multiline
                        path={`arrival.routes.${index}.directions`}
                      />
                      <LocalizedField
                        label={t("routeDuration")}
                        value={route.duration}
                        onChange={(duration) => update({ ...route, duration })}
                        path={`arrival.routes.${index}.duration`}
                      />
                    </div>
                  )}
                />
              </Block>

              <Block title={t("parking")}>
                <LocalizedField
                  label={t("parking")}
                  value={book.arrival.parking}
                  onChange={(parking) => editArrival({ parking })}
                  multiline
                  path="arrival.parking"
                />
              </Block>
            </>
          )}

          {section === "accommodation" && (
            <>
              <Block title={t("equipment")} hint={t("equipmentHint")}>
                <ListEditor
                  items={book.equipment}
                  onChange={(equipment) => edit({ equipment })}
                  createItem={(): Guidebook["equipment"][number] => ({ name: blank(), instructions: blank() })}
                  addLabel={t("addEquipment")}
                  itemLabel={(index) => book.equipment[index]?.name.fr || t("item", { number: index + 1 })}
                  isInvalid={(index) => invalidUnder(`equipment.${index}`)}
                  summary={(item, index) => (
                    <Summary
                      title={item.name.fr || t("item", { number: index + 1 })}
                      detail={item.instructions.fr}
                      photo={item.photoUrl}
                    />
                  )}
                  renderItem={(item, update, index) => (
                    <div className="flex flex-col gap-1">
                      <LocalizedField
                        label={t("equipmentName")}
                        value={item.name}
                        onChange={(name) => update({ ...item, name })}
                        path={`equipment.${index}.name`}
                      />
                      <LocalizedField
                        label={t("equipmentInstructions")}
                        value={item.instructions}
                        onChange={(instructions) => update({ ...item, instructions })}
                        multiline
                        path={`equipment.${index}.instructions`}
                      />
                      <div className="pt-3">
                        <ImageField
                          label={t("equipmentPhoto")}
                          value={item.photoUrl}
                          onChange={(photoUrl) => update({ ...item, photoUrl })}
                        />
                      </div>
                    </div>
                  )}
                />
              </Block>

              <Block title={t("warnings")} hint={t("warningsHint")}>
                <ListEditor
                  items={book.warnings}
                  onChange={(warnings) => edit({ warnings })}
                  createItem={blank}
                  addLabel={t("addWarning")}
                  itemLabel={(index) => t("item", { number: index + 1 })}
                  renderItem={(warning, update, index) => (
                    <LocalizedField
                      label={t("warning")}
                      value={warning}
                      onChange={update}
                      multiline
                      path={`warnings.${index}`}
                    />
                  )}
                />
              </Block>
            </>
          )}

          {section === "rules" && (
            <>
              <Block title={t("rules")}>
                <div className="flex flex-wrap gap-6">
                  {(["pets", "smoking", "parties"] as const).map((rule) => (
                    <label key={rule} className="label cursor-pointer gap-3 text-base-content">
                      <input
                        type="checkbox"
                        className="toggle toggle-primary"
                        checked={book.rules[rule]}
                        onChange={(event) => edit({ rules: { ...book.rules, [rule]: event.target.checked } })}
                      />
                      {t(`rule.${rule}`)}
                    </label>
                  ))}
                </div>
                <div className="grid max-w-md grid-cols-2 gap-4">
                  <TextField
                    type="time"
                    label={t("quietFrom")}
                    path="rules.quietHours.from"
                    value={book.rules.quietHours.from}
                    onChange={(event) =>
                      edit({
                        rules: { ...book.rules, quietHours: { ...book.rules.quietHours, from: event.target.value } },
                      })
                    }
                  />
                  <TextField
                    type="time"
                    label={t("quietTo")}
                    path="rules.quietHours.to"
                    value={book.rules.quietHours.to}
                    onChange={(event) =>
                      edit({
                        rules: { ...book.rules, quietHours: { ...book.rules.quietHours, to: event.target.value } },
                      })
                    }
                  />
                </div>
              </Block>

              <Block title={t("checklist")} hint={t("checklistHint")}>
                <ListEditor
                  items={book.checkoutChecklist}
                  onChange={(checkoutChecklist) => edit({ checkoutChecklist })}
                  createItem={blank}
                  addLabel={t("addChecklistItem")}
                  itemLabel={(index) => t("item", { number: index + 1 })}
                  renderItem={(item, update, index) => (
                    <LocalizedField
                      label={t("checklistItem")}
                      value={item}
                      onChange={update}
                      path={`checkoutChecklist.${index}`}
                    />
                  )}
                />
              </Block>
            </>
          )}

          {section === "places" && (
            <Block title={t("places")} hint={t("placesHint")}>
              <ListEditor
                items={book.places}
                onChange={(places) => edit({ places })}
                createItem={(): Guidebook["places"][number] => ({
                  category: "eat" as PlaceCategory,
                  name: "",
                  description: blank(),
                  address: "",
                  walkMinutes: null,
                })}
                addLabel={t("addPlace")}
                itemLabel={(index) => book.places[index]?.name || t("item", { number: index + 1 })}
                isInvalid={(index) => invalidUnder(`places.${index}`)}
                summary={(place, index) => (
                  <Summary
                    title={place.name || t("item", { number: index + 1 })}
                    detail={t(`category.${place.category}`)}
                    photo={place.photoUrl}
                  />
                )}
                renderItem={(place, update, index) => (
                  <div className="flex flex-col gap-1">
                    <div className="grid gap-x-4 sm:grid-cols-[1fr_2fr]">
                      <label className="fieldset">
                        <span className="fieldset-legend">{t("placeCategory")}</span>
                        <select
                          className="select w-full"
                          value={place.category}
                          onChange={(event) => update({ ...place, category: event.target.value as PlaceCategory })}
                        >
                          {PLACE_CATEGORIES.map((category) => (
                            <option key={category} value={category}>
                              {t(`category.${category}`)}
                            </option>
                          ))}
                        </select>
                      </label>
                      <TextField
                        label={t("placeName")}
                        path={`places.${index}.name`}
                        value={place.name}
                        onChange={(event) => update({ ...place, name: event.target.value })}
                      />
                    </div>
                    <LocalizedField
                      label={t("placeDescription")}
                      value={place.description}
                      onChange={(description) => update({ ...place, description })}
                      multiline
                      path={`places.${index}.description`}
                    />
                    <div className="grid gap-x-4 sm:grid-cols-[2fr_1fr]">
                      <TextField
                        label={t("placeAddress")}
                        path={`places.${index}.address`}
                        value={place.address}
                        onChange={(event) => update({ ...place, address: event.target.value })}
                      />
                      <TextField
                        type="number"
                        min={0}
                        max={240}
                        label={t("placeWalk")}
                        path={`places.${index}.walkMinutes`}
                        value={place.walkMinutes ?? ""}
                        onChange={(event) =>
                          update({
                            ...place,
                            walkMinutes:
                              event.target.value === "" ? null : Math.max(0, Math.round(Number(event.target.value))),
                          })
                        }
                      />
                    </div>
                    <div className="pt-3">
                      <ImageField
                        label={t("placePhoto")}
                        value={place.photoUrl}
                        onChange={(photoUrl) => update({ ...place, photoUrl })}
                      />
                    </div>
                  </div>
                )}
              />
            </Block>
          )}

          {section === "contacts" && (
            <Block title={t("contacts")}>
              <div className="grid gap-x-6 sm:grid-cols-2">
                <TextField
                  type="tel"
                  label={t("conciergePhone")}
                  path="contacts.conciergePhone"
                  value={book.contacts.conciergePhone}
                  onChange={(event) => edit({ contacts: { ...book.contacts, conciergePhone: event.target.value } })}
                />
                <TextField
                  type="email"
                  label={t("conciergeEmail")}
                  path="contacts.conciergeEmail"
                  value={book.contacts.conciergeEmail}
                  onChange={(event) => edit({ contacts: { ...book.contacts, conciergeEmail: event.target.value } })}
                />
              </div>
              {!book.contacts.conciergePhone.trim() && !book.contacts.conciergeEmail.trim() && (
                <p role="note" className="alert alert-warning alert-soft text-sm">
                  {t("contactsMissing")}
                </p>
              )}
              <LocalizedField
                label={t("openingHours")}
                value={book.contacts.openingHours}
                onChange={(openingHours) => edit({ contacts: { ...book.contacts, openingHours } })}
                path="contacts.openingHours"
              />
            </Block>
          )}

          <div className="sticky bottom-4 z-10 flex flex-wrap items-center gap-3 rounded-box border border-base-300 bg-base-100 p-3 shadow-soft">
            <p className="flex-1 text-sm text-muted" role="status">
              {save.pending ? t("saving") : justSaved ? t("saved") : dirty ? t("unsaved") : t("upToDate")}
            </p>
            <ErrorMessage code={save.errorCode} className="w-full sm:w-auto" />
            <button type="button" className="btn" disabled={!dirty || save.pending} onClick={() => setBook(savedBook)}>
              {t("discard")}
            </button>
            <button type="button" className="btn btn-primary" disabled={!dirty || save.pending} onClick={onSave}>
              {t("save")}
            </button>
          </div>
        </div>
      </div>
    </InvalidFieldsProvider>
  );
}
