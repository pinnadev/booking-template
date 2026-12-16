/* eslint-disable */
import type { DocumentTypeDecoration } from '@graphql-typed-document-node/core';
/** Internal type. DO NOT USE DIRECTLY. */
type Exact<T extends { [key: string]: unknown }> = { [K in keyof T]: T[K] };
/** Internal type. DO NOT USE DIRECTLY. */
export type Incremental<T> = T | { [P in keyof T]?: P extends ' $fragmentName' | '__typename' ? T[P] : never };
export type AdminUserInput = {
  email: string;
  name: string;
  password: string;
};

export type AssistantFailure =
  | 'badAnswer'
  | 'cutShort'
  | 'forbidden'
  | 'invalidKey'
  | 'noCredit'
  | 'notConfigured'
  | 'other'
  | 'rateLimited'
  | 'unknownModel'
  | 'unreachable';

export type ExtraInput = {
  active: boolean;
  /** See `deadlineSchema` in src/domain/extras.ts. */
  deadline: unknown;
  description: LocalizedInput;
  /** From POST /api/admin/images, or an https URL. */
  imageUrl?: string | null | undefined;
  /** Bundles only. */
  includes?: Array<ExtraKind> | null | undefined;
  kind: ExtraKind;
  name: LocalizedInput;
  position: number;
  /** See `pricingSchema` in src/domain/extras.ts. */
  pricing: unknown;
  providerId?: string | null | undefined;
  slug: string;
};

export type ExtraKind =
  | 'bikeRental'
  | 'breakfast'
  | 'bundle'
  | 'dinner'
  | 'earlyCheckIn'
  | 'lateCheckOut'
  | 'transfer';

export type GuestLayout =
  | 'menu'
  | 'story';

export type Locale =
  | 'en'
  | 'fr';

export type LocalizedInput = {
  en: string;
  fr: string;
};

export type OrderItemInput = {
  optionId: string;
  quantity: number;
};

/** One configured extra. Prices are computed on the server. */
export type OrderLineInput = {
  days?: number | null | undefined;
  extraId: string;
  items?: Array<OrderItemInput> | null | undefined;
  optionId?: string | null | undefined;
  quantity?: number | null | undefined;
  roundTrip?: boolean | null | undefined;
  serviceDay?: string | null | undefined;
  serviceTime?: string | null | undefined;
};

export type OrderStatus =
  | 'cancelled'
  | 'delivered'
  | 'paid'
  | 'pendingPayment';

export type PropertyInput = {
  address: string;
  /** HH:mm, Paris */
  checkInTime: string;
  /** HH:mm, Paris */
  checkOutTime: string;
  doorCode: string;
  /** Navigation of the guidebook. Omitted: the layout of the brief (`menu`). */
  guestLayout?: GuestLayout | null | undefined;
  name: string;
  slug: string;
  wifiNetwork: string;
  wifiPassword: string;
};

export type ProviderInput = {
  email?: string | null | undefined;
  name: string;
  phone?: string | null | undefined;
  role: ProviderRole;
};

export type ProviderRole =
  | 'bakery'
  | 'bikes'
  | 'catering'
  | 'cleaning'
  | 'transport';

export type ReservationInput = {
  /** yyyy-MM-dd, Paris */
  arrivalDay: string;
  /** yyyy-MM-dd, Paris */
  departureDay: string;
  guestCount?: number | null | undefined;
  guestEmail?: string | null | undefined;
  guestName: string;
  locale: Locale;
  propertyId: string;
  reference: string;
};

export type ReservationStatus =
  | 'cancelled'
  | 'confirmed';

export type TestAssistantMutationVariables = Exact<{ [key: string]: never; }>;


export type TestAssistantMutation = { testAssistant: { ok: boolean, model: string | null, reason: AssistantFailure | null, detail: string | null, durationMs: number } };

export type SetExtraActiveMutationVariables = Exact<{
  id: string;
  active: boolean;
}>;


export type SetExtraActiveMutation = { setExtraActive: { id: string } };

export type CreateExtraMutationVariables = Exact<{
  propertyId: string;
  input: ExtraInput;
}>;


