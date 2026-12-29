import { createInternalClient } from "@tech-companies-portugal/api/internal-client";

export const internalApi = createInternalClient();

export type ApiErrorDetail = { code: string; message: string; path: string };

/**
 * An error response from `/api/internal`: the API's `error.message`, plus its
 * `code`, `details` and HTTP status for callers that need more than a toast
 * (field errors, conflicts).
 */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code?: string,
    readonly details: ApiErrorDetail[] = [],
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/** The account reached a fixed limit; the message says to contact us. */
export const isLimitReached = (error: unknown) =>
  error instanceof ApiError &&
  error.details.some((detail) => detail.code === "limit_reached");

const isErrorDetail = (value: unknown): value is ApiErrorDetail =>
  typeof value === "object" &&
  value !== null &&
  typeof (value as ApiErrorDetail).code === "string" &&
  typeof (value as ApiErrorDetail).message === "string" &&
  typeof (value as ApiErrorDetail).path === "string";

/** Throws an `ApiError` with the API's `error.message`, or `fallback`. */
export const throwApiError = async (
  response: Response,
  fallback: string,
): Promise<never> => {
  const body = await response.json().catch(() => null);
  const error = body?.error;

  throw new ApiError(
    typeof error?.message === "string" ? error.message : fallback,
    response.status,
    typeof error?.code === "string" ? error.code : undefined,
    Array.isArray(error?.details) ? error.details.filter(isErrorDetail) : [],
  );
};
