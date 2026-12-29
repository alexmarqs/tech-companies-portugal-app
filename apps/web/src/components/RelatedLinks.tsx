import Link from "next/link";

/**
 * A short row of links to related listing pages (e.g. "FinTech in Porto").
 * Crawlable internal links, so search engines find the deeper pages.
 */
export function RelatedLinks({
  title,
  links,
}: {
  title: string;
  links: { href: string; label: string; count?: number }[];
}) {
  if (links.length === 0) return null;

  return (
    <nav aria-label={title} className="flex flex-col gap-2.5">
      <h2 className="text-[11px] font-medium uppercase tracking-widest text-muted-foreground">
        {title}
      </h2>
      <ul className="flex flex-wrap gap-2">
        {links.map((link) => (
          <li key={link.href}>
            <Link
              href={link.href}
              className="inline-flex items-center gap-1.5 rounded-full border bg-background px-3 py-1 text-xs transition-colors hover:border-primary/40 hover:text-primary"
            >
              {link.label}
              {link.count !== undefined && (
                <span className="text-muted-foreground">{link.count}</span>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
