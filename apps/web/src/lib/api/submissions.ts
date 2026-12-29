import type {
  InferRequestType,
  InferResponseType,
} from "@tech-companies-portugal/api/internal-client";
import { internalApi, throwApiError } from "./internal-client";

const submissionsApiClient = internalApi.submissions;

export type SubmitCompanyBody = InferRequestType<
  typeof submissionsApiClient.$post
>["json"];
export type SubmittedCompany = InferResponseType<
  typeof submissionsApiClient.$post,
  201
>;

export const submitCompany = async (
  json: SubmitCompanyBody,
): Promise<SubmittedCompany> => {
  const response = await submissionsApiClient.$post({ json });
  if (response.status !== 201) {
    return throwApiError(response, "Unable to submit the company.");
  }

  return response.json();
};
