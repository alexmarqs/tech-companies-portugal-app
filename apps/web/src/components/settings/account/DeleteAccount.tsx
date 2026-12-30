"use client";

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useGetUserCompanies } from "@/hooks/company-members";
import { useMutateDeleteUser } from "@/hooks/users";
import type { UserCompanyMembership } from "@/lib/api/users";
import { companyEditorHref } from "@/lib/company-members";
import { unsubscribeThisBrowserFromPush } from "@/lib/push/browser";
import { CompanyEditorTab } from "@/lib/search-params";
import { useQueryClient } from "@tanstack/react-query";
import { createClient } from "@tech-companies-portugal/db/client";
import { Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

const CONFIRMATION_TEXT = "DELETE";

export const DeleteAccount = () => {
  const [confirmationText, setConfirmationText] = useState("");
  const router = useRouter();
  const [isPendingRedirect, startTransition] = useTransition();
  const supabase = createClient();
  const queryClient = useQueryClient();
  const { data: userCompanies } = useGetUserCompanies();
  const owned = (userCompanies?.memberships ?? []).filter(
    ({ role }) => role === "owner",
  );

  const deleteUserMutation = useMutateDeleteUser({
    onSuccess: async () => {
      await unsubscribeThisBrowserFromPush();
      await supabase.auth.signOut();
      queryClient.clear();
      startTransition(() => {
        router.replace("/");
        // router.refresh();
      });
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const isLoading = deleteUserMutation.isPending || isPendingRedirect;

  return (
    <Container variant="destructive" className="p-6 space-y-4">
      <div className="space-y-2">
        <h3 className="text-md">Delete Account</h3>
        <p className="text-sm text-muted-foreground">
          Permanently deletes your account and all associated data.
        </p>
      </div>

      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button variant="destructive">Delete</Button>
        </AlertDialogTrigger>

        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete your
              account and remove your data from our servers.
            </AlertDialogDescription>
          </AlertDialogHeader>

          {owned.length > 0 && <OwnedCompaniesWarning owned={owned} />}

          <div className="flex flex-col gap-2 mt-2">
            <Label htmlFor="confirmation">
              Type <span className="font-bold">{CONFIRMATION_TEXT}</span> to
              confirm
            </Label>
            <Input
              id="confirmation"
              value={confirmationText}
              onChange={(e) => setConfirmationText(e.target.value)}
              className="w-full"
            />
          </div>

          <AlertDialogFooter>
            <AlertDialogCancel disabled={isLoading}>Cancel</AlertDialogCancel>
            <Button
              variant="destructive"
              onClick={() => deleteUserMutation.mutate()}
              disabled={
                confirmationText.trim() !== CONFIRMATION_TEXT || isLoading
              }
            >
              Confirm
              {isLoading && <Loader2 className="w-4 h-4 ml-2 animate-spin" />}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Container>
  );
};

/** What happens to each company they own; it never blocks the deletion. */
const OwnedCompaniesWarning = ({
  owned,
}: {
  owned: UserCompanyMembership[];
}) => (
  <div className="space-y-2 rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm">
    <p className="font-medium">
      {owned.length === 1 ? "You own a company" : "You own companies"}
    </p>
    <ul className="space-y-2 text-muted-foreground">
      {owned.map(({ company, memberCount }) => (
        <li key={company.slug}>
          <span className="font-medium text-foreground">{company.name}</span>{" "}
          {memberCount > 1 ? (
            <>
              will have no owner to manage its team.{" "}
              <Link
                href={companyEditorHref(company.slug, CompanyEditorTab.TEAM)}
                className="font-medium text-foreground underline underline-offset-4"
              >
                Make an editor the owner
              </Link>{" "}
              first.
            </>
          ) : (
            "will become unclaimed, so anyone can claim it."
          )}
        </li>
      ))}
    </ul>
  </div>
);
