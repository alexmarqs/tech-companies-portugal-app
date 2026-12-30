import { APP_URL } from "@tech-companies-portugal/core";
import { SimpleLayout } from "../components/simple-layout";

interface SubmissionReviewedEmailProps {
  companyName: string;
  /** Set when the company was added. */
  companySlug?: string;
}

/**
 * Sent to the optional email given with a submission. Neutral on purpose: the
 * address was never confirmed, so it may not belong to the submitter.
 */
export default function SubmissionReviewedEmail({
  companyName,
  companySlug,
}: SubmissionReviewedEmailProps) {
  if (companySlug) {
    return (
      <SimpleLayout
        preview={`${companyName} is now on Tech Companies Portugal`}
        eyebrow="Submission reviewed"
        title={`${companyName} is now listed`}
        cta={{
          label: "See the listing",
          href: `${APP_URL}/company/${companySlug}`,
        }}
        footnote="You get this email because this address was given with a company submission."
      >
        Thanks for the suggestion. {companyName} is now in the directory and
        will be in the next digest.
      </SimpleLayout>
    );
  }

  return (
    <SimpleLayout
      preview={`About your submission of ${companyName}`}
      eyebrow="Submission reviewed"
      title={`${companyName} was not added`}
      footnote="You get this email because this address was given with a company submission."
    >
      Thanks for the suggestion. After review, {companyName} was not added to
      the directory: it may already be listed, or not fit what the directory
      covers (tech companies with a presence in Portugal).
    </SimpleLayout>
  );
}

SubmissionReviewedEmail.PreviewProps = {
  companyName: "Acme",
  companySlug: "acme",
} as SubmissionReviewedEmailProps;
