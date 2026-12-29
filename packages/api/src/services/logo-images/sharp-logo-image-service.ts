import { prepareLogo } from "@tech-companies-portugal/core/server";
import { withAdapterError } from "../../lib/adapter-error";
import type { LogoImageService } from "./types";

const ADAPTER = "SharpLogoImageService";

export const createSharpLogoImageService = (): LogoImageService => ({
  prepare: (image) =>
    withAdapterError(ADAPTER, "preparing logo", () => prepareLogo(image)),
});
