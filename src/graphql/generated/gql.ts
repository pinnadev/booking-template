/* eslint-disable */
import * as types from './graphql';



/**
 * Map of all GraphQL operations in the project.
 *
 * This map has several performance disadvantages:
 * 1. It is not tree-shakeable, so it will include all operations in the project.
 * 2. It is not minifiable, so the string of a GraphQL query will be multiple times inside the bundle.
 * 3. It does not support dead code elimination, so it will add unused operations.
 *
 * Therefore it is highly recommended to use the babel or swc plugin for production.
 * Learn more about it here: https://the-guild.dev/graphql/codegen/plugins/presets/preset-client#reducing-bundle-size
 */
type Documents = {
    "\n  mutation TestAssistant {\n    testAssistant {\n      ok\n      model\n      reason\n      detail\n      durationMs\n    }\n  }\n": typeof types.TestAssistantDocument,
    "\n  mutation SetExtraActive($id: ID!, $active: Boolean!) {\n    setExtraActive(id: $id, active: $active) {\n      id\n    }\n  }\n": typeof types.SetExtraActiveDocument,
    "\n  mutation CreateExtra($propertyId: ID!, $input: ExtraInput!) {\n    createExtra(propertyId: $propertyId, input: $input) {\n      id\n    }\n  }\n": typeof types.CreateExtraDocument,
    "\n  mutation UpdateExtra($id: ID!, $input: ExtraInput!) {\n    updateExtra(id: $id, input: $input) {\n      id\n    }\n  }\n": typeof types.UpdateExtraDocument,
    "\n  mutation UpdateGuidebook($propertyId: ID!, $guidebook: JSON!) {\n    updateGuidebook(propertyId: $propertyId, guidebook: $guidebook)\n  }\n": typeof types.UpdateGuidebookDocument,
    "\n  mutation MarkOrderDelivered($orderId: ID!) {\n    markOrderDelivered(orderId: $orderId) {\n      id\n      status\n    }\n  }\n": typeof types.MarkOrderDeliveredDocument,
    "\n  mutation CancelOrder($orderId: ID!) {\n    cancelOrder(orderId: $orderId) {\n      id\n      status\n    }\n  }\n": typeof types.CancelOrderDocument,
    "\n  query OrderFeed {\n    orderFeed {\n      toDeliver\n      latest {\n        id\n        number\n        totalCents\n        guestName\n      }\n    }\n  }\n": typeof types.OrderFeedDocument,
    "\n  mutation CreateProperty($input: PropertyInput!) {\n    createProperty(input: $input) {\n      id\n    }\n  }\n": typeof types.CreatePropertyDocument,
    "\n  mutation UpdateProperty($id: ID!, $input: PropertyInput!) {\n    updateProperty(id: $id, input: $input) {\n      id\n    }\n  }\n": typeof types.UpdatePropertyDocument,
    "\n  mutation CreateProvider($input: ProviderInput!) {\n    createProvider(input: $input) {\n      id\n    }\n  }\n": typeof types.CreateProviderDocument,
    "\n  mutation UpdateProvider($id: ID!, $input: ProviderInput!) {\n    updateProvider(id: $id, input: $input) {\n      id\n    }\n  }\n": typeof types.UpdateProviderDocument,
    "\n  mutation DeleteProvider($id: ID!) {\n    deleteProvider(id: $id)\n  }\n": typeof types.DeleteProviderDocument,
    "\n  mutation RegenerateGuestLink($reservationId: ID!) {\n    regenerateGuestLink(reservationId: $reservationId) {\n      id\n    }\n  }\n": typeof types.RegenerateGuestLinkDocument,
    "\n  mutation SetReservationStatus($id: ID!, $status: ReservationStatus!) {\n    setReservationStatus(id: $id, status: $status) {\n      id\n      status\n    }\n  }\n": typeof types.SetReservationStatusDocument,
    "\n  mutation ResetStayProgress($id: ID!) {\n    resetStayProgress(id: $id) {\n      id\n    }\n  }\n": typeof types.ResetStayProgressDocument,
    "\n  mutation CreateReservation($input: ReservationInput!) {\n    createReservation(input: $input) {\n      id\n      reference\n      guestLink\n    }\n  }\n": typeof types.CreateReservationDocument,
    "\n  mutation UpdateReservation($id: ID!, $input: ReservationInput!) {\n    updateReservation(id: $id, input: $input) {\n      id\n    }\n  }\n": typeof types.UpdateReservationDocument,
    "\n  mutation CreateAdminUser($input: AdminUserInput!) {\n    createAdminUser(input: $input) {\n      id\n      email\n    }\n  }\n": typeof types.CreateAdminUserDocument,
    "\n  mutation DeleteAdminUser($id: ID!) {\n    deleteAdminUser(id: $id)\n  }\n": typeof types.DeleteAdminUserDocument,
    "\n  mutation ChangeMyPassword($currentPassword: String!, $newPassword: String!) {\n    changeMyPassword(currentPassword: $currentPassword, newPassword: $newPassword)\n  }\n": typeof types.ChangeMyPasswordDocument,
    "\n  mutation ConfirmCheckIn($token: String!) {\n    confirmCheckIn(token: $token) {\n      checkedInAt\n    }\n  }\n": typeof types.ConfirmCheckInDocument,
    "\n  mutation ConfirmCheckOut($token: String!) {\n    confirmCheckOut(token: $token) {\n      checkedOutAt\n    }\n  }\n": typeof types.ConfirmCheckOutDocument,
    "\n  mutation StartCheckout($token: String!, $locale: Locale!, $lines: [OrderLineInput!]!) {\n    startCheckout(token: $token, locale: $locale, lines: $lines) {\n      orderId\n      checkoutUrl\n    }\n  }\n": typeof types.StartCheckoutDocument,
};
const documents: Documents = {
    "\n  mutation TestAssistant {\n    testAssistant {\n      ok\n      model\n      reason\n      detail\n      durationMs\n    }\n  }\n": types.TestAssistantDocument,
    "\n  mutation SetExtraActive($id: ID!, $active: Boolean!) {\n    setExtraActive(id: $id, active: $active) {\n      id\n    }\n  }\n": types.SetExtraActiveDocument,
    "\n  mutation CreateExtra($propertyId: ID!, $input: ExtraInput!) {\n    createExtra(propertyId: $propertyId, input: $input) {\n      id\n    }\n  }\n": types.CreateExtraDocument,
    "\n  mutation UpdateExtra($id: ID!, $input: ExtraInput!) {\n    updateExtra(id: $id, input: $input) {\n      id\n    }\n  }\n": types.UpdateExtraDocument,
    "\n  mutation UpdateGuidebook($propertyId: ID!, $guidebook: JSON!) {\n    updateGuidebook(propertyId: $propertyId, guidebook: $guidebook)\n  }\n": types.UpdateGuidebookDocument,
    "\n  mutation MarkOrderDelivered($orderId: ID!) {\n    markOrderDelivered(orderId: $orderId) {\n      id\n      status\n    }\n  }\n": types.MarkOrderDeliveredDocument,
    "\n  mutation CancelOrder($orderId: ID!) {\n    cancelOrder(orderId: $orderId) {\n      id\n      status\n    }\n  }\n": types.CancelOrderDocument,
    "\n  query OrderFeed {\n    orderFeed {\n      toDeliver\n      latest {\n        id\n        number\n        totalCents\n        guestName\n      }\n    }\n  }\n": types.OrderFeedDocument,
    "\n  mutation CreateProperty($input: PropertyInput!) {\n    createProperty(input: $input) {\n      id\n    }\n  }\n": types.CreatePropertyDocument,
    "\n  mutation UpdateProperty($id: ID!, $input: PropertyInput!) {\n    updateProperty(id: $id, input: $input) {\n      id\n    }\n  }\n": types.UpdatePropertyDocument,
    "\n  mutation CreateProvider($input: ProviderInput!) {\n    createProvider(input: $input) {\n      id\n    }\n  }\n": types.CreateProviderDocument,
    "\n  mutation UpdateProvider($id: ID!, $input: ProviderInput!) {\n    updateProvider(id: $id, input: $input) {\n      id\n    }\n  }\n": types.UpdateProviderDocument,
    "\n  mutation DeleteProvider($id: ID!) {\n    deleteProvider(id: $id)\n  }\n": types.DeleteProviderDocument,
    "\n  mutation RegenerateGuestLink($reservationId: ID!) {\n    regenerateGuestLink(reservationId: $reservationId) {\n      id\n    }\n  }\n": types.RegenerateGuestLinkDocument,
    "\n  mutation SetReservationStatus($id: ID!, $status: ReservationStatus!) {\n    setReservationStatus(id: $id, status: $status) {\n      id\n      status\n    }\n  }\n": types.SetReservationStatusDocument,
    "\n  mutation ResetStayProgress($id: ID!) {\n    resetStayProgress(id: $id) {\n      id\n    }\n  }\n": types.ResetStayProgressDocument,
    "\n  mutation CreateReservation($input: ReservationInput!) {\n    createReservation(input: $input) {\n      id\n      reference\n      guestLink\n    }\n  }\n": types.CreateReservationDocument,
    "\n  mutation UpdateReservation($id: ID!, $input: ReservationInput!) {\n    updateReservation(id: $id, input: $input) {\n      id\n    }\n  }\n": types.UpdateReservationDocument,
    "\n  mutation CreateAdminUser($input: AdminUserInput!) {\n    createAdminUser(input: $input) {\n      id\n      email\n    }\n  }\n": types.CreateAdminUserDocument,
    "\n  mutation DeleteAdminUser($id: ID!) {\n    deleteAdminUser(id: $id)\n  }\n": types.DeleteAdminUserDocument,
    "\n  mutation ChangeMyPassword($currentPassword: String!, $newPassword: String!) {\n    changeMyPassword(currentPassword: $currentPassword, newPassword: $newPassword)\n  }\n": types.ChangeMyPasswordDocument,
    "\n  mutation ConfirmCheckIn($token: String!) {\n    confirmCheckIn(token: $token) {\n      checkedInAt\n    }\n  }\n": types.ConfirmCheckInDocument,
    "\n  mutation ConfirmCheckOut($token: String!) {\n    confirmCheckOut(token: $token) {\n      checkedOutAt\n    }\n  }\n": types.ConfirmCheckOutDocument,
    "\n  mutation StartCheckout($token: String!, $locale: Locale!, $lines: [OrderLineInput!]!) {\n    startCheckout(token: $token, locale: $locale, lines: $lines) {\n      orderId\n      checkoutUrl\n    }\n  }\n": types.StartCheckoutDocument,
};

