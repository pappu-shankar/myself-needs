import { z } from "zod";

/** A field sent more than once keeps its first value, as `FormData.get` does. */
export function firstValue<TSchema extends z.ZodType>(schema: TSchema) {
  return z.preprocess((value) => (Array.isArray(value) ? value[0] : value), schema);
}
