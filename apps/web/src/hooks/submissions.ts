import type { ApiError } from "@/lib/api/internal-client";
import {
  type SubmitCompanyBody,
  type SubmittedCompany,
  submitCompany,
} from "@/lib/api/submissions";
import { type UserSubmission, getUserSubmissions } from "@/lib/api/users";
import {
  type UseMutationOptions,
  type UseQueryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

export enum SubmissionsServerKeys {
  GET_USER_SUBMISSIONS = "GET_USER_SUBMISSIONS",
  SUBMIT_COMPANY = "SUBMIT_COMPANY",
}

export const useGetUserSubmissions = (
  options?: Omit<UseQueryOptions<UserSubmission[]>, "queryKey" | "queryFn">,
) => {
  const resQuery = useQuery({
    queryKey: [SubmissionsServerKeys.GET_USER_SUBMISSIONS],
    queryFn: getUserSubmissions,
    ...options,
    meta: {
      errorMessage: "Failed to get your submissions",
    },
  });

  return resQuery;
};

/** Errors are `ApiError`s: their `details` map to form fields. */
export const useSubmitCompany = (
  options?: UseMutationOptions<
    SubmittedCompany,
    ApiError,
    SubmitCompanyBody,
    unknown
  >,
) => {
  const queryClient = useQueryClient();

  const resMutation = useMutation({
    mutationFn: submitCompany,
    mutationKey: [SubmissionsServerKeys.SUBMIT_COMPANY],
    ...options,
    onSettled: (...args) => {
      queryClient.invalidateQueries({
        queryKey: [SubmissionsServerKeys.GET_USER_SUBMISSIONS],
      });
      return options?.onSettled?.(...args);
    },
  });

  return resMutation;
};
