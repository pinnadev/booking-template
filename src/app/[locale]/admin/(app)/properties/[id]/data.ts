import "server-only";
import { notFound } from "next/navigation";
import { cache } from "react";
import { NotFoundError } from "@/domain/errors";
import { getProperty } from "@/server/services/properties";

/** The property, or a 404. Shared by the metadata and the page of one request. */
export const loadProperty = cache(async (id: string) => {
  try {
    return await getProperty(id);
  } catch (error) {
    if (error instanceof NotFoundError) notFound();
    throw error;
  }
});
