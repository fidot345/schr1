/**
 * A relation from Payload is either the populated document or, when it was
 * not populated (depth too low, document deleted or not readable), its id.
 */
export const isPopulated = <T extends object>(
  value: number | T | null | undefined,
): value is T => typeof value === "object" && value !== null;

/** Only the populated documents of a hasMany relation, in their order. */
export const populated = <T extends object>(
  values: readonly (number | T | null | undefined)[] | null | undefined,
): T[] => (values ?? []).filter(isPopulated);
