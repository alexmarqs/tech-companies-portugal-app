"use client";

import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  DEVELOPER_ITEMS,
  FOR_COMPANIES_ITEMS,
  type NavBrowse,
  type NavBrowseLink,
  type NavItem,
} from "@/lib/nav";
import { Menu } from "lucide-react";
import Link from "next/link";

const Group = ({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) => (
  <section className="flex flex-col gap-1">
    <h3 className="px-2 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
      {title}
    </h3>
    {children}
  </section>
);

const linkClass =
  "rounded-lg px-2 py-2 text-sm font-medium text-foreground transition-colors hover:bg-secondary focus-visible:bg-secondary focus-visible:outline-none";

const Chips = ({ links }: { links: NavBrowseLink[] }) => (
  <ul className="flex flex-wrap gap-1.5 px-2">
    {links.map((link) => (
      <li key={link.href}>
        <SheetClose asChild>
          <Link
            href={link.href}
            className="inline-flex items-baseline gap-1.5 rounded-full border border-border/70 bg-card px-3 py-1.5 text-sm font-medium text-foreground"
          >
            {link.label}
            <span className="text-xs tabular-nums text-muted-foreground">
              {link.count}
            </span>
          </Link>
        </SheetClose>
      </li>
    ))}
  </ul>
);

const Items = ({ items }: { items: NavItem[] }) => (
  <ul className="flex flex-col">
    {items.map((item) => (
      <li key={item.label}>
        <SheetClose asChild>
          <Link href={item.href} className={`${linkClass} block`}>
            {item.label}
          </Link>
        </SheetClose>
      </li>
    ))}
  </ul>
);

/** The same links as `NavMenu`, in a side panel, for phones and tablets. */
export function MobileNav({ browse }: { browse: NavBrowse }) {
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="size-9 shrink-0 rounded-full lg:hidden"
          aria-label="Open menu"
        >
          <Menu />
        </Button>
      </SheetTrigger>
      <SheetContent
        side="right"
        className="flex w-[min(22rem,100vw-2.5rem)] flex-col gap-6 overflow-y-auto"
      >
        <SheetHeader className="text-left">
          <SheetTitle>Menu</SheetTitle>
          <SheetDescription className="sr-only">
            Browse companies by city or category, and find the rest of the site.
          </SheetDescription>
        </SheetHeader>

        <Group title="Companies by city">
          <Chips links={browse.cities} />
        </Group>
        <Group title="Companies by category">
          <Chips links={browse.categories} />
        </Group>
        <Group title="For companies">
          <Items items={FOR_COMPANIES_ITEMS} />
        </Group>
        <Group title="Developers">
          <Items items={DEVELOPER_ITEMS} />
        </Group>
        <Group title="More">
          <Items
            items={[
              { label: "About", description: "", href: "/about" },
              { label: "Blog", description: "", href: "/blog" },
            ]}
          />
        </Group>
      </SheetContent>
    </Sheet>
  );
}
