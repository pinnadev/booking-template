/** Writes the GraphQL schema to `schema.graphql`, used by codegen and as API documentation. */
import { writeFileSync } from "node:fs";
import { printSchema } from "graphql";
import { schema } from "../src/server/graphql/schema";

writeFileSync("schema.graphql", `${printSchema(schema)}\n`);
console.log("schema.graphql updated");
