import type { InferResponseType } from "@tech-companies-portugal/api/internal-client";
import { internalApi, throwApiError } from "./internal-client";

const invitationsApiClient = internalApi.invitations[":invitationId"];

export type InvitationDetails = InferResponseType<
  typeof invitationsApiClient.$get,
  200
>;
export type AcceptedInvitation = InferResponseType<
  typeof invitationsApiClient.accept.$post,
  200
>;

export const getInvitation = async (
  invitationId: string,
): Promise<InvitationDetails> => {
  const response = await invitationsApiClient.$get({ param: { invitationId } });
  if (response.status !== 200) {
    return throwApiError(response, "Unable to load the invitation.");
  }

  return response.json();
};

export const acceptInvitation = async ({
  invitationId,
}: {
  invitationId: string;
}): Promise<AcceptedInvitation> => {
  const response = await invitationsApiClient.accept.$post({
    param: { invitationId },
  });
  if (response.status !== 200) {
    return throwApiError(response, "Unable to accept the invitation.");
  }

  return response.json();
};
