"use client";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useGetUserProfile } from "@/hooks/users";
import { useSession } from "@/lib/contexts/SessionContext";
import { unsubscribeThisBrowserFromPush } from "@/lib/push/browser";
import { useQueryClient } from "@tanstack/react-query";
import { createClient } from "@tech-companies-portugal/db/client";
import { LayoutDashboard, Loader2, LogOut } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { SocialIcons } from "./SocialIcons";
import { Skeleton } from "./ui/skeleton";

export function UserMenu() {
  const router = useRouter();
  const supabase = createClient();
  const { isAuthenticated, isLoading: sessionLoading } = useSession();
  const { data: userProfile, isPending } = useGetUserProfile({
    enabled: isAuthenticated,
  });
  const [isSigningOut, setIsSigningOut] = useState(false);
  const queryClient = useQueryClient();

  const handleLogout = async () => {
    try {
      setIsSigningOut(true);
      await unsubscribeThisBrowserFromPush();
      await supabase.auth.signOut({
        scope: "local",
      });
      queryClient.clear();
      router.push("/");
      router.refresh();
      // window.location.reload();
    } catch (error) {
      console.error("Unexpected error during logout:", error);
    } finally {
      setIsSigningOut(false);
    }
  };

  // Show skeleton while session is loading OR profile is loading for authenticated users
  if (sessionLoading || (isAuthenticated && isPending)) {
    return <Skeleton className="size-9 rounded-full" />;
  }

  // Show login if not authenticated
  if (!isAuthenticated) {
    return (
      <>
        <Button size="sm" className="rounded-full px-4" asChild>
          <Link
            href="/login"
            data-ph-capture-attribute-event-name="login_button_clicked"
          >
            Log in
          </Link>
        </Button>
      </>
    );
  }

  // Show user menu (authenticated and profile loaded)
  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        className="rounded-full text-muted-foreground hover:text-foreground"
        asChild
      >
        <Link href="/settings" prefetch aria-label="Dashboard">
          <LayoutDashboard aria-hidden="true" />
          <span className="hidden md:inline">Dashboard</span>
        </Link>
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            className="relative size-9 rounded-full"
            aria-label="User menu"
          >
            <Avatar className="size-9">
              <AvatarImage
                className="object-cover"
                referrerPolicy="no-referrer"
                src={userProfile?.avatar_url ?? undefined}
                alt={
                  userProfile?.full_name
                    ? `${userProfile.full_name}'s avatar`
                    : "Avatar"
                }
              />
              <AvatarFallback className="bg-muted text-muted-foreground font-medium">
                {userProfile?.full_name?.charAt(0)?.toUpperCase()}
              </AvatarFallback>
            </Avatar>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="w-56" align="end" forceMount>
          <DropdownMenuLabel className="font-normal">
            <div className="flex flex-col space-y-1">
              <p className="text-sm font-medium leading-none truncate">
                {userProfile?.full_name}
              </p>
              <p className="text-xs leading-none text-muted-foreground truncate">
                {userProfile?.email}
              </p>
            </div>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />

          <DropdownMenuItem asChild>
            <Link
              href="/settings"
              prefetch
              className="flex items-center"
              data-ph-capture-attribute-event-name="settings_button_clicked"
            >
              <LayoutDashboard className="mr-2 h-4 w-4" />
              Dashboard
            </Link>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem asChild>
            <a
              href="https://github.com/alexmarqs/tech-companies-portugal-app"
              target="_blank"
              rel="noreferrer noopener"
              className="flex items-center"
              aria-label="View project on GitHub"
              data-ph-capture-attribute-event-name="logged_in_github_button_clicked"
            >
              <SocialIcons icon="github" className="mr-2" />
              GitHub
            </a>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            className="text-red-600 focus:text-red-600 focus:bg-red-50"
            onClick={handleLogout}
            disabled={isPending || isSigningOut}
          >
            {isSigningOut ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <LogOut className="mr-2 h-4 w-4" />
            )}
            {isSigningOut ? "Logging out..." : "Log out"}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}
