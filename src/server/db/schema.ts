import { relations, sql } from "drizzle-orm";
import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import type { Deadline, ExtraKind, Pricing } from "@/domain/extras";
import type { Guidebook } from "@/domain/guidebook";
import type { GuestLayout } from "@/domain/guest-layout";
import type { Locale, Localized } from "@/domain/localized";
import type { AssistantOutcome } from "@/domain/assistant";
import type { ProviderRole } from "@/domain/providers";

const id = () =>
  text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID());
const createdAt = () =>
  integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .default(sql`(unixepoch() * 1000)`);

export const properties = sqliteTable("properties", {
  id: id(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  address: text("address").notNull(),
  /** Visible to the guest only inside the access window (business rule 1). */
  doorCode: text("door_code").notNull(),
  wifiNetwork: text("wifi_network").notNull(),
  wifiPassword: text("wifi_password").notNull(),
  /** Standard times, Paris wall clock (`HH:mm`). */
  checkInTime: text("check_in_time").notNull().default("16:00"),
  checkOutTime: text("check_out_time").notNull().default("11:00"),
  guidebook: text("guidebook", { mode: "json" }).$type<Guidebook>().notNull(),
  /** Navigation of the guidebook (see `GUEST_LAYOUTS`). */
  guestLayout: text("guest_layout").$type<GuestLayout>().notNull().default("menu"),
  createdAt: createdAt(),
});

export type ReservationStatus = "confirmed" | "cancelled";

export const reservations = sqliteTable(
  "reservations",
  {
    id: id(),
    reference: text("reference").notNull().unique(),
    propertyId: text("property_id")
      .notNull()
      .references(() => properties.id),
    guestName: text("guest_name").notNull(),
    guestEmail: text("guest_email"),
    guestCount: integer("guest_count"),
    locale: text("locale").$type<Locale>().notNull().default("fr"),
    arrivalAt: integer("arrival_at", { mode: "timestamp_ms" }).notNull(),
    departureAt: integer("departure_at", { mode: "timestamp_ms" }).notNull(),
    status: text("status").$type<ReservationStatus>().notNull().default("confirmed"),
    /** Secret part of the guest link. Whoever has it can read the guidebook, so it is long and random. */
    accessToken: text("access_token").notNull().unique(),
    checkedInAt: integer("checked_in_at", { mode: "timestamp_ms" }),
    checkedOutAt: integer("checked_out_at", { mode: "timestamp_ms" }),
    createdAt: createdAt(),
  },
  (table) => [index("reservations_property_idx").on(table.propertyId)],
);

export const extras = sqliteTable(
  "extras",
  {
    id: id(),
    propertyId: text("property_id")
      .notNull()
      .references(() => properties.id),
    slug: text("slug").notNull(),
    kind: text("kind").$type<ExtraKind>().notNull(),
    name: text("name", { mode: "json" }).$type<Localized>().notNull(),
    description: text("description", { mode: "json" }).$type<Localized>().notNull(),
    imageUrl: text("image_url"),
    pricing: text("pricing", { mode: "json" }).$type<Pricing>().notNull(),
    deadline: text("deadline", { mode: "json" }).$type<Deadline>().notNull(),
    /** For a bundle: the kinds it contains, shown to the guest. */
    includes: text("includes", { mode: "json" }).$type<ExtraKind[]>(),
    providerId: text("provider_id").references(() => providers.id),
    position: integer("position").notNull().default(0),
    active: integer("active", { mode: "boolean" }).notNull().default(true),
  },
  (table) => [index("extras_property_idx").on(table.propertyId)],
);

export type OrderStatus = "pendingPayment" | "paid" | "delivered" | "cancelled";

export const orders = sqliteTable(
  "orders",
  {
    id: id(),
    number: integer("number").notNull().unique(),
    reservationId: text("reservation_id")
      .notNull()
      .references(() => reservations.id),
    /** Business rule 2: an order is confirmed only once Stripe reports it paid. */
    status: text("status").$type<OrderStatus>().notNull().default("pendingPayment"),
    totalCents: integer("total_cents").notNull(),
    currency: text("currency").notNull().default("eur"),
    stripeSessionId: text("stripe_session_id").unique(),
    paidAt: integer("paid_at", { mode: "timestamp_ms" }),
    deliveredAt: integer("delivered_at", { mode: "timestamp_ms" }),
    createdAt: createdAt(),
  },
  (table) => [index("orders_reservation_idx").on(table.reservationId), index("orders_status_idx").on(table.status)],
);

export const orderLines = sqliteTable("order_lines", {
  id: id(),
  orderId: text("order_id")
    .notNull()
    .references(() => orders.id, { onDelete: "cascade" }),
  extraId: text("extra_id")
    .notNull()
    .references(() => extras.id),
  /** Paris day the service happens, `yyyy-MM-dd`. */
  serviceDay: text("service_day").notNull(),
  /** The guest's choices, as sent and validated (see `orderLineInputSchema`). */
  details: text("details", { mode: "json" }).$type<Record<string, unknown>>().notNull(),
  totalCents: integer("total_cents").notNull(),
});

export const providers = sqliteTable("providers", {
  id: id(),
  name: text("name").notNull(),
  role: text("role").$type<ProviderRole>().notNull(),
  phone: text("phone"),
  email: text("email"),
  createdAt: createdAt(),
});

export const adminUsers = sqliteTable("admin_users", {
  id: id(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  passwordHash: text("password_hash").notNull(),
  createdAt: createdAt(),
});

/**
 * One guest question to the guidebook assistant and its answer, kept for the
 * concierge (gaps in the guidebook, problems during the stay). Deleted with the
 * stay's other personal data after `ASSISTANT_RETENTION_DAYS` (see `services/assistant.ts`).
 */
export const assistantMessages = sqliteTable(
  "assistant_messages",
  {
    id: id(),
    reservationId: text("reservation_id")
      .notNull()
      .references(() => reservations.id, { onDelete: "cascade" }),
    locale: text("locale").$type<Locale>().notNull(),
    question: text("question").notNull(),
    answer: text("answer").notNull(),
    /** `notInGuidebook`: the concierge should complete the guidebook or call the guest. */
    outcome: text("outcome").$type<AssistantOutcome>().notNull(),
    createdAt: createdAt(),
  },
  (table) => [
    index("assistant_messages_reservation_idx").on(table.reservationId),
    index("assistant_messages_created_idx").on(table.createdAt),
  ],
);

export const propertiesRelations = relations(properties, ({ many }) => ({
  reservations: many(reservations),
  extras: many(extras),
}));
export const reservationsRelations = relations(reservations, ({ one, many }) => ({
  property: one(properties, { fields: [reservations.propertyId], references: [properties.id] }),
  orders: many(orders),
  assistantMessages: many(assistantMessages),
}));
export const assistantMessagesRelations = relations(assistantMessages, ({ one }) => ({
  reservation: one(reservations, { fields: [assistantMessages.reservationId], references: [reservations.id] }),
}));
export const extrasRelations = relations(extras, ({ one }) => ({
  property: one(properties, { fields: [extras.propertyId], references: [properties.id] }),
  provider: one(providers, { fields: [extras.providerId], references: [providers.id] }),
}));
export const ordersRelations = relations(orders, ({ one, many }) => ({
  reservation: one(reservations, { fields: [orders.reservationId], references: [reservations.id] }),
  lines: many(orderLines),
}));
export const orderLinesRelations = relations(orderLines, ({ one }) => ({
  order: one(orders, { fields: [orderLines.orderId], references: [orders.id] }),
  extra: one(extras, { fields: [orderLines.extraId], references: [extras.id] }),
}));

export type Property = typeof properties.$inferSelect;
export type Reservation = typeof reservations.$inferSelect;
export type Extra = typeof extras.$inferSelect;
export type Order = typeof orders.$inferSelect;
export type OrderLine = typeof orderLines.$inferSelect;
export type Provider = typeof providers.$inferSelect;
export type AdminUser = typeof adminUsers.$inferSelect;
export type AssistantMessage = typeof assistantMessages.$inferSelect;
