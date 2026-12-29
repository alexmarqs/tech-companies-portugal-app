import { createEmailService } from "@tech-companies-portugal/email";
import { expect, it, vi } from "vitest";
import { createPlunkMailService } from "./plunk-mail-service";

it("uses the injected Plunk client for invitations and featured notices", async () => {
  const send = vi.fn();
  const getPlunkClient = vi.fn(() => ({ emails: { send } }));
  const mail = createPlunkMailService({
    emailService: createEmailService({ getPlunkClient }),
  });
  expect(getPlunkClient).not.toHaveBeenCalled();
  const recipient = { to: "team@example.com", companyName: "Acme" };
  await mail.sendCompanyInvitation({
    ...recipient,
    inviterName: "Ana",
    acceptUrl: "https://example.com/invite",
    expiresInDays: 7,
  });
  await mail.sendCompanyFeatured({
    ...recipient,
    featuredUntil: "17 Jan 2027",
    companyUrl: "https://example.com/acme",
  });
  expect(getPlunkClient).toHaveBeenCalledTimes(2);
  expect(send).toHaveBeenCalledTimes(2);
  expect(send).toHaveBeenNthCalledWith(
    1,
    expect.objectContaining({
      to: recipient.to,
      body: expect.stringContaining("https://example.com/invite"),
    }),
  );
  expect(send).toHaveBeenNthCalledWith(
    2,
    expect.objectContaining({
      to: recipient.to,
      body: expect.stringContaining("https://example.com/acme"),
    }),
  );
});
