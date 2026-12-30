"use client";

import { ConfirmButton } from "@/components/companies/ConfirmButton";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useCancelCompanyInvitation,
  useGetCompanyTeam,
  useInviteCompanyEditor,
  useLeaveCompany,
  useRemoveCompanyMember,
  useTransferCompanyOwnership,
} from "@/hooks/company-members";
import type { CompanyInvitation, CompanyMember } from "@/lib/api/companies";
import {
  ROLE_LABELS,
  formatInvitationExpiry,
  getLeaveCompanyCopy,
} from "@/lib/company-members";
import { useSession } from "@/lib/contexts/SessionContext";
import { SettingsTab } from "@/lib/search-params";
import { Crown, Loader2, LogOut, Mail, Send, UserMinus, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { type SubmitEvent, useState } from "react";
import { toast } from "sonner";

// Browser locale and time zone: the data loads client-side, so no hydration.
const dateFormatter = new Intl.DateTimeFormat(undefined, {
  dateStyle: "medium",
});

type CompanyTeamProps = {
  slug: string;
  companyName: string;
};

/**
 * Members and invitations. The owner invites, removes and hands over;
 * everyone sees the team and can leave.
 */
export const CompanyTeam = ({ slug, companyName }: CompanyTeamProps) => {
  const { userId } = useSession();
  const { data: team, isPending } = useGetCompanyTeam(slug);

  if (isPending) {
    return <Skeleton className="h-48 w-full" />;
  }

  if (!team) return null;

  const isOwner = team.role === "owner";
  const hasEditors = team.members.some((member) => member.role === "editor");

  return (
    <Container variant="static" className="space-y-6 p-6">
      <div className="space-y-1">
        <h2 className="text-md">Team</h2>
        <p className="text-xs text-muted-foreground">
          {isOwner
            ? "Editors can edit the listing. Only you, the owner, can invite or remove people and hand over ownership."
            : "Everyone here can edit the listing. The owner manages the team."}
        </p>
      </div>

      <ul className="flex flex-col divide-y rounded-md border">
        {team.members.map((member) => (
          <MemberItem
            key={member.userId}
            slug={slug}
            member={member}
            isSelf={member.userId === userId}
            canManage={isOwner && member.userId !== userId}
          />
        ))}
      </ul>

      {isOwner && (
        <div className="space-y-4">
          <InviteEditorForm slug={slug} />
          {team.invitations.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-sm font-medium">Pending invitations</h3>
              <ul className="flex flex-col divide-y rounded-md border">
                {team.invitations.map((invitation) => (
                  <InvitationItem
                    key={invitation.id}
                    slug={slug}
                    invitation={invitation}
                  />
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      <div className="border-t border-border/60 pt-6">
        <LeaveCompanyButton
          slug={slug}
          companyName={companyName}
          role={team.role}
          hasEditors={hasEditors}
        />
      </div>
    </Container>
  );
};

const MemberItem = ({
  slug,
  member,
  isSelf,
  canManage,
}: {
  slug: string;
  member: CompanyMember;
  isSelf: boolean;
  canManage: boolean;
}) => {
  const displayName = member.fullName || member.email;

  const { mutate: removeMember, isPending: isRemoving } =
    useRemoveCompanyMember({
      onSuccess: () => toast.success(`${displayName} was removed`),
      onError: (error) => toast.error(error.message),
    });
  const { mutate: transferOwnership, isPending: isTransferring } =
    useTransferCompanyOwnership({
      onSuccess: () =>
        toast.success(`${displayName} is now the owner`, {
          description: "You stay on the team as an editor.",
        }),
      onError: (error) => toast.error(error.message),
    });

  return (
    <li className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-center gap-3">
        <Avatar className="size-9">
          <AvatarImage
            className="object-cover"
            referrerPolicy="no-referrer"
            src={member.avatarUrl ?? undefined}
            alt=""
          />
          <AvatarFallback className="bg-muted text-xs font-medium text-muted-foreground">
            {displayName.charAt(0).toUpperCase()}
          </AvatarFallback>
        </Avatar>
        <div className="flex min-w-0 flex-col gap-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <p className="truncate text-sm font-medium">
              {displayName}
              {isSelf && (
                <span className="font-normal text-muted-foreground">
                  {" "}
                  (you)
                </span>
              )}
            </p>
            <Badge variant={member.role === "owner" ? "secondary" : "outline"}>
              {ROLE_LABELS[member.role]}
            </Badge>
          </div>
          <p className="truncate text-xs text-muted-foreground">
            {member.fullName ? `${member.email} · ` : ""}
            Joined {dateFormatter.format(new Date(member.joinedAt))}
          </p>
        </div>
      </div>

      {canManage && member.role === "editor" && (
        <div className="flex shrink-0 items-center gap-2">
          <ConfirmButton
            label="Make owner"
            icon={<Crown />}
            title={`Make ${displayName} the owner?`}
            description="They'll be able to invite and remove people and hand ownership on. You become an editor and can't undo this yourself."
            confirmLabel="Make owner"
            destructive={false}
            isPending={isTransferring}
            onConfirm={() => transferOwnership({ slug, userId: member.userId })}
          />
          <ConfirmButton
            label="Remove"
            icon={<UserMinus />}
            title={`Remove ${displayName}?`}
            description="They will no longer be able to edit this listing. You can invite them again later."
            confirmLabel="Remove"
            isPending={isRemoving}
            onConfirm={() => removeMember({ slug, userId: member.userId })}
          />
        </div>
      )}
    </li>
  );
};

const InviteEditorForm = ({ slug }: { slug: string }) => {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);

  const { mutate: inviteEditor, isPending } = useInviteCompanyEditor({
    onSuccess: (invitation) => {
      setEmail("");
      toast.success(`Invitation sent to ${invitation.email}`, {
        description: "The link is valid for 7 days.",
      });
    },
    onError: (inviteError) => setError(inviteError.message),
  });

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = email.trim();
    if (!trimmed) return;
    setError(null);
    inviteEditor({ slug, email: trimmed });
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-2">
      <FieldLabel htmlFor="invite-editor-email">Invite an editor</FieldLabel>
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Mail
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            id="invite-editor-email"
            type="email"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              setError(null);
            }}
            placeholder="colleague@company.com"
            autoComplete="off"
            maxLength={254}
            className="pl-9"
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? "invite-editor-error" : undefined}
            required
          />
        </div>
        <Button
          type="submit"
          className="shrink-0"
          disabled={isPending || !email.trim()}
        >
          {isPending ? <Loader2 className="animate-spin" /> : <Send />}
          Send invite
        </Button>
      </div>
      {error ? (
        <FieldError id="invite-editor-error">{error}</FieldError>
      ) : (
        <p className="text-xs text-muted-foreground">
          We email them a link. Whoever accepts it joins as an editor.
        </p>
      )}
    </form>
  );
};

const InvitationItem = ({
  slug,
  invitation,
}: {
  slug: string;
  invitation: CompanyInvitation;
}) => {
  const { mutate: cancelInvitation, isPending } = useCancelCompanyInvitation({
    onSuccess: () => toast.success("Invitation cancelled"),
    onError: (error) => toast.error(error.message),
  });

  return (
    <li className="flex items-center justify-between gap-4 p-3 pl-4">
      <div className="flex min-w-0 flex-col gap-0.5">
        <p className="truncate text-sm">{invitation.email}</p>
        <p className="text-xs text-muted-foreground">
          {formatInvitationExpiry(invitation.expiresAt)}
        </p>
      </div>
      <Button
        variant="ghost"
        size="sm"
        className="shrink-0"
        disabled={isPending}
        onClick={() => cancelInvitation({ slug, invitationId: invitation.id })}
        aria-label={`Cancel the invitation for ${invitation.email}`}
      >
        {isPending ? <Loader2 className="animate-spin" /> : <X />}
        Cancel
      </Button>
    </li>
  );
};

const LeaveCompanyButton = ({
  slug,
  companyName,
  role,
  hasEditors,
}: {
  slug: string;
  companyName: string;
  role: CompanyMember["role"];
  hasEditors: boolean;
}) => {
  const router = useRouter();
  const copy = getLeaveCompanyCopy({ role, companyName, hasEditors });

  const { mutate: leaveCompany, isPending } = useLeaveCompany({
    onSuccess: ({ companyUnclaimed }) => {
      toast.success(`You left ${companyName}`, {
        description: companyUnclaimed
          ? "The company is unclaimed now."
          : undefined,
      });
      router.push(`/settings?tab=${SettingsTab.COMPANIES}`);
    },
    onError: (error) => toast.error(error.message),
  });

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="space-y-1">
        <p className="text-sm font-medium">Leave company</p>
        <p className="text-xs text-muted-foreground">
          {role === "owner"
            ? "Leaving as the owner removes the whole team and unclaims the company."
            : "You will lose access to this listing."}
        </p>
      </div>
      <ConfirmButton
        label="Leave company"
        icon={<LogOut />}
        title={copy.title}
        description={copy.description}
        confirmLabel={copy.confirmLabel}
        isPending={isPending}
        onConfirm={() => leaveCompany({ slug })}
        className="shrink-0 text-destructive hover:text-destructive"
      />
    </div>
  );
};
