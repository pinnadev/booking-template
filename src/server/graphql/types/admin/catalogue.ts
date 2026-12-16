import { GUEST_LAYOUTS } from "@/domain/guest-layout";
import { PROVIDER_ROLES } from "@/domain/providers";
import type { Property, Provider } from "@/server/db/schema";
import { createExtra, setExtraActive, updateExtra } from "@/server/services/extras";
import { createProperty, updateGuidebook, updateProperty } from "@/server/services/properties";
import { createProvider, deleteProvider, updateProvider } from "@/server/services/providers";
import { requireAdmin, type Builder } from "../../builder";

import type { CommonTypes } from "../common";

export function defineCatalogueTypes(builder: Builder, { ExtraKindEnum, ExtraRef }: CommonTypes) {
  const AdminPropertyRef = builder.objectRef<Property>("AdminProperty").implement({
    fields: (t) => ({
      id: t.exposeID("id"),
      slug: t.exposeString("slug"),
      name: t.exposeString("name"),
      guidebook: t.field({ type: "JSON", resolve: (property) => property.guidebook }),
    }),
  });

  const GuestLayoutEnum = builder.enumType("GuestLayout", { values: GUEST_LAYOUTS });

  const PropertyInput = builder.inputType("PropertyInput", {
    fields: (t) => ({
      slug: t.string({ required: true }),
      name: t.string({ required: true }),
      address: t.string({ required: true }),
      doorCode: t.string({ required: true }),
      wifiNetwork: t.string({ required: true }),
      wifiPassword: t.string({ required: true }),
      checkInTime: t.string({ required: true, description: "HH:mm, Paris" }),
      checkOutTime: t.string({ required: true, description: "HH:mm, Paris" }),
      guestLayout: t.field({
        type: GuestLayoutEnum,
        description: "Navigation of the guidebook. Omitted: the layout of the brief (`menu`).",
      }),
    }),
  });

  const LocalizedInput = builder.inputType("LocalizedInput", {
    fields: (t) => ({ fr: t.string({ required: true }), en: t.string({ required: true }) }),
  });

  const ExtraInput = builder.inputType("ExtraInput", {
    fields: (t) => ({
      slug: t.string({ required: true }),
      kind: t.field({ type: ExtraKindEnum, required: true }),
      name: t.field({ type: LocalizedInput, required: true }),
      description: t.field({ type: LocalizedInput, required: true }),
      imageUrl: t.string({ description: "From POST /api/admin/images, or an https URL." }),
      pricing: t.field({ type: "JSON", required: true, description: "See `pricingSchema` in src/domain/extras.ts." }),
      deadline: t.field({ type: "JSON", required: true, description: "See `deadlineSchema` in src/domain/extras.ts." }),
      includes: t.field({ type: [ExtraKindEnum], description: "Bundles only." }),
      providerId: t.id(),
      position: t.int({ required: true }),
      active: t.boolean({ required: true }),
    }),
  });

  const ProviderRoleEnum = builder.enumType("ProviderRole", { values: PROVIDER_ROLES });

  const ProviderRef = builder.objectRef<Provider>("Provider").implement({
    fields: (t) => ({
      id: t.exposeID("id"),
      name: t.exposeString("name"),
      role: t.field({ type: ProviderRoleEnum, resolve: (provider) => provider.role }),
      phone: t.exposeString("phone", { nullable: true }),
      email: t.exposeString("email", { nullable: true }),
    }),
  });

  const ProviderInput = builder.inputType("ProviderInput", {
    fields: (t) => ({
      name: t.string({ required: true }),
      role: t.field({ type: ProviderRoleEnum, required: true }),
      phone: t.string(),
      email: t.string(),
    }),
  });

  /** Zod validates the JSON fields; GraphQL only guarantees they are present. */
  function toExtraInput(input: typeof ExtraInput.$inferInput) {
    return { ...input, pricing: input.pricing as never, deadline: input.deadline as never };
  }

  builder.mutationFields((t) => ({
    createProperty: t.field({
      type: AdminPropertyRef,
      description: "Creates a property with an empty guidebook.",
      args: { input: t.arg({ type: PropertyInput, required: true }) },
      resolve: (_, { input }, context) => {
        requireAdmin(context);
        return createProperty({ ...input, guestLayout: input.guestLayout ?? undefined });
      },
    }),
    updateProperty: t.field({
      type: AdminPropertyRef,
      args: { id: t.arg.id({ required: true }), input: t.arg({ type: PropertyInput, required: true }) },
      resolve: (_, { id, input }, context) => {
        requireAdmin(context);
        return updateProperty(id, { ...input, guestLayout: input.guestLayout ?? undefined });
      },
    }),
    updateGuidebook: t.field({
      type: "JSON",
      description: "Replaces the guidebook content, validated by `guidebookSchema`. Returns the saved document.",
      args: { propertyId: t.arg.id({ required: true }), guidebook: t.arg({ type: "JSON", required: true }) },
      resolve: (_, { propertyId, guidebook }, context) => {
        requireAdmin(context);
        return updateGuidebook(propertyId, guidebook);
      },
    }),
    createExtra: t.field({
      type: ExtraRef,
      args: { propertyId: t.arg.id({ required: true }), input: t.arg({ type: ExtraInput, required: true }) },
      resolve: (_, { propertyId, input }, context) => {
        requireAdmin(context);
        return createExtra(propertyId, toExtraInput(input));
      },
    }),
    updateExtra: t.field({
      type: ExtraRef,
      description: "New prices apply to new orders only.",
      args: { id: t.arg.id({ required: true }), input: t.arg({ type: ExtraInput, required: true }) },
      resolve: (_, { id, input }, context) => {
        requireAdmin(context);
        return updateExtra(id, toExtraInput(input));
      },
    }),
    setExtraActive: t.field({
      type: ExtraRef,
      args: { id: t.arg.id({ required: true }), active: t.arg.boolean({ required: true }) },
      resolve: (_, { id, active }, context) => {
        requireAdmin(context);
        return setExtraActive(id, active);
      },
    }),
    createProvider: t.field({
      type: ProviderRef,
      args: { input: t.arg({ type: ProviderInput, required: true }) },
      resolve: (_, { input }, context) => {
        requireAdmin(context);
        return createProvider(input);
      },
    }),
    updateProvider: t.field({
      type: ProviderRef,
      args: { id: t.arg.id({ required: true }), input: t.arg({ type: ProviderInput, required: true }) },
      resolve: (_, { id, input }, context) => {
        requireAdmin(context);
        return updateProvider(id, input);
      },
    }),
    deleteProvider: t.boolean({
      description: "The extras of this provider stay, with no provider assigned.",
      args: { id: t.arg.id({ required: true }) },
      resolve: async (_, { id }, context) => {
        requireAdmin(context);
        await deleteProvider(id);
        return true;
      },
    }),
  }));
}