export type CreateExtraMutation = { createExtra: { id: string } };

export type UpdateExtraMutationVariables = Exact<{
  id: string;
  input: ExtraInput;
}>;


export type UpdateExtraMutation = { updateExtra: { id: string } };

export type UpdateGuidebookMutationVariables = Exact<{
  propertyId: string;
  guidebook: unknown;
}>;


export type UpdateGuidebookMutation = { updateGuidebook: unknown };

export type MarkOrderDeliveredMutationVariables = Exact<{
  orderId: string;
}>;


export type MarkOrderDeliveredMutation = { markOrderDelivered: { id: string, status: OrderStatus } };

export type CancelOrderMutationVariables = Exact<{
  orderId: string;
}>;


export type CancelOrderMutation = { cancelOrder: { id: string, status: OrderStatus } };

export type OrderFeedQueryVariables = Exact<{ [key: string]: never; }>;


export type OrderFeedQuery = { orderFeed: { toDeliver: number, latest: { id: string, number: number, totalCents: number, guestName: string } | null } };

export type CreatePropertyMutationVariables = Exact<{
  input: PropertyInput;
}>;


export type CreatePropertyMutation = { createProperty: { id: string } };

export type UpdatePropertyMutationVariables = Exact<{
  id: string;
  input: PropertyInput;
}>;


export type UpdatePropertyMutation = { updateProperty: { id: string } };

export type CreateProviderMutationVariables = Exact<{
  input: ProviderInput;
}>;


export type CreateProviderMutation = { createProvider: { id: string } };

export type UpdateProviderMutationVariables = Exact<{
  id: string;
  input: ProviderInput;
}>;


export type UpdateProviderMutation = { updateProvider: { id: string } };

export type DeleteProviderMutationVariables = Exact<{
  id: string;
}>;


export type DeleteProviderMutation = { deleteProvider: boolean };

export type RegenerateGuestLinkMutationVariables = Exact<{
  reservationId: string;
}>;


export type RegenerateGuestLinkMutation = { regenerateGuestLink: { id: string } };

export type SetReservationStatusMutationVariables = Exact<{
  id: string;
  status: ReservationStatus;
}>;


export type SetReservationStatusMutation = { setReservationStatus: { id: string, status: ReservationStatus } };

export type ResetStayProgressMutationVariables = Exact<{
  id: string;
}>;


export type ResetStayProgressMutation = { resetStayProgress: { id: string } };

export type CreateReservationMutationVariables = Exact<{
  input: ReservationInput;
}>;


export type CreateReservationMutation = { createReservation: { id: string, reference: string, guestLink: string } };

export type UpdateReservationMutationVariables = Exact<{
  id: string;
  input: ReservationInput;
}>;


export type UpdateReservationMutation = { updateReservation: { id: string } };

export type CreateAdminUserMutationVariables = Exact<{
  input: AdminUserInput;
}>;


export type CreateAdminUserMutation = { createAdminUser: { id: string, email: string } };

export type DeleteAdminUserMutationVariables = Exact<{
  id: string;
}>;


export type DeleteAdminUserMutation = { deleteAdminUser: boolean };

export type ChangeMyPasswordMutationVariables = Exact<{
  currentPassword: string;
  newPassword: string;
}>;


export type ChangeMyPasswordMutation = { changeMyPassword: boolean };

export type ConfirmCheckInMutationVariables = Exact<{
  token: string;
}>;


export type ConfirmCheckInMutation = { confirmCheckIn: { checkedInAt: string | null } };

export type ConfirmCheckOutMutationVariables = Exact<{
  token: string;
}>;


export type ConfirmCheckOutMutation = { confirmCheckOut: { checkedOutAt: string | null } };

export type StartCheckoutMutationVariables = Exact<{
  token: string;
  locale: Locale;
  lines: Array<OrderLineInput> | OrderLineInput;
}>;


export type StartCheckoutMutation = { startCheckout: { orderId: string, checkoutUrl: string } };

