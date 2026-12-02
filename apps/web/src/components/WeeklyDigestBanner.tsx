"use client";

import { usePushNotifications } from "@/hooks/push-notifications";
import { useSession } from "@/lib/contexts/SessionContext";
import { SettingsTab } from "@/lib/search-params";
import { cn } from "@/lib/utils";
import {
  ArrowRight,
  Bell,
  Braces,
  Loader2,
  Sparkles,
  Terminal,
  X,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "./ui/button";

const DISMISSED_UNTIL_KEY = "tcp:digest-banner-dismissed-until";
const DISMISS_MS = 30 * 24 * 60 * 60 * 1000;
const MANAGE_HREF = `/settings?tab=${SettingsTab.NOTIFICATIONS}`;

type Content = {
  title: string;
  description: string;
  cta: { label: string; href: string } | null;
  enable: boolean;
  dismissible: boolean;
};

const SIGNED_OUT_CONTENT: Content = {
  title: "Get the weekly digest of new tech companies in Portugal",
  description:
    "Every week, by email or as a browser notification. Free, no spam.",
  cta: { label: "Get the digest", href: "/login" },
  enable: false,
  dismissible: false,
};

const PUSH_OFF_CONTENT: Content = {
  title: "Get a weekly heads-up in this browser when new companies land",
  description: "One notification a week, only when new companies are added.",
  cta: null,
  enable: true,
  dismissible: true,
};

const EMAIL_CONTENT: Content = {
  title: "The weekly digest, straight to your inbox",
  description: "Every week, the tech companies added to the directory.",
  cta: { label: "Manage digest", href: MANAGE_HREF },
  enable: false,
  dismissible: false,
};

type WeeklyDigestBannerProps = {
  className?: string;
};

/**
 * The weekly digest sign-up, shown once per listing page, after the results,
 * with a strip pointing to the integrations. Signed out → sign in; signed in →
 * enable push in place, or manage the email. The digest part hides when push
 * is already on in this browser or after a dismissal; the strip always shows.
 */
export const WeeklyDigestBanner = ({ className }: WeeklyDigestBannerProps) => {
  const { isAuthenticated, isLoading: isSessionLoading } = useSession();
  const { status, enable, isPending } = usePushNotifications();
  const [isDismissed, setIsDismissed] = useState(false);

  // localStorage is read in an effect only, so server and client markup match
  useEffect(() => {
    try {
      const until = Number(localStorage.getItem(DISMISSED_UNTIL_KEY));
      setIsDismissed(Number.isFinite(until) && until > Date.now());
    } catch {
      // storage unavailable: show the banner
    }
  }, []);

  const dismiss = () => {
    setIsDismissed(true);
    try {
      localStorage.setItem(
        DISMISSED_UNTIL_KEY,
        String(Date.now() + DISMISS_MS),
      );
    } catch {
      // storage unavailable: hidden for this page view only
    }
  };

  const handleEnable = () => {
    enable().catch(() => {
      toast.error("Couldn’t enable notifications. Please try again.");
    });
  };

  // null when the digest has nothing to offer: the strip still shows.
  let content: Content | null;

  // Loading renders the signed-out copy: that is what the server (and
  // crawlers) see, and signed-in users switch once their state loads.
  if (isSessionLoading || status === "loading" || !isAuthenticated) {
    content = SIGNED_OUT_CONTENT;
  } else if (status === "on") {
    content = null;
  } else if (status === "off") {
    content = isDismissed ? null : PUSH_OFF_CONTENT;
  } else {
    content = EMAIL_CONTENT;
  }

  return (
    <aside
      aria-labelledby={content ? "weekly-digest-title" : "use-anywhere-title"}
      className={cn(
        "relative isolate overflow-hidden rounded-3xl border border-primary/15 bg-card",
        "shadow-[0_24px_60px_-40px_oklch(0.3_0.04_40/0.45)]",
        className,
      )}
    >
      {/* Warm glow in the corner, echoing the hero's terracotta */}
      <div
        aria-hidden="true"
        className="-z-10 pointer-events-none absolute -right-24 -top-24 size-80 rounded-full bg-primary/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="-z-10 pointer-events-none absolute inset-0 bg-[radial-gradient(oklch(0.68_0.15_38/0.10)_1px,transparent_1px)] [background-size:18px_18px] [mask-image:linear-gradient(to_left,black,transparent_60%)]"
      />

      {content?.dismissible && (
        <button
          type="button"
          onClick={dismiss}
          aria-label="Dismiss for 30 days"
          className="absolute right-3 top-3 z-10 flex size-8 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          <X className="size-4" />
        </button>
      )}

      {content && (
        <div className="flex flex-col gap-6 p-6 sm:p-8 md:flex-row md:items-center md:justify-between md:gap-10 md:p-10">
          <div className="flex flex-col gap-3">
            <span className="inline-flex w-fit items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-primary">
              <span className="size-1.5 rounded-full bg-primary" />
              Weekly digest
            </span>

            <h2
              id="weekly-digest-title"
              className="max-w-xl text-balance text-2xl font-bold leading-tight tracking-[-0.02em] text-foreground sm:text-[1.75rem]"
            >
              {content.title}
            </h2>

            <p className="max-w-lg text-sm leading-relaxed text-muted-foreground sm:text-base">
              {content.description}
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-3">
            {content.enable && (
              <Button
                className="h-11 rounded-xl px-5 shadow-sm shadow-primary/20"
                onClick={handleEnable}
                disabled={isPending}
              >
                {isPending ? (
                  <Loader2 className="animate-spin" data-icon="inline-start" />
                ) : (
                  <Bell data-icon="inline-start" />
                )}
                Enable notifications
              </Button>
            )}
            {content.cta && (
              <Button
                className="group h-11 rounded-xl px-5 shadow-sm shadow-primary/20"
                asChild
              >
                <Link href={content.cta.href} prefetch>
                  {content.cta.label}
                  <ArrowRight
                    data-icon="inline-end"
                    className="transition-transform group-hover:translate-x-0.5"
                  />
                </Link>
              </Button>
            )}
          </div>
        </div>
      )}

      <UseAnywhereStrip bordered={content !== null} />
    </aside>
  );
};

const DESTINATIONS = [
  { label: "Claude, ChatGPT & Cursor", icon: Sparkles },
  { label: "Your terminal", icon: Terminal },
  { label: "Your code: SDK & REST API", icon: Braces },
];

/** Where else the directory is available, linking to `/integrations`. */
const UseAnywhereStrip = ({ bordered }: { bordered: boolean }) => (
  <div
    className={cn(
      "flex flex-wrap items-center gap-3 bg-background/60 px-6 py-4 text-sm sm:px-8 md:px-10",
      bordered && "border-t border-border/70",
    )}
  >
    <span
      id="use-anywhere-title"
      className="mr-1 font-semibold text-foreground"
    >
      Use the directory anywhere
    </span>
    {DESTINATIONS.map(({ label, icon: Icon }) => (
      <span
        key={label}
        className="inline-flex items-center gap-2 rounded-full border border-border/70 bg-card py-1 pr-3 pl-1 font-medium text-foreground"
      >
        <span className="flex size-6 items-center justify-center rounded-full bg-accent text-primary">
          <Icon className="size-3.5" aria-hidden="true" />
        </span>
        {label}
      </span>
    ))}
    <Link
      href="/integrations"
      prefetch
      className="group inline-flex items-center gap-1 font-semibold text-primary md:ml-auto"
    >
      See integrations
      <ArrowRight
        className="size-4 transition-transform group-hover:translate-x-0.5"
        aria-hidden="true"
      />
    </Link>
  </div>
);
