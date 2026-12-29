import { Button } from "@/components/ui/button";
import {
  APP_URL,
  defaultOpenGraphMetadata,
  defaultTwitterMetadata,
} from "@/lib/metadata";
import { PUBLIC_CONTACT_EMAIL, cn } from "@/lib/utils";
import {
  Briefcase,
  Building2,
  Code2,
  type LucideIcon,
  MapPin,
  PenLine,
  Rocket,
  Users,
} from "lucide-react";
import type { Metadata } from "next/types";

const title = "Blog | Tech Companies Portugal";
const description =
  "Stories from Portugal's tech scene, written by the people building it. The blog is opening soon: pitch an article about working, hiring or building tech in Portugal.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: `${APP_URL}/blog` },
  openGraph: {
    ...defaultOpenGraphMetadata,
    title,
    description,
    url: `${APP_URL}/blog`,
  },
  twitter: { ...defaultTwitterMetadata, title, description },
};

// Placeholders in the shape of the posts to come: one card per subject we
// want written. Each gets a real article (and a link) as they are published.
const TOPICS: {
  icon: LucideIcon;
  title: string;
  description: string;
  wash: string;
}[] = [
  {
    icon: Building2,
    title: "Company stories",
    description: "How a company here started, grew or changed direction.",
    wash: "from-primary/30 to-amber-200/50",
  },
  {
    icon: Code2,
    title: "Engineering",
    description: "What a team built and what it learned along the way.",
    wash: "from-emerald-200/60 to-primary/20",
  },
  {
    icon: Briefcase,
    title: "Working in tech in Portugal",
    description: "Careers, salaries, remote work and relocating.",
    wash: "from-amber-200/60 to-rose-200/50",
  },
  {
    icon: Users,
    title: "Hiring and teams",
    description: "How companies hire, onboard and keep people.",
    wash: "from-rose-200/60 to-primary/25",
  },
  {
    icon: MapPin,
    title: "Cities and communities",
    description: "Lisboa, Porto, Braga, Coimbra and beyond.",
    wash: "from-primary/25 to-emerald-200/50",
  },
  {
    icon: Rocket,
    title: "Founding and funding",
    description: "Starting a company here: grants, investors, first customers.",
    wash: "from-amber-200/50 to-primary/30",
  },
];

const pitchHref = PUBLIC_CONTACT_EMAIL
  ? `mailto:${PUBLIC_CONTACT_EMAIL}?subject=${encodeURIComponent("Article pitch for Tech Companies Portugal")}`
  : null;

export default function BlogPage() {
  return (
    <div className="container mx-auto max-w-5xl px-4 py-10">
      <div className="mb-8 max-w-2xl">
        <h1 className="mb-2 text-3xl font-bold tracking-tight text-foreground">
          Blog
        </h1>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Stories from Portugal&apos;s tech scene, by the people building it.
          The first articles are on their way.
        </p>
      </div>

      <section
        aria-labelledby="pitch-title"
        className="mb-8 flex flex-col gap-4 rounded-2xl border border-primary/25 bg-accent/60 p-6 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="flex items-start gap-4">
          <span
            aria-hidden="true"
            className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground"
          >
            <PenLine className="size-5" />
          </span>
          <div className="flex flex-col gap-1">
            <h2 id="pitch-title" className="text-base font-semibold">
              Write for the blog
            </h2>
            <p className="max-w-xl text-sm leading-relaxed text-muted-foreground">
              Work in tech in Portugal and have something to share on one of the
              topics below? Send a short pitch. We edit it with you and publish
              it under your name, with a link to your company&apos;s page. No
              product announcements or sales pages.
            </p>
          </div>
        </div>
        {pitchHref && (
          <Button className="shrink-0" asChild>
            <a href={pitchHref}>
              <PenLine />
              Pitch an article
            </a>
          </Button>
        )}
      </section>

      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {TOPICS.map((topic) => (
          <li
            key={topic.title}
            className="overflow-hidden rounded-2xl border border-border/70 bg-card"
          >
            <div
              aria-hidden="true"
              className={cn(
                "flex h-28 items-center justify-center bg-linear-to-br",
                topic.wash,
              )}
            >
              <topic.icon className="size-8 text-foreground/50" />
            </div>
            <div className="p-4">
              <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-primary">
                Coming soon
              </p>
              <h2 className="mb-1 text-base font-semibold">{topic.title}</h2>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {topic.description}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