export class TypedDocumentString<TResult, TVariables>
  extends String
  implements DocumentTypeDecoration<TResult, TVariables>
{
  __apiType?: NonNullable<DocumentTypeDecoration<TResult, TVariables>['__apiType']>;
  private value: string;
  public __meta__?: Record<string, any> | undefined;

  constructor(value: string, __meta__?: Record<string, any> | undefined) {
    super(value);
    this.value = value;
    this.__meta__ = __meta__;
  }

  override toString(): string & DocumentTypeDecoration<TResult, TVariables> {
    return this.value;
  }
}

export const TestAssistantDocument = new TypedDocumentString(`
    mutation TestAssistant {
  testAssistant {
    ok
    model
    reason
    detail
    durationMs
  }
}
    `) as unknown as TypedDocumentString<TestAssistantMutation, TestAssistantMutationVariables>;
export const SetExtraActiveDocument = new TypedDocumentString(`
    mutation SetExtraActive($id: ID!, $active: Boolean!) {
  setExtraActive(id: $id, active: $active) {
    id
  }
}
    `) as unknown as TypedDocumentString<SetExtraActiveMutation, SetExtraActiveMutationVariables>;
export const CreateExtraDocument = new TypedDocumentString(`
    mutation CreateExtra($propertyId: ID!, $input: ExtraInput!) {
  createExtra(propertyId: $propertyId, input: $input) {
    id
  }
}
    `) as unknown as TypedDocumentString<CreateExtraMutation, CreateExtraMutationVariables>;
export const UpdateExtraDocument = new TypedDocumentString(`
    mutation UpdateExtra($id: ID!, $input: ExtraInput!) {
  updateExtra(id: $id, input: $input) {
    id
  }
}
    `) as unknown as TypedDocumentString<UpdateExtraMutation, UpdateExtraMutationVariables>;
export const UpdateGuidebookDocument = new TypedDocumentString(`
    mutation UpdateGuidebook($propertyId: ID!, $guidebook: JSON!) {
  updateGuidebook(propertyId: $propertyId, guidebook: $guidebook)
}
    `) as unknown as TypedDocumentString<UpdateGuidebookMutation, UpdateGuidebookMutationVariables>;
export const MarkOrderDeliveredDocument = new TypedDocumentString(`
    mutation MarkOrderDelivered($orderId: ID!) {
  markOrderDelivered(orderId: $orderId) {
    id
    status
  }
}
    `) as unknown as TypedDocumentString<MarkOrderDeliveredMutation, MarkOrderDeliveredMutationVariables>;
export const CancelOrderDocument = new TypedDocumentString(`
    mutation CancelOrder($orderId: ID!) {
  cancelOrder(orderId: $orderId) {
    id
    status
  }
}
    `) as unknown as TypedDocumentString<CancelOrderMutation, CancelOrderMutationVariables>;
export const OrderFeedDocument = new TypedDocumentString(`
    query OrderFeed {
  orderFeed {
    toDeliver
    latest {
      id
      number
      totalCents
      guestName
    }
  }
}
    `) as unknown as TypedDocumentString<OrderFeedQuery, OrderFeedQueryVariables>;
export const CreatePropertyDocument = new TypedDocumentString(`
    mutation CreateProperty($input: PropertyInput!) {
  createProperty(input: $input) {
    id
  }
}
    `) as unknown as TypedDocumentString<CreatePropertyMutation, CreatePropertyMutationVariables>;
export const UpdatePropertyDocument = new TypedDocumentString(`
    mutation UpdateProperty($id: ID!, $input: PropertyInput!) {
  updateProperty(id: $id, input: $input) {
    id
  }
}
    `) as unknown as TypedDocumentString<UpdatePropertyMutation, UpdatePropertyMutationVariables>;
export const CreateProviderDocument = new TypedDocumentString(`
    mutation CreateProvider($input: ProviderInput!) {
  createProvider(input: $input) {
    id
  }
}
    `) as unknown as TypedDocumentString<CreateProviderMutation, CreateProviderMutationVariables>;
