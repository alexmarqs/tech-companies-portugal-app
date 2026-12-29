import { getPlunkClient } from "./clients/plunk";
import type { EmailService } from "./types";
import { DEFAULT_EMAIL_FROM, DEFAULT_EMAIL_NAME } from "./utils";

type PlunkClient = ReturnType<typeof getPlunkClient>;

export const createEmailService = ({
  getPlunkClient,
}: {
  getPlunkClient: () => {
    emails: Pick<PlunkClient["emails"], "send">;
  };
}): EmailService => {
  return {
    async sendEmail(payload) {
      const {
        body,
        from = DEFAULT_EMAIL_FROM,
        name = DEFAULT_EMAIL_NAME,
        subscribed,
        subject,
        to,
      } = payload;

      try {
        await getPlunkClient().emails.send({
          body,
          from,
          name,
          subscribed,
          type: "html",
          subject,
          to,
        });
      } catch (error) {
        console.error("Failed to send email", error);
        throw error instanceof Error ? error : new Error("Unknown email error");
      }
    },
  };
};

export const emailService = createEmailService({
  getPlunkClient,
});

export { render } from "@react-email/render";
export type { EmailService, EmailServiceParams } from "./types";
export {
  DEFAULT_EMAIL_FROM,
  DEFAULT_EMAIL_FROM_NOTIFICATIONS,
  DEFAULT_EMAIL_NAME,
} from "./utils";
