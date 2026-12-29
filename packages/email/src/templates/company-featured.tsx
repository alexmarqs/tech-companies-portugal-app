import { SimpleLayout } from "../components/simple-layout";

interface CompanyFeaturedEmailProps {
  companyName: string;
  /** Already formatted, e.g. "17 Jan 2027". */
  featuredUntil: string;
  companyUrl: string;
}

/** To a company's owner when someone else buys it a featured placement. */
export default function CompanyFeaturedEmail({
  companyName,
  featuredUntil,
  companyUrl,
}: CompanyFeaturedEmailProps) {
  return (
    <SimpleLayout
      preview={`${companyName} is featured on Tech Companies Portugal until ${featuredUntil}`}
      eyebrow="Featured"
      title={`${companyName} is featured until ${featuredUntil}`}
      cta={{ label: "See the listing", href: companyUrl }}
      footnote="You're getting this because you own this listing. Nothing to do on your side."
    >
      Someone bought {companyName} a featured placement: it sits at the top of
      the directory, its category and its city pages, with a Featured badge, and
      gets a mention in the digest email.
    </SimpleLayout>
  );
}

CompanyFeaturedEmail.PreviewProps = {
  companyName: "Acme",
  featuredUntil: "17 Jan 2027",
  companyUrl: "https://techcompaniesportugal.fyi/company/acme",
} as CompanyFeaturedEmailProps;
