import { InvitationView } from "@/components/invitations/InvitationView";
import type { NextParams } from "@/lib/types";
import type { Metadata } from "next/types";

export const metadata: Metadata = {
  title: "Invitation | Tech Companies Portugal",
  robots: {
    index: false,
    follow: false,
  },
  referrer: "no-referrer",
};

export default async function InvitePage({
  params,
}: {
  params: NextParams<{ invitationId: string }>;
}) {
  const { invitationId } = await params;

  return (
    <div className="flex flex-1 items-center justify-center bg-transparent p-4 py-16">
      <div className="flex w-full max-w-md flex-col gap-4">
        <InvitationView invitationId={invitationId} />
      </div>
    </div>
  );
}
