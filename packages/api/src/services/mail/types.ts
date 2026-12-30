export type MailService = {
  sendCompanyInvitation: (input: {
    to: string;
    companyName: string;
    inviterName: string;
    acceptUrl: string;
    expiresInDays: number;
  }) => Promise<void>;
  /** To the owner when someone else features their company. */
  sendCompanyFeatured: (input: {
    to: string;
    companyName: string;
    featuredUntil: string;
    companyUrl: string;
  }) => Promise<void>;
};
