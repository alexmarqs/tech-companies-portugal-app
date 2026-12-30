/** Logos uploaded by members, one per company. */
export type CompanyLogoStorage = {
  /** Replaces the company's uploaded logo; resolves to a new public URL. */
  upload: (companyId: string, png: Uint8Array) => Promise<string>;
  remove: (companyId: string) => Promise<void>;
};