/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation TestAssistant {\n    testAssistant {\n      ok\n      model\n      reason\n      detail\n      durationMs\n    }\n  }\n"): typeof import('./graphql').TestAssistantDocument;
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation SetExtraActive($id: ID!, $active: Boolean!) {\n    setExtraActive(id: $id, active: $active) {\n      id\n    }\n  }\n"): typeof import('./graphql').SetExtraActiveDocument;
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation CreateExtra($propertyId: ID!, $input: ExtraInput!) {\n    createExtra(propertyId: $propertyId, input: $input) {\n      id\n    }\n  }\n"): typeof import('./graphql').CreateExtraDocument;
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation UpdateExtra($id: ID!, $input: ExtraInput!) {\n    updateExtra(id: $id, input: $input) {\n      id\n    }\n  }\n"): typeof import('./graphql').UpdateExtraDocument;
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation UpdateGuidebook($propertyId: ID!, $guidebook: JSON!) {\n    updateGuidebook(propertyId: $propertyId, guidebook: $guidebook)\n  }\n"): typeof import('./graphql').UpdateGuidebookDocument;
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation MarkOrderDelivered($orderId: ID!) {\n    markOrderDelivered(orderId: $orderId) {\n      id\n      status\n    }\n  }\n"): typeof import('./graphql').MarkOrderDeliveredDocument;
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation CancelOrder($orderId: ID!) {\n    cancelOrder(orderId: $orderId) {\n      id\n      status\n    }\n  }\n"): typeof import('./graphql').CancelOrderDocument;
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query OrderFeed {\n    orderFeed {\n      toDeliver\n      latest {\n        id\n        number\n        totalCents\n        guestName\n      }\n    }\n  }\n"): typeof import('./graphql').OrderFeedDocument;
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation CreateProperty($input: PropertyInput!) {\n    createProperty(input: $input) {\n      id\n    }\n  }\n"): typeof import('./graphql').CreatePropertyDocument;
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation UpdateProperty($id: ID!, $input: PropertyInput!) {\n    updateProperty(id: $id, input: $input) {\n      id\n    }\n  }\n"): typeof import('./graphql').UpdatePropertyDocument;
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation CreateProvider($input: ProviderInput!) {\n    createProvider(input: $input) {\n      id\n    }\n  }\n"): typeof import('./graphql').CreateProviderDocument;
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation UpdateProvider($id: ID!, $input: ProviderInput!) {\n    updateProvider(id: $id, input: $input) {\n      id\n    }\n  }\n"): typeof import('./graphql').UpdateProviderDocument;
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation DeleteProvider($id: ID!) {\n    deleteProvider(id: $id)\n  }\n"): typeof import('./graphql').DeleteProviderDocument;
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation RegenerateGuestLink($reservationId: ID!) {\n    regenerateGuestLink(reservationId: $reservationId) {\n      id\n    }\n  }\n"): typeof import('./graphql').RegenerateGuestLinkDocument;
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation SetReservationStatus($id: ID!, $status: ReservationStatus!) {\n    setReservationStatus(id: $id, status: $status) {\n      id\n      status\n    }\n  }\n"): typeof import('./graphql').SetReservationStatusDocument;
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation ResetStayProgress($id: ID!) {\n    resetStayProgress(id: $id) {\n      id\n    }\n  }\n"): typeof import('./graphql').ResetStayProgressDocument;
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation CreateReservation($input: ReservationInput!) {\n    createReservation(input: $input) {\n      id\n      reference\n      guestLink\n    }\n  }\n"): typeof import('./graphql').CreateReservationDocument;
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation UpdateReservation($id: ID!, $input: ReservationInput!) {\n    updateReservation(id: $id, input: $input) {\n      id\n    }\n  }\n"): typeof import('./graphql').UpdateReservationDocument;
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation CreateAdminUser($input: AdminUserInput!) {\n    createAdminUser(input: $input) {\n      id\n      email\n    }\n  }\n"): typeof import('./graphql').CreateAdminUserDocument;
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation DeleteAdminUser($id: ID!) {\n    deleteAdminUser(id: $id)\n  }\n"): typeof import('./graphql').DeleteAdminUserDocument;
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation ChangeMyPassword($currentPassword: String!, $newPassword: String!) {\n    changeMyPassword(currentPassword: $currentPassword, newPassword: $newPassword)\n  }\n"): typeof import('./graphql').ChangeMyPasswordDocument;
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation ConfirmCheckIn($token: String!) {\n    confirmCheckIn(token: $token) {\n      checkedInAt\n    }\n  }\n"): typeof import('./graphql').ConfirmCheckInDocument;
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation ConfirmCheckOut($token: String!) {\n    confirmCheckOut(token: $token) {\n      checkedOutAt\n    }\n  }\n"): typeof import('./graphql').ConfirmCheckOutDocument;
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation StartCheckout($token: String!, $locale: Locale!, $lines: [OrderLineInput!]!) {\n    startCheckout(token: $token, locale: $locale, lines: $lines) {\n      orderId\n      checkoutUrl\n    }\n  }\n"): typeof import('./graphql').StartCheckoutDocument;


export function graphql(source: string) {
  return (documents as any)[source] ?? {};
}
