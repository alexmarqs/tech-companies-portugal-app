import { PUBLIC_CONTACT_EMAIL, cn } from "@/lib/utils";
import { Mail } from "lucide-react";
import { Button } from "./ui/button";

type ContactCardProps = {
  title: string;
  description: string;
  /** Subject line of the email the button starts. */
  subject: string;
  label?: string;
  className?: string;
};

/**
 * A "get in touch" card for the end of a content page: the button starts an
 * email to the site's contact address. Renders nothing when that address is
 * not set (`NEXT_PUBLIC_CONTACT_EMAIL`).
 */
export const ContactCard = ({
  title,
  description,
  subject,
  label = "Get in touch",
  className,
}: ContactCardProps) => {
  if (!PUBLIC_CONTACT_EMAIL) return null;

  return (
    <section
      aria-label={title}
      className={cn(
        "flex flex-col gap-4 rounded-2xl border border-border/70 bg-card p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8",
        className,
      )}
    >
      <div className="flex items-start gap-4">
        <span
          aria-hidden="true"
          className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"
        >
          <Mail className="size-5" />
        </span>
        <div className="flex flex-col gap-1">
          <h2 className="text-base font-semibold">{title}</h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {description}
          </p>
        </div>
      </div>
      <Button variant="outline" className="shrink-0" asChild>
        <a
          href={`mailto:${PUBLIC_CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}`}
        >
          {label}
        </a>
      </Button>
    </section>
  );
};
