import { type EmailService, render } from "@tech-companies-portugal/email";
import CompanyFeaturedEmail from "@tech-companies-portugal/email/templates/company-featured";
import CompanyInvitationEmail from "@tech-companies-portugal/email/templates/company-invitation";
import { withAdapterError } from "../../lib/adapter-error";
import type { MailService } from "./types";

const ADAPTER = "PlunkMailService";

export const createPlunkMailService = ({
  emailService,
}: { emailService: EmailService }): MailService => ({
  sendCompanyInvitation: ({
    to,
    companyName,
    inviterName,
    acceptUrl,
    expiresInDays,
  }) =>
    withAdapterError(ADAPTER, "sending invitation", async () => {
      const body = await render(
        CompanyInvitationEmail({
          companyName,
          inviterName,
          acceptUrl,
          expiresInDays,
        }),
      );

      await emailService.sendEmail({
        to,
        subject: `${inviterName} invited you to edit ${companyName}`,
        body,
      });
    }),

  sendCompanyFeatured: ({ to, companyName, featuredUntil, companyUrl }) =>
    withAdapterError(ADAPTER, "sending featured notice", async () => {
      const body = await render(
        CompanyFeaturedEmail({ companyName, featuredUntil, companyUrl }),
      );

      await emailService.sendEmail({
        to,
        subject: `${companyName} is featured until ${featuredUntil}`,
        body,
      });
    }),
});
