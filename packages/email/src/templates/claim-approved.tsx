import { APP_URL } from "@tech-companies-portugal/core";
import { SimpleLayout } from "../components/simple-layout";

export default function ClaimApprovedEmail({
  companyName,
  companySlug,
}: {
  companyName: string;
  companySlug: string;
}) {
  return (
    <SimpleLayout
      preview={`You can now manage the listing for ${companyName}.`}
      eyebrow="Company claim"
      title={`Your claim for ${companyName} was approved`}
      cta={{
        label: "Edit listing",
        href: `${APP_URL}/settings/companies/${companySlug}`,
      }}
      footnote="You received this email because you claimed this listing on Tech Companies Portugal."
    >
      Sign in with the account you used to claim {companyName}. You can now
      update the company profile and invite teammates to help manage it.
    </SimpleLayout>
  );
}

ClaimApprovedEmail.PreviewProps = { companyName: "Acme", companySlug: "acme" };
