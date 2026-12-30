import { SimpleLayout } from "../components/simple-layout";

interface FeaturedEndingEmailProps {
  companyName: string;
  /** Already formatted, e.g. "17 Jan 2027". */
  featuredUntil: string;
  companyUrl: string;
}

/** To a company's owner a few days before its paid placement ends. */
export default function FeaturedEndingEmail({
  companyName,
  featuredUntil,
  companyUrl,
}: FeaturedEndingEmailProps) {
  return (
    <SimpleLayout
      preview={`${companyName}'s featured placement ends on ${featuredUntil}`}
      eyebrow="Featured"
      title={`${companyName} is featured until ${featuredUntil}`}
      cta={{ label: "Extend the placement", href: companyUrl }}
      footnote="You're getting this because you own this listing. If you do nothing, the placement simply ends; the listing stays."
    >
      After that date {companyName} goes back to its usual place in the
      directory. To keep it at the top, open its page and choose Extend
      featured. Your extra days start when the current ones end.
    </SimpleLayout>
  );
}

FeaturedEndingEmail.PreviewProps = {
  companyName: "Acme",
  featuredUntil: "17 Jan 2027",
  companyUrl: "https://techcompaniesportugal.fyi/company/acme",
} as FeaturedEndingEmailProps;
