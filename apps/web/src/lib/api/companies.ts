import type {
  InferRequestType,
  InferResponseType,
} from "@tech-companies-portugal/api/internal-client";
import { internalApi, throwApiError } from "./internal-client";

const companyApiClient = internalApi.companies[":slug"];

export type ClaimCompanyBody = InferRequestType<
  typeof companyApiClient.claim.$post
>["json"];
export type ClaimResult = InferResponseType<
  typeof companyApiClient.claim.$post,
  200
>;
export type CompanyForEditing = InferResponseType<
  typeof companyApiClient.edit.$get,
  200
>;
export type EditableCompany = CompanyForEditing["company"];
export type CompanyMemberRole = CompanyForEditing["role"];
export type UpdateCompanyBody = InferRequestType<
  typeof companyApiClient.$patch
>["json"];
export type CompanyTeam = InferResponseType<
  typeof companyApiClient.team.$get,
  200
>;
export type CompanyMember = CompanyTeam["members"][number];
export type CompanyInvitation = CompanyTeam["invitations"][number];
export type LeaveCompanyResult = InferResponseType<
  typeof companyApiClient.leave.$post,
  200
>;

export const claimCompany = async ({
  slug,
  note,
}: { slug: string } & ClaimCompanyBody): Promise<ClaimResult> => {
  const response = await companyApiClient.claim.$post({
    param: { slug },
    json: note ? { note } : {},
  });
  if (response.status !== 200) {
    return throwApiError(response, "Unable to claim the company.");
  }

  return response.json();
};

export const getCompanyForEditing = async (
  slug: string,
): Promise<CompanyForEditing> => {
  const response = await companyApiClient.edit.$get({ param: { slug } });
  if (response.status !== 200) {
    return throwApiError(response, "Unable to load the company.");
  }

  return response.json();
};

export const updateCompany = async ({
  slug,
  data,
}: {
  slug: string;
  data: UpdateCompanyBody;
}): Promise<EditableCompany> => {
  const response = await companyApiClient.$patch({
    param: { slug },
    json: data,
  });
  if (response.status !== 200) {
    return throwApiError(response, "Unable to save the listing.");
  }

  return response.json();
};

/** Uploads an image file as the company's cover. */
export const uploadCompanyCover = async ({
  slug,
  file,
}: {
  slug: string;
  file: File;
}): Promise<EditableCompany> => {
  const response = await companyApiClient.cover.$put({
    param: { slug },
    form: { file },
  });
  if (response.status !== 200) {
    return throwApiError(response, "Unable to upload the image.");
  }

  return response.json();
};

/** Uploads an image file as the company's logo. */
export const uploadCompanyLogo = async ({
  slug,
  file,
}: {
  slug: string;
  file: File;
}): Promise<EditableCompany> => {
  const response = await companyApiClient.logo.$put({
    param: { slug },
    form: { file },
  });
  if (response.status !== 200) {
    return throwApiError(response, "Unable to upload the logo.");
  }

  return response.json();
};

export const removeCompanyLogo = async ({
  slug,
}: {
  slug: string;
}): Promise<EditableCompany> => {
  const response = await companyApiClient.logo.$delete({ param: { slug } });
  if (response.status !== 200) {
    return throwApiError(response, "Unable to remove the logo.");
  }

  return response.json();
};

export const getCompanyTeam = async (slug: string): Promise<CompanyTeam> => {
  const response = await companyApiClient.team.$get({ param: { slug } });
  if (response.status !== 200) {
    return throwApiError(response, "Unable to load the team.");
  }

  return response.json();
};

export const removeCompanyMember = async ({
  slug,
  userId,
}: {
  slug: string;
  userId: string;
}): Promise<void> => {
  const response = await companyApiClient.members[":userId"].$delete({
    param: { slug, userId },
  });
  if (response.status !== 204) {
    return throwApiError(response, "Unable to remove the member.");
  }
};

export const leaveCompany = async ({
  slug,
}: {
  slug: string;
}): Promise<LeaveCompanyResult> => {
  const response = await companyApiClient.leave.$post({ param: { slug } });
  if (response.status !== 200) {
    return throwApiError(response, "Unable to leave the company.");
  }

  return response.json();
};

export const transferCompanyOwnership = async ({
  slug,
  userId,
}: {
  slug: string;
  userId: string;
}): Promise<void> => {
  const response = await companyApiClient.transfer.$post({
    param: { slug },
    json: { userId },
  });
  if (response.status !== 204) {
    return throwApiError(response, "Unable to hand over ownership.");
  }
};

export const inviteCompanyEditor = async ({
  slug,
  email,
}: {
  slug: string;
  email: string;
}): Promise<CompanyInvitation> => {
  const response = await companyApiClient.invitations.$post({
    param: { slug },
    json: { email },
  });
  if (response.status !== 201) {
    return throwApiError(response, "Unable to send the invitation.");
  }

  return response.json();
};

export const cancelCompanyInvitation = async ({
  slug,
  invitationId,
}: {
  slug: string;
  invitationId: string;
}): Promise<void> => {
  const response = await companyApiClient.invitations[":invitationId"].$delete({
    param: { slug, invitationId },
  });
  if (response.status !== 204) {
    return throwApiError(response, "Unable to cancel the invitation.");
  }
};
