"use client";

import { Button } from "@/components/ui/button";
import { useSession } from "@/lib/contexts/SessionContext";
import { ArrowRight, LayoutDashboard } from "lucide-react";
import Link from "next/link";

export function DirectoryActions() {
  const { isAuthenticated, isLoading } = useSession();

  if (isLoading) {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <Button size="lg" className="rounded-full px-3.5 sm:px-6" asChild>
          <Link href="/login">
            Join the community
            <ArrowRight
              data-icon="inline-end"
              className="hidden sm:block"
              aria-hidden="true"
            />
          </Link>
        </Button>
        <Button
          size="lg"
          variant="outline"
          className="rounded-full bg-card/70 px-3.5 sm:px-6"
          asChild
        >
          <a href="#directory">Explore companies</a>
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button
        size="lg"
        className="rounded-full px-3.5 sm:px-6 shadow-lg shadow-primary/20"
        asChild
      >
        <Link href={isAuthenticated ? "/settings" : "/login"}>
          {isAuthenticated ? (
            <>
              <LayoutDashboard data-icon="inline-start" aria-hidden="true" />
              Dashboard
            </>
          ) : (
            <>
              Join the community
              <ArrowRight
                data-icon="inline-end"
                className="hidden sm:block"
                aria-hidden="true"
              />
            </>
          )}
        </Link>
      </Button>
      <Button
        size="lg"
        variant="outline"
        className="rounded-full bg-card/70 px-3.5 sm:px-6"
        asChild
      >
        <a href="#directory">Explore companies</a>
      </Button>
    </div>
  );
}
