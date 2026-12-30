import {
  APP_URL,
  defaultOpenGraphMetadata,
  defaultTwitterMetadata,
} from "@/lib/metadata";
import { PUBLIC_CONTACT_EMAIL } from "@/lib/utils";
import Link from "next/link";
import type { Metadata } from "next/types";

const title = "Terms of Service | Tech Companies Portugal";
const description =
  "Read the Terms of Service for Tech Companies Portugal — discover tech companies hiring in Portugal, from startups to global tech companies.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: `${APP_URL}/terms` },
  openGraph: {
    ...defaultOpenGraphMetadata,
    title,
    description,
    url: `${APP_URL}/terms`,
  },
  twitter: {
    ...defaultTwitterMetadata,
    title,
    description,
  },
};

const LAST_UPDATED = "December 2026";

export default function TermsPage() {
  return (
    <div className="container mx-auto max-w-2xl px-4 py-10">
      {/* Header */}
      <div className="mb-10 pb-8 border-b border-border/60">
        <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-3">
          Legal
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-foreground mb-3">
          Terms of Service
        </h1>
        <p className="text-sm text-muted-foreground">
          Last updated: {LAST_UPDATED}
        </p>
      </div>

      {/* Table of contents */}
      <nav className="mb-10 p-4 rounded-lg bg-muted/50 border border-border/60">
        <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-3">
          On this page
        </p>
        <ol className="flex flex-col gap-1.5">
          {[
            ["acceptance", "1. Acceptance of Terms"],
            ["description", "2. Description of Service"],
            ["featured", "3. Featured Listings and Payments"],
            ["companies", "4. Managing Companies"],
            ["use", "5. Acceptable Use"],
            ["ip", "6. Intellectual Property"],
            ["privacy", "7. Privacy"],
            ["disclaimers", "8. Disclaimers"],
            ["liability", "9. Limitation of Liability"],
            ["governing-law", "10. Governing Law"],
            ["contact", "11. Contact"],
          ].map(([id, label]) => (
            <li key={id}>
              <a
                href={`#${id}`}
                className="text-sm text-foreground/70 hover:text-primary transition-colors"
              >
                {label}
              </a>
            </li>
          ))}
        </ol>
      </nav>

      {/* Sections */}
      <div className="flex flex-col gap-10 text-sm text-foreground/80 leading-relaxed">
        <section id="acceptance" className="scroll-mt-20">
          <h2 className="text-base font-bold text-foreground mb-4">
            1. Acceptance of Terms
          </h2>
          <div className="flex flex-col gap-3">
            <p>
              By accessing or using Tech Companies Portugal (the "Service"), you
              agree to be bound by these Terms of Service. If you do not agree
              to these terms, please do not use the Service.
            </p>
            <p>
              These terms apply to all visitors, users, and others who access
              the Service. We reserve the right to update these terms at any
              time, and continued use of the Service constitutes acceptance of
              any changes.
            </p>
          </div>
        </section>

        <section id="description" className="scroll-mt-20">
          <h2 className="text-base font-bold text-foreground mb-4">
            2. Description of Service
          </h2>
          <div className="flex flex-col gap-3">
            <p>
              Tech Companies Portugal is free to browse. The directory brings
              together publicly available information about tech companies
              hiring in Portugal. Companies can also receive paid Featured
              placement.
            </p>
            <p>
              We do not guarantee the completeness, accuracy, or timeliness of
              any information listed in the directory. Company listings,
              descriptions, and metadata are subject to change without notice.
            </p>
            <p>
              You may optionally create a free account using GitHub or Google
              OAuth to hear about newly listed companies, submit and manage
              companies, and create API keys. Account preferences, including
              notification settings and account deletion, are available on your
              Settings page.
            </p>
          </div>
        </section>

        <section id="featured" className="scroll-mt-20">
          <h2 className="text-base font-bold text-foreground mb-4">
            3. Featured Listings and Payments
          </h2>
          <div className="flex flex-col gap-3">
            <p>
              A one-time payment highlights an existing company listing for 30
              or 90 days. The placement starts when we receive payment
              confirmation. If the company already has an active paid placement,
              we add the purchased days to its end date. Placements do not renew
              automatically.
            </p>
            <p>
              Anyone can feature a listing. Buying placement gives you no
              control over the company profile. We do not guarantee a particular
              number of views, clicks or applications.
            </p>
            <p>
              We use Stripe Managed Payments. Link is the merchant of record for
              your purchase. The price includes applicable taxes, and the
              payment terms shown at checkout also apply. Link collects payment,
              handles applicable VAT and emails your receipt and invoice. We
              provide the placement.
            </p>
            <p>
              For billing questions or to request a refund, contact{" "}
              <a
                href="https://support.link.com/topics/sold-through-link"
                className="text-primary underline underline-offset-4"
              >
                Link support
              </a>
              . For a missing or incorrect placement,{" "}
              <a
                href="#contact"
                className="text-primary underline underline-offset-4"
              >
                contact us
              </a>
              . A full refund removes the days paid for by that purchase. A
              partial refund leaves the placement unchanged. These terms do not
              limit any rights you have under applicable law.
            </p>
          </div>
        </section>

        <section id="companies" className="scroll-mt-20">
          <h2 className="text-base font-bold text-foreground mb-4">
            4. Managing Companies
          </h2>
          <div className="flex flex-col gap-3">
            <p>
              Anyone can submit a company, and we review each submission. Claim
              a company only if you are allowed to act on its behalf. You are
              responsible for what you and your team publish, and you must have
              the right to use the images you upload.
            </p>
            <p>
              We may edit or remove a listing, or withdraw access to it, if the
              information is wrong or these terms are broken.
            </p>
          </div>
        </section>

        <section id="use" className="scroll-mt-20">
          <h2 className="text-base font-bold text-foreground mb-4">
            5. Acceptable Use
          </h2>
          <div className="flex flex-col gap-3">
            <p>You agree not to:</p>
            <ul className="list-disc pl-5 flex flex-col gap-1.5">
              <li>
                Scrape, crawl, or harvest data in a manner that disrupts or
                overloads our infrastructure
              </li>
              <li>
                Use the Service to send unsolicited communications to listed
                companies
              </li>
              <li>
                Misrepresent the source or ownership of data obtained from the
                Service
              </li>
              <li>
                Attempt to gain unauthorised access to any part of the Service
                or its related systems
              </li>
              <li>Share your API keys or bypass the API limits</li>
              <li>
                Use the Service for any unlawful purpose or in violation of
                applicable regulations
              </li>
            </ul>
          </div>
        </section>

        <section id="ip" className="scroll-mt-20">
          <h2 className="text-base font-bold text-foreground mb-4">
            6. Intellectual Property
          </h2>
          <div className="flex flex-col gap-3">
            <p>
              The underlying code, design, and editorial curation of the Service
              are the intellectual property of Tech Companies Portugal. The
              source code is open-source and available on GitHub under its
              respective licence.
            </p>
            <p>
              Company names, logos, and trademarks displayed in the directory
              remain the property of their respective owners. Their appearance
              in the directory does not imply any endorsement or affiliation.
            </p>
          </div>
        </section>

        <section id="privacy" className="scroll-mt-20">
          <h2 className="text-base font-bold text-foreground mb-4">
            7. Privacy
          </h2>
          <p>
            Your use of the Service is also governed by our{" "}
            <Link
              href="/policy"
              className="text-primary underline underline-offset-4 hover:opacity-70 transition-opacity"
            >
              Privacy Policy
            </Link>
            , which is incorporated into these Terms of Service by reference.
            Please review the Privacy Policy to understand our data practices.
          </p>
        </section>

        <section id="disclaimers" className="scroll-mt-20">
          <h2 className="text-base font-bold text-foreground mb-4">
            8. Disclaimers
          </h2>
          <div className="flex flex-col gap-3">
            <p>
              The Service is provided on an "as is" and "as available" basis
              without warranties of any kind, either express or implied,
              including but not limited to warranties of merchantability,
              fitness for a particular purpose, or non-infringement.
            </p>
            <p>
              We do not warrant that the information in the directory is
              accurate, complete, or current. Any reliance you place on such
              information is strictly at your own risk.
            </p>
          </div>
        </section>

        <section id="liability" className="scroll-mt-20">
          <h2 className="text-base font-bold text-foreground mb-4">
            9. Limitation of Liability
          </h2>
          <p>
            To the fullest extent permitted by applicable law, Tech Companies
            Portugal and its contributors shall not be liable for any indirect,
            incidental, special, consequential, or punitive damages arising from
            your use of, or inability to use, the Service — even if advised of
            the possibility of such damages.
          </p>
        </section>

        <section id="governing-law" className="scroll-mt-20">
          <h2 className="text-base font-bold text-foreground mb-4">
            10. Governing Law
          </h2>
          <p>
            These Terms of Service shall be governed by and construed in
            accordance with the laws of Portugal, without regard to its conflict
            of law provisions.
          </p>
        </section>

        <section id="contact" className="scroll-mt-20">
          <h2 className="text-base font-bold text-foreground mb-4">
            11. Contact
          </h2>
          <p>
            If you have questions about these Terms, or if you believe your
            company has been incorrectly listed, please reach out via{" "}
            <a
              href="https://github.com/alexmarqs/tech-companies-portugal-app"
              target="_blank"
              rel="noreferrer"
              className="text-primary underline underline-offset-4 hover:opacity-70 transition-opacity"
            >
              GitHub
            </a>
            , on{" "}
            <a
              href="https://x.com/alexlmarques"
              target="_blank"
              rel="noreferrer"
              className="text-primary underline underline-offset-4 hover:opacity-70 transition-opacity"
            >
              X / Twitter
            </a>
            , or email us at{" "}
            <a
              href={`mailto:${PUBLIC_CONTACT_EMAIL}`}
              className="text-primary underline underline-offset-4 hover:opacity-70 transition-opacity"
            >
              {PUBLIC_CONTACT_EMAIL}
            </a>
            .
          </p>
        </section>
      </div>

      {/* Footer note */}
      <div className="mt-12 pt-8 border-t border-border/60">
        <p className="text-xs text-muted-foreground">
          These terms were last reviewed in {LAST_UPDATED}. Previous versions
          are available in the{" "}
          <a
            href="https://github.com/alexmarqs/tech-companies-portugal-app"
            target="_blank"
            rel="noreferrer"
            className="underline underline-offset-4 hover:text-foreground transition-colors"
          >
            Git history
          </a>
          .
        </p>
      </div>
    </div>
  );
}
