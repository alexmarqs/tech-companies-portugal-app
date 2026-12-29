import { OgLayout, PageContent, getLogoSrc } from "@/lib/og/components";
import { OG_CONTENT_TYPE, OG_SIZE, loadOgFonts } from "@/lib/og/utils";
import { ImageResponse } from "next/og";

export const alt = "Get featured | Tech Companies Portugal";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

const title = "Get featured";
const description =
  "Put your company in front of people looking for tech companies in Portugal.";

const ALL_TEXT = [
  title,
  description,
  "TechCompaniesPortugal",
  "techcompaniesportugal.fyi",
].join("");

export default async function Image() {
  const [fonts, logoSrc] = await Promise.all([
    loadOgFonts(ALL_TEXT),
    getLogoSrc(),
  ]);

  return new ImageResponse(
    <OgLayout logoSrc={logoSrc}>
      <PageContent title={title} description={description} />
    </OgLayout>,
    { ...size, emoji: "twemoji", fonts },
  );
}
