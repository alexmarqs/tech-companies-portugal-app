import { describe, expect, it } from "vitest";
import { planSubmissionPlacement, toAvailableSlug } from "./submission-plan";

const row = (
  slug: string,
  website_url: string,
  archived_at: string | null = null,
) => ({ id: `id-${slug}`, slug, website_url, archived_at });

describe("toAvailableSlug", () => {
  it("uses the name's slug when it is free", () => {
    expect(toAvailableSlug("Acme Labs", new Set())).toBe("acme-labs");
  });

  it("adds the first free numeric suffix", () => {
    expect(toAvailableSlug("Acme", new Set(["acme", "acme-2"]))).toBe("acme-3");
  });
});

describe("planSubmissionPlacement", () => {
  const submission = { name: "Acme", website_domain: "acme.pt" };

  it("turns down a domain that is already listed", () => {
    expect(
      planSubmissionPlacement(submission, [
        row("acme-portugal", "https://www.acme.pt/en"),
      ]),
    ).toEqual({ kind: "duplicate", slug: "acme-portugal" });
  });

  it("prefers the listed row over an archived one", () => {
    expect(
      planSubmissionPlacement(submission, [
        row("acme-old", "https://acme.pt", "2026-01-01"),
        row("acme", "https://acme.pt"),
      ]),
    ).toEqual({ kind: "duplicate", slug: "acme" });
  });

  it("restores an archived row with the same domain", () => {
    expect(
      planSubmissionPlacement(submission, [
        row("acme", "https://acme.pt", "2026-01-01"),
      ]),
    ).toEqual({ kind: "restore", id: "id-acme", slug: "acme" });
  });

  it("inserts with a suffix when another company has the name", () => {
    expect(
      planSubmissionPlacement(submission, [
        row("acme", "https://acme.com"),
        row("acme-2", "https://acme.io", "2026-01-01"),
      ]),
    ).toEqual({ kind: "insert", slug: "acme-3" });
  });
});
