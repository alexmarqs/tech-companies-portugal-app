import {
  type AcceptedInvitation,
  type InvitationDetails,
  acceptInvitation,
  getInvitation,
} from "@/lib/api/invitations";
import {
  type UseMutationOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { CompanyMembersServerKeys } from "./company-members";

export enum InvitationsServerKeys {
  GET_INVITATION = "GET_INVITATION",
  ACCEPT_INVITATION = "ACCEPT_INVITATION",
}

export const useGetInvitation = (
  invitationId: string,
  userId: string | null,
) => {
  const resQuery = useQuery<InvitationDetails>({
    queryKey: [InvitationsServerKeys.GET_INVITATION, invitationId, userId],
    queryFn: () => getInvitation(invitationId),
    enabled: !!userId,
    retry: false,
  });

  return resQuery;
};

export const useAcceptInvitation = (
  options?: UseMutationOptions<
    AcceptedInvitation,
    Error,
    { invitationId: string },
    unknown
  >,
) => {
  const queryClient = useQueryClient();

  const resMutation = useMutation({
    mutationFn: acceptInvitation,
    mutationKey: [InvitationsServerKeys.ACCEPT_INVITATION],
    ...options,
    onSettled: (...args) => {
      queryClient.invalidateQueries({
        queryKey: [CompanyMembersServerKeys.GET_USER_COMPANIES],
      });
      return options?.onSettled?.(...args);
    },
  });

  return resMutation;
};
