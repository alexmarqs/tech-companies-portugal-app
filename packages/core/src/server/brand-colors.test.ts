import type { DbClient } from "@tech-companies-portugal/db/types";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { backfillBrandColors } from "./brand-colors";

const db = vi.hoisted(() => ({
  getCompaniesForBrandColor: vi.fn(),
  setCompanyBrandColor: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@tech-companies-portugal/db/queries", () => db);
// A 1x1 opaque red pixel, whatever the bytes "fetched".
vi.mock("sharp", () => ({
  default: () => {
    const image = {
      resize: () => image,
      ensureAlpha: () => image,
      raw: () => image,
      toBuffer: async () => ({ data: new Uint8Array([255, 0, 0, 255]) }),
    };
    return image;
  },
}));

const supabase = {} as DbClient;
const LOGO_URL = "https://storage.example/logos/acme.png?v=1";

describe("backfillBrandColors", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    db.getCompaniesForBrandColor.mockResolvedValue([
      { id: "c1", slug: "acme", logo_url: LOGO_URL },
    ]);
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(new Uint8Array([1]))),
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("stores the colour against the logo it was worked out from", async () => {
    const result = await backfillBrandColors(supabase, { limit: 10 });

    expect(result.colored).toEqual([{ slug: "acme", color: "#ff0000" }]);
    expect(db.setCompanyBrandColor).toHaveBeenCalledWith(supabase, {
      id: "c1",
      logoUrl: LOGO_URL,
      brandColor: "#ff0000",
    });
  });

  it("reports a logo that cannot be fetched and keeps going", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(null, { status: 404 })),
    );

    const result = await backfillBrandColors(supabase, { limit: 10 });

    expect(result.failed).toEqual(["acme"]);
    expect(db.setCompanyBrandColor).not.toHaveBeenCalled();
  });
});
