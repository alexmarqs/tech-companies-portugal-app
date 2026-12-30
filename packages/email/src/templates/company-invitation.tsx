import { SimpleLayout } from "../components/simple-layout";

interface CompanyInvitationEmailProps {
  companyName: string;
  inviterName: string;
  acceptUrl: string;
  expiresInDays: number;
}

export default function CompanyInvitationEmail({
  companyName,
  inviterName,
  acceptUrl,
  expiresInDays,
}: CompanyInvitationEmailProps) {
  return (
    <SimpleLayout
      preview={`${inviterName} invited you to edit ${companyName} on Tech Companies Portugal`}
      eyebrow="Team invitation"
      title={`Help keep ${companyName} up to date`}
      cta={{ label: "Accept invitation", href: acceptUrl }}
      footnote={`This link works once and expires in ${expiresInDays} days. Didn't expect it? Ignore this email.`}
    >
      {inviterName} invited you to edit the {companyName} listing on Tech
      Companies Portugal: its description, links, categories and locations.
    </SimpleLayout>
  );
}

CompanyInvitationEmail.PreviewProps = {
  companyName: "Acme",
  inviterName: "Ana",
  acceptUrl: "https://techcompaniesportugal.fyi/invite/token",
  expiresInDays: 7,
} as CompanyInvitationEmailProps;
