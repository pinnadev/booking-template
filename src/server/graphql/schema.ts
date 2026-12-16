import { createBuilder } from "./builder";
import { defineCatalogueTypes } from "./types/admin/catalogue";
import { defineOrderTypes } from "./types/admin/orders";
import { defineReservationTypes } from "./types/admin/reservations";
import { defineAssistantTypes } from "./types/admin/assistant";
import { defineUserTypes } from "./types/admin/users";
import { defineCommonTypes } from "./types/common";
import { defineGuestTypes } from "./types/guest";

function buildSchema() {
  const builder = createBuilder();
  const common = defineCommonTypes(builder);
  defineGuestTypes(builder, common);
  defineReservationTypes(builder, common);
  defineOrderTypes(builder, common);
  defineCatalogueTypes(builder, common);
  defineUserTypes(builder);
  defineAssistantTypes(builder);
  return builder.toSchema({ sortSchema: true });
}

/** The public GraphQL contract. Print it with `npm run graphql:schema`. */
export const schema = buildSchema();
