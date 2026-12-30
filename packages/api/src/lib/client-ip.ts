// Vercel sets x-forwarded-for itself, so the first entry is the client.
export const getClientIp = (
  forwardedFor: string | undefined,
  realIp?: string,
) => forwardedFor?.split(",")[0]?.trim() || realIp || "unknown";
