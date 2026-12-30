import type { PushTarget } from "@tech-companies-portugal/db/queries";
import webpush, { WebPushError } from "web-push";
import type { DigestPushPayload } from "./digest-push";

const PUSH_TTL_SECONDS = 24 * 60 * 60;
/** web-push sets no timeout; a hung connection would stall the whole batch. */
const PUSH_TIMEOUT_MS = 10_000;

export function isWebPushConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY &&
      process.env.VAPID_PRIVATE_KEY &&
      process.env.VAPID_SUBJECT,
  );
}

function pushHost(endpoint: string): string {
  try {
    return new URL(endpoint).host;
  } catch {
    return "unknown";
  }
}

/**
 * Never throws. `"gone"` means the push service says the subscription no
 * longer exists (404/410) and it should be deleted. Never logs the endpoint:
 * it is a capability URL.
 */
export async function sendWebPush(
  target: PushTarget,
  payload: DigestPushPayload,
): Promise<"sent" | "gone" | "failed"> {
  try {
    webpush.setVapidDetails(
      process.env.VAPID_SUBJECT as string,
      process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY as string,
      process.env.VAPID_PRIVATE_KEY as string,
    );

    await webpush.sendNotification(
      {
        endpoint: target.endpoint,
        keys: { p256dh: target.p256dh, auth: target.auth },
      },
      JSON.stringify(payload),
      { TTL: PUSH_TTL_SECONDS, urgency: "normal", timeout: PUSH_TIMEOUT_MS },
    );

    return "sent";
  } catch (error) {
    const statusCode =
      error instanceof WebPushError ? error.statusCode : undefined;

    if (statusCode === 404 || statusCode === 410) {
      return "gone";
    }

    console.error("[weekly-digest] push send failed", {
      statusCode: statusCode ?? "none",
      host: pushHost(target.endpoint),
    });

    return "failed";
  }
}