export const UpdateProviderDocument = new TypedDocumentString(`
    mutation UpdateProvider($id: ID!, $input: ProviderInput!) {
  updateProvider(id: $id, input: $input) {
    id
  }
}
    `) as unknown as TypedDocumentString<UpdateProviderMutation, UpdateProviderMutationVariables>;
export const DeleteProviderDocument = new TypedDocumentString(`
    mutation DeleteProvider($id: ID!) {
  deleteProvider(id: $id)
}
    `) as unknown as TypedDocumentString<DeleteProviderMutation, DeleteProviderMutationVariables>;
export const RegenerateGuestLinkDocument = new TypedDocumentString(`
    mutation RegenerateGuestLink($reservationId: ID!) {
  regenerateGuestLink(reservationId: $reservationId) {
    id
  }
}
    `) as unknown as TypedDocumentString<RegenerateGuestLinkMutation, RegenerateGuestLinkMutationVariables>;
export const SetReservationStatusDocument = new TypedDocumentString(`
    mutation SetReservationStatus($id: ID!, $status: ReservationStatus!) {
  setReservationStatus(id: $id, status: $status) {
    id
    status
  }
}
    `) as unknown as TypedDocumentString<SetReservationStatusMutation, SetReservationStatusMutationVariables>;
export const ResetStayProgressDocument = new TypedDocumentString(`
    mutation ResetStayProgress($id: ID!) {
  resetStayProgress(id: $id) {
    id
  }
}
    `) as unknown as TypedDocumentString<ResetStayProgressMutation, ResetStayProgressMutationVariables>;
export const CreateReservationDocument = new TypedDocumentString(`
    mutation CreateReservation($input: ReservationInput!) {
  createReservation(input: $input) {
    id
    reference
    guestLink
  }
}
    `) as unknown as TypedDocumentString<CreateReservationMutation, CreateReservationMutationVariables>;
export const UpdateReservationDocument = new TypedDocumentString(`
    mutation UpdateReservation($id: ID!, $input: ReservationInput!) {
  updateReservation(id: $id, input: $input) {
    id
  }
}
    `) as unknown as TypedDocumentString<UpdateReservationMutation, UpdateReservationMutationVariables>;
export const CreateAdminUserDocument = new TypedDocumentString(`
    mutation CreateAdminUser($input: AdminUserInput!) {
  createAdminUser(input: $input) {
    id
    email
  }
}
    `) as unknown as TypedDocumentString<CreateAdminUserMutation, CreateAdminUserMutationVariables>;
export const DeleteAdminUserDocument = new TypedDocumentString(`
    mutation DeleteAdminUser($id: ID!) {
  deleteAdminUser(id: $id)
}
    `) as unknown as TypedDocumentString<DeleteAdminUserMutation, DeleteAdminUserMutationVariables>;
export const ChangeMyPasswordDocument = new TypedDocumentString(`
    mutation ChangeMyPassword($currentPassword: String!, $newPassword: String!) {
  changeMyPassword(currentPassword: $currentPassword, newPassword: $newPassword)
}
    `) as unknown as TypedDocumentString<ChangeMyPasswordMutation, ChangeMyPasswordMutationVariables>;
export const ConfirmCheckInDocument = new TypedDocumentString(`
    mutation ConfirmCheckIn($token: String!) {
  confirmCheckIn(token: $token) {
    checkedInAt
  }
}
    `) as unknown as TypedDocumentString<ConfirmCheckInMutation, ConfirmCheckInMutationVariables>;
export const ConfirmCheckOutDocument = new TypedDocumentString(`
    mutation ConfirmCheckOut($token: String!) {
  confirmCheckOut(token: $token) {
    checkedOutAt
  }
}
    `) as unknown as TypedDocumentString<ConfirmCheckOutMutation, ConfirmCheckOutMutationVariables>;
export const StartCheckoutDocument = new TypedDocumentString(`
    mutation StartCheckout($token: String!, $locale: Locale!, $lines: [OrderLineInput!]!) {
  startCheckout(token: $token, locale: $locale, lines: $lines) {
    orderId
    checkoutUrl
  }
}
    `) as unknown as TypedDocumentString<StartCheckoutMutation, StartCheckoutMutationVariables>;