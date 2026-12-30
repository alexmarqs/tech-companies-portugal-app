import { ContactCard } from "@/components/ContactCard";
import {
  APP_URL,
  defaultOpenGraphMetadata,
  defaultTwitterMetadata,
} from "@/lib/metadata";
import { PUBLIC_CONTACT_EMAIL } from "@/lib/utils";
import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next/types";

const title = "About | Tech Companies Portugal";
const description =
  "The story behind Tech Companies Portugal, a directory of tech companies in Portugal, and the person who makes it.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: `${APP_URL}/about` },
  openGraph: {
    ...defaultOpenGraphMetadata,
    title,
    description,
    url: `${APP_URL}/about`,
  },
  twitter: {
    ...defaultTwitterMetadata,
    title,
    description,
  },
};

const linkClass =
  "text-primary underline underline-offset-4 hover:opacity-70 transition-opacity";

export default function AboutPage() {
  return (
    <div className="container mx-auto max-w-2xl px-4 py-10">
      {/* Header */}
      <div className="mb-10 pb-8 border-b border-border/60">
        <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-3">
          About
        </p>
        <div className="flex items-center gap-4">
          <Image
            src="/assets/images/alexandre-marques.webp"
            alt="Alexandre Marques"
            width={64}
            height={64}
            priority
            className="size-16 shrink-0 rounded-full"
          />
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground mb-1 sm:text-3xl">
              Hey, glad you&apos;re here!
            </h1>
            <p className="text-sm text-muted-foreground">
              The story behind Tech Companies Portugal
            </p>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex flex-col gap-10 text-sm text-foreground/80 leading-relaxed">
        <section>
          <h2 className="text-base font-bold text-foreground mb-4">
            How it started
          </h2>
          <div className="flex flex-col gap-3">
            <p>
              I&apos;m{" "}
              <a
                href="https://alexandremarques.io"
                target="_blank"
                rel="noreferrer"
                className={linkClass}
              >
                Alexandre Marques
              </a>
              , a product and software engineer based in Portugal. One day I
              came across{" "}
              <a
                href="https://github.com/marmelo/tech-companies-in-portugal"
                target="_blank"
                rel="noreferrer"
                className={linkClass}
              >
                tech-companies-in-portugal
              </a>
              , an open-source list of tech companies kept up by its community.
            </p>
            <p>
              It was exactly what I was looking for, but it only lived on GitHub
              as one long list. So I built this site on top of it, to make it
              easy for anyone to search and browse, developer or not.
            </p>
          </div>
        </section>

        <section>
          <h2 className="text-base font-bold text-foreground mb-4">
            What it is today
          </h2>
          <div className="flex flex-col gap-3">
            <p>
              A directory of tech companies in Portugal, from early-stage
              startups to global companies with teams here.
            </p>
            <p>
              The first companies came from that GitHub list, but the directory
              no longer depends on it. It now grows on its own: anyone can{" "}
              <Link href="/submit" className={linkClass}>
                submit a company
              </Link>
              , and teams can claim their page to keep it up to date. Sign in to
              hear about new companies, or use the{" "}
              <Link href="/integrations" className={linkClass}>
                integrations
              </Link>{" "}
              to build something with the data.
            </p>
            <p>
              It&apos;s still a side project, and I keep improving it. Jobs are
              coming soon, and your suggestions shape what comes after that.
              Have an idea? Tell me.
            </p>
            <p>
              The site is free to use, and managing your company here is free
              too. Teams that claim their page get their own dashboard, where
              they can edit the details, change the logo and cover, and invite
              teammates.
            </p>
            <p>
              If you&apos;d like to support the project, you can{" "}
              <a
                href="https://github.com/sponsors/alexmarqs"
                target="_blank"
                rel="noreferrer"
                className={linkClass}
              >
                sponsor it on GitHub
              </a>
              . And if you want more people to see your company, you can{" "}
              <Link href="/get-featured" className={linkClass}>
                get it featured
              </Link>
              .
            </p>
          </div>
        </section>

        <section>
          <h2 className="text-base font-bold text-foreground mb-4">Say hi</h2>
          <p>
            A question, an idea, or a company with the wrong details? Email me
            at{" "}
            <a href={`mailto:${PUBLIC_CONTACT_EMAIL}`} className={linkClass}>
              {PUBLIC_CONTACT_EMAIL}
            </a>
            , or find me on{" "}
            <a
              href="https://www.linkedin.com/in/alexandre-marques-ba87a877"
              target="_blank"
              rel="noreferrer"
              className={linkClass}
            >
              LinkedIn
            </a>
            ,{" "}
            <a
              href="https://x.com/alexlmarques"
              target="_blank"
              rel="noreferrer"
              className={linkClass}
            >
              X
            </a>{" "}
            and{" "}
            <a
              href="https://github.com/alexmarqs/tech-companies-portugal-app"
              target="_blank"
              rel="noreferrer"
              className={linkClass}
            >
              GitHub
            </a>
            .
          </p>
        </section>

        <ContactCard
          title="Partnerships and press"
          description="Want to partner with the directory or write about it? Send a note."
          subject="Partnership with Tech Companies Portugal"
        />
      </div>
    </div>
  );
}
