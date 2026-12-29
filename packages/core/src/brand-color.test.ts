import { describe, expect, it } from "vitest";
import { pickBrandColor, toBrandColor } from "./brand-color";

type Rgba = [number, number, number, number];

const pixels = (...groups: [count: number, rgba: Rgba][]) =>
  new Uint8Array(
    groups.flatMap(([count, rgba]) =>
      Array.from({ length: count }, () => rgba).flat(),
    ),
  );

describe("pickBrandColor", () => {
  it("returns the colour of a single-colour logo", () => {
    expect(pickBrandColor(pixels([50, [230, 30, 40, 255]]))).toBe("#e61e28");
  });

  it("ignores the white background and the black text around the colour", () => {
    const logo = pixels(
      [600, [255, 255, 255, 255]],
      [200, [10, 10, 10, 255]],
      [100, [20, 120, 240, 255]],
    );

    expect(pickBrandColor(logo)).toBe("#1478f0");
  });

  it("ignores transparent pixels, whatever colour they hold", () => {
    const logo = pixels([500, [255, 0, 0, 0]], [50, [0, 160, 90, 255]]);

    expect(pickBrandColor(logo)).toBe("#00a05a");
  });

  it("picks the hue that covers more of the logo", () => {
    const logo = pixels([300, [250, 140, 0, 255]], [40, [0, 90, 220, 255]]);

    expect(pickBrandColor(logo)).toBe("#fa8c00");
  });

  it("returns null for a black, white or grey logo", () => {
    const logo = pixels(
      [300, [255, 255, 255, 255]],
      [200, [0, 0, 0, 255]],
      [100, [128, 128, 128, 255]],
    );

    expect(pickBrandColor(logo)).toBeNull();
    expect(pickBrandColor(new Uint8Array())).toBeNull();
  });

  it("returns null when colour is only a speck", () => {
    const logo = pixels([990, [20, 20, 20, 255]], [10, [255, 0, 0, 255]]);

    expect(pickBrandColor(logo)).toBeNull();
  });
});

describe("toBrandColor", () => {
  it("keeps a stored colour and drops 'none', null and anything else", () => {
    expect(toBrandColor("#1478f0")).toBe("#1478f0");
    expect(toBrandColor("none")).toBeUndefined();
    expect(toBrandColor(null)).toBeUndefined();
    expect(toBrandColor("red")).toBeUndefined();
  });
});
