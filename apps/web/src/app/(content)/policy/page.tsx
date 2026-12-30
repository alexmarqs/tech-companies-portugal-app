import {
  APP_URL,
  defaultOpenGraphMetadata,
  defaultTwitterMetadata,
} from "@/lib/metadata";
import { PUBLIC_CONTACT_EMAIL } from "@/lib/utils";
import Link from "next/link";
import type { Metadata } from "next/types";

const title = "Privacy Policy | Tech Companies Portugal";
const description =
  "Read the Privacy Policy for Tech Companies Portugal — discover tech companies hiring in Portugal, from startups to global tech companies.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: `${APP_URL}/policy` },
  openGraph: {
    ...defaultOpenGraphMetadata,
    title,
    description,
    url: `${APP_URL}/policy`,
  },
  twitter: {
    ...defaultTwitterMetadata,
    title,
    description,
  },
};

const LAST_UPDATED = "December 2026";

export default function PolicyPage() {
  return (
    <div className="container mx-auto max-w-2xl px-4 py-10">
      {/* Header */}
      <div className="mb-10 pb-8 border-b border-border/60">
        <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-3">
          Legal
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-foreground mb-3">
          Privacy Policy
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
            ["overview", "1. Overview"],
            ["data-collected", "2. Data We Collect"],
            ["analytics", "3. Analytics"],
            ["cookies", "4. Cookies & Local Storage"],
            ["third-parties", "5. Third-Party Services"],
            ["your-rights", "6. Your Rights"],
            ["data-retention", "7. Data Retention"],
            ["governing-law", "8. Governing Law"],
            ["contact", "9. Contact"],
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
        <section id="overview" className="scroll-mt-20">
          <h2 className="text-base font-bold text-foreground mb-4">
            1. Overview
          </h2>
          <div className="flex flex-col gap-3">
            <p>
              Tech Companies Portugal ("we", "us", or "our") operates an open
              directory of tech companies hiring in Portugal. This Privacy
              Policy explains how we handle information when you visit our
              website.
            </p>
            <p>
              We are committed to being transparent about our data practices. We
              collect only what is necessary to operate and improve the Service,
              and we do not sell personal data to third parties.
            </p>
          </div>
        </section>

        <section id="data-collected" className="scroll-mt-20">
          <h2 className="text-base font-bold text-foreground mb-4">
            2. Data We Collect
          </h2>
          <div className="flex flex-col gap-3">
            <p>
              We collect minimal data required to run the Service. This
              includes:
            </p>
            <ul className="list-disc pl-5 flex flex-col gap-1.5">
              <li>
                <strong className="text-foreground">Usage data</strong> — pages
                visited, search queries, and interactions with the directory.
                See the Analytics section for how these events are associated
                with accounts.
              </li>
              <li>
                <strong className="text-foreground">Technical data</strong> —
                browser and device type, IP address, and approximate location
                derived from the IP address. We use IP addresses to handle
                requests, limit excessive traffic, and prevent abuse.
              </li>
              <li>
                <strong className="text-foreground">Companies</strong> — the
                companies you submit or claim, any contact email you give, and
                the teams you belong to. Teammates can see each other’s name,
                email, and picture. If someone invites you to a team, we store
                your email address to send the invitation.
              </li>
              <li>
                <strong className="text-foreground">API keys</strong> — each
                key’s name, access level, and when it was last used
              </li>
              <li>
                <strong className="text-foreground">Push subscriptions</strong>{" "}
                — when you enable browser notifications, we store the
                subscription endpoint, delivery keys, and browser information
                with your account so we can send notifications to that browser.
                You can turn them off in Settings.
              </li>
              <li>
                <strong className="text-foreground">Purchase records</strong> —
                when paid Featured checkout is available, we keep the company
                selected, order and customer identifiers, placement details,
                payment or refund status, and your account ID if you were signed
                in. We use these records to manage placements and refunds.
              </li>
            </ul>
            <p>
              When you create an account via OAuth sign-in (GitHub or Google),
              we receive and store your email address, display name, and profile
              picture from your identity provider.
            </p>
            <p>
              New accounts receive a weekly email when new companies are added.
              You can turn it off at any time in Settings.
            </p>
          </div>
        </section>

        <section id="analytics" className="scroll-mt-20">
          <h2 className="text-base font-bold text-foreground mb-4">
            3. Analytics
          </h2>
          <div className="flex flex-col gap-3">
            <p>
              We use PostHog to understand how visitors use the Service. PostHog
              collects event data such as page views and feature interactions.
              This data helps us improve the directory experience.
            </p>
            <p>
              PostHog is configured in &ldquo;identified-only&rdquo; mode:
              anonymous visitors are not individually profiled. Authenticated
              users may be associated with their activity within PostHog. No
              sensitive personal data (passwords, payment info) is sent. For
              more information, see the{" "}
              <a
                href="https://posthog.com/privacy"
                target="_blank"
                rel="noreferrer"
                className="text-primary underline underline-offset-4 hover:opacity-70 transition-opacity"
              >
                PostHog Privacy Policy
              </a>
              .
            </p>
          </div>
        </section>

        <section id="cookies" className="scroll-mt-20">
          <h2 className="text-base font-bold text-foreground mb-4">
            4. Cookies & Local Storage
          </h2>
          <div className="flex flex-col gap-3">
            <p>
              We use a minimal number of cookies and browser storage mechanisms
              to support core functionality:
            </p>
            <ul className="list-disc pl-5 flex flex-col gap-1.5">
              <li>
                <strong className="text-foreground">Analytics cookies</strong> —
                set by PostHog to distinguish unique sessions and measure usage
                patterns
              </li>
              <li>
                <strong className="text-foreground">Preference storage</strong>{" "}
                — local storage may be used to remember UI preferences such as
                theme or filter state
              </li>
              <li>
                <strong className="text-foreground">Session cookies</strong> —
                set by Supabase to maintain your login session when you sign in;
                cleared when you sign out or delete your account
              </li>
            </ul>
            <p>
              We do not use advertising, tracking, or third-party marketing
              cookies.
            </p>
          </div>
        </section>

        <section id="third-parties" className="scroll-mt-20">
          <h2 className="text-base font-bold text-foreground mb-4">
            5. Third-Party Services
          </h2>
          <div className="flex flex-col gap-3">
            <p>
              The Service integrates with the following third-party providers,
              each with their own privacy practices:
            </p>
            <ul className="list-disc pl-5 flex flex-col gap-1.5">
              <li>
                <strong className="text-foreground">Supabase</strong> — used for
                database and authentication infrastructure
              </li>
              <li>
                <strong className="text-foreground">PostHog</strong> — used for
                product analytics
              </li>
              <li>
                <strong className="text-foreground">Vercel</strong> — used to
                host and serve the application, and to run background jobs such
                as sending digests; may process IP addresses as part of request
                handling, and handles email addresses to dispatch notification
                emails
              </li>
              <li>
                <strong className="text-foreground">Plunk</strong> — used to
                send transactional and notification emails, including welcome
                emails, company invitations, and the weekly email about new
                companies
              </li>
              <li>
                <strong className="text-foreground">Upstash Redis</strong> —
                used for server-side caching and rate limiting. Rate-limit
                counters may be associated with an IP address or an account or
                API key identifier.
              </li>
              <li>
                <strong className="text-foreground">Logo.dev</strong> — used to
                fetch company logos using the domain names of listed companies
              </li>
              <li>
                <strong className="text-foreground">Other websites</strong> —
                the OpenStatus badge and some company images load from other
                servers, which can see your IP address
              </li>
              <li>
                <strong className="text-foreground">
                  Browser push services
                </strong>{" "}
                deliver notifications when you opt in. We send the notification
                through the push service associated with your browser.
              </li>
              <li>
                <strong className="text-foreground">
                  Stripe Managed Payments
                </strong>{" "}
                handles purchases of Featured listings. Link is the merchant of
                record. We send Stripe the company identifier and placement
                duration and, if you’re signed in, your email address and
                account identifier. Stripe collects payment and billing details
                directly at checkout. We do not store your full card number or
                security code. Link uses your email address to send receipts,
                invoices and refund notices. Stripe sends us payment and refund
                updates so we can activate, extend or adjust the placement. See
                the{" "}
                <a
                  href="https://stripe.com/privacy"
                  className="text-primary underline underline-offset-4 hover:opacity-70 transition-opacity"
                >
                  Stripe Privacy Policy
                </a>
                .
              </li>
            </ul>
            <p>
              We encourage you to review the privacy policies of these providers
              if you have concerns about how they handle data.
            </p>
          </div>
        </section>

        <section id="your-rights" className="scroll-mt-20">
          <h2 className="text-base font-bold text-foreground mb-4">
            6. Your Rights
          </h2>
          <div className="flex flex-col gap-3">
            <p>
              Under applicable data protection law, including the GDPR where
              relevant, you may have the right to:
            </p>
            <ul className="list-disc pl-5 flex flex-col gap-1.5">
              <li>Access the personal data we hold about you</li>
              <li>Request correction of inaccurate data</li>
              <li>Request deletion of your data</li>
              <li>Object to or restrict certain processing</li>
              <li>Lodge a complaint with a supervisory authority</li>
            </ul>
            <p>
              Because we collect very little personal data, most requests can be
              handled quickly. To exercise any of these rights, please contact
              us via the channels listed in Section 9.
            </p>
          </div>
        </section>

        <section id="data-retention" className="scroll-mt-20">
          <h2 className="text-base font-bold text-foreground mb-4">
            7. Data Retention
          </h2>
          <div className="flex flex-col gap-3">
            <p>
              Analytics data is retained for as long as necessary to understand
              usage trends. Account data (email address, display name, and
              avatar) is retained for as long as your account is active. You may
              delete your account at any time via the Settings page, which
              permanently removes your profile data and avatar from our systems.
              We keep company pages and submissions; contact us if you want a
              contact email removed from a submission.
            </p>
            <p>
              Deleting your account disconnects your account ID from past
              purchases. We retain the order records described above to track
              placements and refunds. Deleting your directory account does not
              delete records held separately by Stripe or Link.
            </p>
          </div>
        </section>

        <section id="governing-law" className="scroll-mt-20">
          <h2 className="text-base font-bold text-foreground mb-4">
            8. Governing Law
          </h2>
          <p>
            This Privacy Policy is governed by and construed in accordance with
            the laws of Portugal and applicable EU data protection regulations,
            including the General Data Protection Regulation (GDPR).
          </p>
        </section>

        <section id="contact" className="scroll-mt-20">
          <h2 className="text-base font-bold text-foreground mb-4">
            9. Contact
          </h2>
          <p>
            If you have questions about this Privacy Policy or wish to exercise
            your data rights, please reach out via{" "}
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
            . You may also review our{" "}
            <Link
              href="/terms"
              className="text-primary underline underline-offset-4 hover:opacity-70 transition-opacity"
            >
              Terms of Service
            </Link>
            .
          </p>
        </section>
      </div>

      {/* Footer note */}
      <div className="mt-12 pt-8 border-t border-border/60">
        <p className="text-xs text-muted-foreground">
          This policy was last reviewed in {LAST_UPDATED}. Previous versions are
          available in the{" "}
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
