import {
  type ClaimCompanyBody,
  type ClaimResult,
  type CompanyForEditing,
  type CompanyInvitation,
  type CompanyTeam,
  type EditableCompany,
  type LeaveCompanyResult,
  type UpdateCompanyBody,
  cancelCompanyInvitation,
  claimCompany,
  getCompanyForEditing,
  getCompanyTeam,
  inviteCompanyEditor,
  leaveCompany,
  removeCompanyLogo,
  removeCompanyMember,
  transferCompanyOwnership,
  updateCompany,
  uploadCompanyCover,
  uploadCompanyLogo,
} from "@/lib/api/companies";
import type { ApiError } from "@/lib/api/internal-client";
import { type UserCompanies, getUserCompanies } from "@/lib/api/users";
import {
  type QueryClient,
  type UseMutationOptions,
  type UseQueryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

export enum CompanyMembersServerKeys {
  GET_USER_COMPANIES = "GET_USER_COMPANIES",
  GET_COMPANY_FOR_EDITING = "GET_COMPANY_FOR_EDITING",
  GET_COMPANY_TEAM = "GET_COMPANY_TEAM",
  CLAIM_COMPANY = "CLAIM_COMPANY",
  UPDATE_COMPANY = "UPDATE_COMPANY",
  UPLOAD_COMPANY_COVER = "UPLOAD_COMPANY_COVER",
  UPLOAD_COMPANY_LOGO = "UPLOAD_COMPANY_LOGO",
  REMOVE_COMPANY_LOGO = "REMOVE_COMPANY_LOGO",
  REMOVE_COMPANY_MEMBER = "REMOVE_COMPANY_MEMBER",
  LEAVE_COMPANY = "LEAVE_COMPANY",
  TRANSFER_COMPANY_OWNERSHIP = "TRANSFER_COMPANY_OWNERSHIP",
  INVITE_COMPANY_EDITOR = "INVITE_COMPANY_EDITOR",
  CANCEL_COMPANY_INVITATION = "CANCEL_COMPANY_INVITATION",
}

const invalidateUserCompanies = (queryClient: QueryClient) =>
  queryClient.invalidateQueries({
    queryKey: [CompanyMembersServerKeys.GET_USER_COMPANIES],
  });

const invalidateCompany = (queryClient: QueryClient, slug: string) =>
  Promise.all([
    queryClient.invalidateQueries({
      queryKey: [CompanyMembersServerKeys.GET_COMPANY_FOR_EDITING, slug],
    }),
    queryClient.invalidateQueries({
      queryKey: [CompanyMembersServerKeys.GET_COMPANY_TEAM, slug],
    }),
  ]);

// Queries

/** Memberships and pending claims; enable it only when signed in. */
export const useGetUserCompanies = (
  options?: Omit<UseQueryOptions<UserCompanies>, "queryKey" | "queryFn">,
) => {
  const resQuery = useQuery({
    queryKey: [CompanyMembersServerKeys.GET_USER_COMPANIES],
    queryFn: getUserCompanies,
    ...options,
    meta: {
      errorMessage: "Failed to get your companies",
    },
  });

  return resQuery;
};

/** Errors are `ApiError`s: the editor shows 403/404 in the page. */
export const useGetCompanyForEditing = (slug: string) => {
  const resQuery = useQuery<CompanyForEditing, ApiError>({
    queryKey: [CompanyMembersServerKeys.GET_COMPANY_FOR_EDITING, slug],
    queryFn: () => getCompanyForEditing(slug),
  });

  return resQuery;
};

export const useGetCompanyTeam = (slug: string) => {
  const resQuery = useQuery<CompanyTeam>({
    queryKey: [CompanyMembersServerKeys.GET_COMPANY_TEAM, slug],
    queryFn: () => getCompanyTeam(slug),
    meta: {
      errorMessage: "Failed to get the team",
    },
  });

  return resQuery;
};

// Mutations

export const useClaimCompany = (
  options?: UseMutationOptions<
    ClaimResult,
    Error,
    { slug: string } & ClaimCompanyBody,
    unknown
  >,
) => {
  const queryClient = useQueryClient();

  const resMutation = useMutation({
    mutationFn: claimCompany,
    mutationKey: [CompanyMembersServerKeys.CLAIM_COMPANY],
    ...options,
    onSettled: (...args) => {
      invalidateUserCompanies(queryClient);
      return options?.onSettled?.(...args);
    },
  });

  return resMutation;
};

/** Errors are `ApiError`s: their `details` map to form fields. */
export const useUpdateCompany = (
  options?: UseMutationOptions<
    EditableCompany,
    ApiError,
    { slug: string; data: UpdateCompanyBody },
    unknown
  >,
) => {
  const queryClient = useQueryClient();

  const resMutation = useMutation({
    mutationFn: updateCompany,
    mutationKey: [CompanyMembersServerKeys.UPDATE_COMPANY],
    ...options,
    onSuccess: (company, variables, ...rest) => {
      // The response is the saved listing: no refetch needed.
      queryClient.setQueryData<CompanyForEditing>(
        [CompanyMembersServerKeys.GET_COMPANY_FOR_EDITING, variables.slug],
        (previous) => (previous ? { ...previous, company } : previous),
      );
      return options?.onSuccess?.(company, variables, ...rest);
    },
  });

  return resMutation;
};

export const useUploadCompanyCover = (
  options?: UseMutationOptions<
    EditableCompany,
    ApiError,
    { slug: string; file: File },
    unknown
  >,
) => {
  const queryClient = useQueryClient();

  const resMutation = useMutation({
    mutationFn: uploadCompanyCover,
    mutationKey: [CompanyMembersServerKeys.UPLOAD_COMPANY_COVER],
    ...options,
    onSuccess: (company, variables, ...rest) => {
      queryClient.setQueryData<CompanyForEditing>(
        [CompanyMembersServerKeys.GET_COMPANY_FOR_EDITING, variables.slug],
        (previous) => (previous ? { ...previous, company } : previous),
      );
      return options?.onSuccess?.(company, variables, ...rest);
    },
  });

  return resMutation;
};

export const useUploadCompanyLogo = (
  options?: UseMutationOptions<
    EditableCompany,
    ApiError,
    { slug: string; file: File },
    unknown
  >,
) => {
  const queryClient = useQueryClient();

  const resMutation = useMutation({
    mutationFn: uploadCompanyLogo,
    mutationKey: [CompanyMembersServerKeys.UPLOAD_COMPANY_LOGO],
    ...options,
    onSuccess: (company, variables, ...rest) => {
      queryClient.setQueryData<CompanyForEditing>(
        [CompanyMembersServerKeys.GET_COMPANY_FOR_EDITING, variables.slug],
        (previous) => (previous ? { ...previous, company } : previous),
      );
      // "Your companies" shows the logo too.
      invalidateUserCompanies(queryClient);
      return options?.onSuccess?.(company, variables, ...rest);
    },
  });

  return resMutation;
};

export const useRemoveCompanyLogo = (
  options?: UseMutationOptions<
    EditableCompany,
    ApiError,
    { slug: string },
    unknown
  >,
) => {
  const queryClient = useQueryClient();

  const resMutation = useMutation({
    mutationFn: removeCompanyLogo,
    mutationKey: [CompanyMembersServerKeys.REMOVE_COMPANY_LOGO],
    ...options,
    onSuccess: (company, variables, ...rest) => {
      queryClient.setQueryData<CompanyForEditing>(
        [CompanyMembersServerKeys.GET_COMPANY_FOR_EDITING, variables.slug],
        (previous) => (previous ? { ...previous, company } : previous),
      );
      // "Your companies" shows the logo too.
      invalidateUserCompanies(queryClient);
      return options?.onSuccess?.(company, variables, ...rest);
    },
  });

  return resMutation;
};

export const useRemoveCompanyMember = (
  options?: UseMutationOptions<
    void,
    Error,
    { slug: string; userId: string },
    unknown
  >,
) => {
  const queryClient = useQueryClient();

  const resMutation = useMutation({
    mutationFn: removeCompanyMember,
    mutationKey: [CompanyMembersServerKeys.REMOVE_COMPANY_MEMBER],
    ...options,
    onSettled: (data, error, variables, ...rest) => {
      queryClient.invalidateQueries({
        queryKey: [CompanyMembersServerKeys.GET_COMPANY_TEAM, variables.slug],
      });
      return options?.onSettled?.(data, error, variables, ...rest);
    },
  });

  return resMutation;
};

export const useLeaveCompany = (
  options?: UseMutationOptions<
    LeaveCompanyResult,
    Error,
    { slug: string },
    unknown
  >,
) => {
  const queryClient = useQueryClient();

  const resMutation = useMutation({
    mutationFn: leaveCompany,
    mutationKey: [CompanyMembersServerKeys.LEAVE_COMPANY],
    ...options,
    onSuccess: (data, variables, ...rest) => {
      // No longer a member: mark the editor's data stale without refetching
      // it now (that would flash a 403 while the page navigates away).
      for (const key of [
        CompanyMembersServerKeys.GET_COMPANY_FOR_EDITING,
        CompanyMembersServerKeys.GET_COMPANY_TEAM,
      ]) {
        queryClient.invalidateQueries({
          queryKey: [key, variables.slug],
          refetchType: "none",
        });
      }
      return options?.onSuccess?.(data, variables, ...rest);
    },
    onSettled: (...args) => {
      invalidateUserCompanies(queryClient);
      return options?.onSettled?.(...args);
    },
  });

  return resMutation;
};

export const useTransferCompanyOwnership = (
  options?: UseMutationOptions<
    void,
    Error,
    { slug: string; userId: string },
    unknown
  >,
) => {
  const queryClient = useQueryClient();

  const resMutation = useMutation({
    mutationFn: transferCompanyOwnership,
    mutationKey: [CompanyMembersServerKeys.TRANSFER_COMPANY_OWNERSHIP],
    ...options,
    onSettled: (data, error, variables, ...rest) => {
      invalidateCompany(queryClient, variables.slug);
      invalidateUserCompanies(queryClient);
      return options?.onSettled?.(data, error, variables, ...rest);
    },
  });

  return resMutation;
};

export const useInviteCompanyEditor = (
  options?: UseMutationOptions<
    CompanyInvitation,
    Error,
    { slug: string; email: string },
    unknown
  >,
) => {
  const queryClient = useQueryClient();

  const resMutation = useMutation({
    mutationFn: inviteCompanyEditor,
    mutationKey: [CompanyMembersServerKeys.INVITE_COMPANY_EDITOR],
    ...options,
    onSettled: (data, error, variables, ...rest) => {
      queryClient.invalidateQueries({
        queryKey: [CompanyMembersServerKeys.GET_COMPANY_TEAM, variables.slug],
      });
      return options?.onSettled?.(data, error, variables, ...rest);
    },
  });

  return resMutation;
};

export const useCancelCompanyInvitation = (
  options?: UseMutationOptions<
    void,
    Error,
    { slug: string; invitationId: string },
    unknown
  >,
) => {
  const queryClient = useQueryClient();

  const resMutation = useMutation({
    mutationFn: cancelCompanyInvitation,
    mutationKey: [CompanyMembersServerKeys.CANCEL_COMPANY_INVITATION],
    ...options,
    onSettled: (data, error, variables, ...rest) => {
      queryClient.invalidateQueries({
        queryKey: [CompanyMembersServerKeys.GET_COMPANY_TEAM, variables.slug],
      });
      return options?.onSettled?.(data, error, variables, ...rest);
    },
  });

  return resMutation;
};
