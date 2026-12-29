import { beforeEach, describe, expect, it, vi } from "vitest";

const db = vi.hoisted(() => ({
  getCompaniesWithPlacementEnding: vi.fn(),
  getCompanyMembers: vi.fn(),
  setFeaturedReminderFor: vi.fn(),
}));
const sendEmail = vi.hoisted(() => vi.fn());

vi.mock("@tech-companies-portugal/db/queries", () => db);
vi.mock("@tech-companies-portugal/db/server", () => ({
  createAdminClient: async () => ({}),
}));
vi.mock("@tech-companies-portugal/email", () => ({
  DEFAULT_EMAIL_FROM_NOTIFICATIONS: "notifications@example.test",
  emailService: { sendEmail },
  render: async () => "<html />",
}));
vi.mock("@tech-companies-portugal/email/templates/featured-ending", () => ({
  default: () => null,
}));

import { sendFeaturedReminders } from "./featured-reminders";

const NOW = new Date("2027-01-10T08:00:00Z");
const company = (slug: string) => ({
  id: `id-${slug}`,
  slug,
  name: slug.toUpperCase(),
  featured_until: "2027-01-12T10:00:00+00:00",
});
const owner = { role: "owner", user: { email: "owner@acme.test" } };

describe("sendFeaturedReminders", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    db.getCompanyMembers.mockResolvedValue([owner]);
  });

  it("looks three days ahead and emails the owner once", async () => {
    db.getCompaniesWithPlacementEnding.mockResolvedValue([company("acme")]);

    const result = await sendFeaturedReminders(NOW);

    expect(db.getCompaniesWithPlacementEnding).toHaveBeenCalledWith(
      expect.anything(),
      { from: NOW, until: new Date("2027-01-13T08:00:00Z") },
    );
    expect(sendEmail).toHaveBeenCalledWith(
      expect.objectContaining({
        to: "owner@acme.test",
        subject: "ACME's featured placement ends on 12 Jan 2027",
      }),
    );
    expect(db.setFeaturedReminderFor).toHaveBeenCalledWith(
      expect.anything(),
      "id-acme",
      "2027-01-12T10:00:00+00:00",
    );
    expect(result.reminded).toEqual(["acme"]);
  });

  it("emails nobody when the listing has no owner", async () => {
    db.getCompaniesWithPlacementEnding.mockResolvedValue([company("acme")]);
    db.getCompanyMembers.mockResolvedValue([
      { role: "editor", user: { email: "editor@acme.test" } },
    ]);

    const result = await sendFeaturedReminders(NOW);

    expect(sendEmail).not.toHaveBeenCalled();
    expect(db.setFeaturedReminderFor).not.toHaveBeenCalled();
    expect(result.ownerless).toEqual(["acme"]);
  });

  it("leaves a failed email unmarked, and still sends the next one", async () => {
    db.getCompaniesWithPlacementEnding.mockResolvedValue([
      company("acme"),
      company("bolt"),
    ]);
    sendEmail.mockRejectedValueOnce(new Error("mail down"));

    const result = await sendFeaturedReminders(NOW);

    expect(result).toMatchObject({ failed: ["acme"], reminded: ["bolt"] });
    expect(db.setFeaturedReminderFor).toHaveBeenCalledTimes(1);
    expect(db.setFeaturedReminderFor).toHaveBeenCalledWith(
      expect.anything(),
      "id-bolt",
      expect.any(String),
    );
  });
});
