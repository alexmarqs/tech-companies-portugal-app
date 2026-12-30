// Each domain is wired once when first imported. Keep runtime imports out of this module.
export const getApiKeysUseCases = async () =>
  (await import("./composition/api-keys")).apiKeysUseCases;

export const getUsersUseCases = async () =>
  (await import("./composition/users")).usersUseCases;

export const getCompaniesUseCases = async () =>
  (await import("./composition/companies")).companiesUseCases;

export const getPushSubscriptionsUseCases = async () =>
  (await import("./composition/notifications")).pushSubscriptionsUseCases;

export const getCompanySubmissionsUseCases = async () =>
  (await import("./composition/submissions")).companySubmissionsUseCases;

export const getCompanyClaimsUseCases = async () =>
  (await import("./composition/companies")).companyClaimsUseCases;

export const getCompanyMembersUseCases = async () =>
  (await import("./composition/companies")).companyMembersUseCases;

export const getCompanyInvitationsUseCases = async () =>
  (await import("./composition/invitations")).companyInvitationsUseCases;

export const getFeaturedUseCases = async () =>
  (await import("./composition/featured")).featuredUseCases;
