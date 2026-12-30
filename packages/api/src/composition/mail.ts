import { consoleMailService } from "../services/mail/console-mail-service";
import type { MailService } from "../services/mail/types";

const loadMail = async () => (await import("./plunk")).mailService;

// Keep the renderer and templates out of requests that never send mail.
export const mailService: MailService =
  process.env.PLUNK_API_KEY || process.env.NODE_ENV === "production"
    ? {
        sendCompanyInvitation: async (input) =>
          (await loadMail()).sendCompanyInvitation(input),
        sendCompanyFeatured: async (input) =>
          (await loadMail()).sendCompanyFeatured(input),
      }
    : consoleMailService;
