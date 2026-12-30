/**
 * Runs an adapter operation and wraps any failure as a plain error naming the
 * adapter and the action, so it surfaces as a 500 with a useful cause.
 * Adapters never throw use-case errors.
 */
export const withAdapterError = async <T>(
  adapter: string,
  action: string,
  operation: () => Promise<T>,
): Promise<T> => {
  try {
    return await operation();
  } catch (error) {
    throw new Error(`[${adapter}] Error ${action}`, { cause: error });
  }
};

/** Postgres unique violation (duplicate key), as PostgREST reports it. */
export const isUniqueViolation = (error: unknown) =>
  typeof error === "object" &&
  error !== null &&
  "code" in error &&
  (error as { code: unknown }).code === "23505";

/** Postgres foreign key violation (the referenced row is gone). */
export const isForeignKeyViolation = (error: unknown) =>
  typeof error === "object" &&
  error !== null &&
  "code" in error &&
  (error as { code: unknown }).code === "23503";
