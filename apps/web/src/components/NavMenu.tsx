"use client";

import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
} from "@/components/ui/navigation-menu";
import {
  DEVELOPER_ITEMS,
  FOR_COMPANIES_ITEMS,
  type NavBrowse,
  type NavBrowseLink,
  type NavItem,
} from "@/lib/nav";
import { cn } from "@/lib/utils";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

const triggerClass =
  "h-9 rounded-full bg-transparent px-3 text-sm font-medium text-muted-foreground hover:bg-secondary hover:text-foreground focus:bg-secondary focus:text-foreground data-[state=open]:bg-secondary data-[state=open]:text-foreground data-[state=open]:hover:bg-secondary data-[state=open]:focus:bg-secondary";

/**
 * A panel under its own trigger. Always in the HTML (`forceMount`), hidden
 * while closed: the links inside are the site's main internal links, so
 * crawlers must find them without opening anything. The padding above keeps
 * the pointer inside the panel on its way down from the trigger.
 *
 * A mounted panel keeps listening for clicks outside itself even while
 * closed, and a click in the open panel is "outside" the other two: left
 * alone, they would close the menu on pointer down, before the link's click
 * lands. So a closed panel ignores what happens outside it.
 */
const Panel = ({
  isOpen,
  className,
  children,
}: {
  isOpen: boolean;
  className?: string;
  children: React.ReactNode;
}) => {
  const ignoreWhileClosed = (event: Event) => {
    if (!isOpen) event.preventDefault();
  };

  return (
    <NavigationMenuContent
      forceMount
      onPointerDownOutside={ignoreWhileClosed}
      onFocusOutside={ignoreWhileClosed}
      onInteractOutside={ignoreWhileClosed}
      className="left-0 top-full w-auto pt-2 data-[state=closed]:hidden md:absolute"
    >
      <div
        className={cn(
          "rounded-2xl border border-border/70 bg-popover p-3 text-popover-foreground shadow-[0_22px_48px_-24px_oklch(0.3_0.04_40/0.45)]",
          className,
        )}
      >
        {children}
      </div>
    </NavigationMenuContent>
  );
};

const ItemList = ({ items }: { items: NavItem[] }) => (
  <ul className="flex flex-col gap-0.5">
    {items.map((item) => (
      <li key={item.label}>
        <NavigationMenuLink asChild>
          <Link
            href={item.href}
            className="flex flex-col gap-0.5 rounded-xl px-3 py-2.5 transition-colors hover:bg-secondary focus-visible:bg-secondary focus-visible:outline-none"
          >
            <span className="text-sm font-semibold text-foreground">
              {item.label}
            </span>
            <span className="text-xs leading-relaxed text-muted-foreground">
              {item.description}
            </span>
          </Link>
        </NavigationMenuLink>
      </li>
    ))}
  </ul>
);

const BrowseColumn = ({
  title,
  links,
}: {
  title: string;
  links: NavBrowseLink[];
}) => (
  <div className="flex flex-col gap-1">
    <p className="px-3 pb-1 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
      {title}
    </p>
    <ul className="flex flex-col">
      {links.map((link) => (
        <li key={link.href}>
          <NavigationMenuLink asChild>
            <Link
              href={link.href}
              className="flex items-baseline justify-between gap-4 rounded-lg px-3 py-1.5 text-sm text-foreground transition-colors hover:bg-secondary focus-visible:bg-secondary focus-visible:outline-none"
            >
              <span className="font-medium">{link.label}</span>
              <span className="text-xs tabular-nums text-muted-foreground">
                {link.count}
              </span>
            </Link>
          </NavigationMenuLink>
        </li>
      ))}
    </ul>
  </div>
);

/** The bar's menus on wide screens. Phones use `MobileNav`. */
export function NavMenu({ browse }: { browse: NavBrowse }) {
  const [open, setOpen] = useState("");

  return (
    <NavigationMenu
      viewport={false}
      value={open}
      onValueChange={setOpen}
      aria-label="Main navigation"
      className="hidden lg:flex"
    >
      <NavigationMenuList className="gap-1 space-x-0">
        <NavigationMenuItem value="companies" className="relative">
          <NavigationMenuTrigger className={triggerClass}>
            Companies
          </NavigationMenuTrigger>
          <Panel isOpen={open === "companies"} className="w-[30rem]">
            <div className="grid grid-cols-2 gap-3">
              <BrowseColumn title="By city" links={browse.cities} />
              <BrowseColumn title="By category" links={browse.categories} />
            </div>
            <NavigationMenuLink asChild>
              <Link
                href="/#directory"
                className="group mt-2 flex items-center justify-between rounded-xl bg-accent/60 px-3 py-2.5 text-sm font-semibold text-foreground transition-colors hover:bg-accent focus-visible:bg-accent focus-visible:outline-none"
              >
                Browse all {browse.total} companies
                <ArrowRight className="size-4 text-primary transition-transform group-hover:translate-x-0.5" />
              </Link>
            </NavigationMenuLink>
          </Panel>
        </NavigationMenuItem>

        <NavigationMenuItem value="for-companies" className="relative">
          <NavigationMenuTrigger className={triggerClass}>
            For companies
          </NavigationMenuTrigger>
          <Panel isOpen={open === "for-companies"} className="w-80">
            <ItemList items={FOR_COMPANIES_ITEMS} />
          </Panel>
        </NavigationMenuItem>

        <NavigationMenuItem value="developers" className="relative">
          <NavigationMenuTrigger className={triggerClass}>
            Developers
          </NavigationMenuTrigger>
          <Panel isOpen={open === "developers"} className="w-80">
            <ItemList items={DEVELOPER_ITEMS} />
          </Panel>
        </NavigationMenuItem>

        <NavigationMenuItem>
          <NavigationMenuLink asChild>
            <Link
              href="/about"
              className={cn(triggerClass, "inline-flex items-center")}
            >
              About
            </Link>
          </NavigationMenuLink>
        </NavigationMenuItem>
      </NavigationMenuList>
    </NavigationMenu>
  );
}
