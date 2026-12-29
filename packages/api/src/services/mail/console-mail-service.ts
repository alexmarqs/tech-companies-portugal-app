import type { MailService } from "./types";

/**
 * Local development without `PLUNK_API_KEY`: logs what would be sent, so an
 * invitation link can be opened from the terminal. Never used in production.
 */
export const consoleMailService: MailService = {
  async sendCompanyInvitation({ to, companyName, acceptUrl }) {
    console.info("[ConsoleMailService] company invitation (not sent)", {
      to,
      companyName,
      acceptUrl,
    });
  },

  async sendCompanyFeatured({ to, companyName, featuredUntil }) {
    console.info("[ConsoleMailService] company featured (not sent)", {
      to,
      companyName,
      featuredUntil,
    });
  },
};
