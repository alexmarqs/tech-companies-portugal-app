export type CompanyCoverFile = { image: Uint8Array; contentType: string };

/** Uploaded cover images, one per company. */
export type CompanyCoverStorage = {
  /**
   * Stores a new cover file and resolves to its public URL. Older files
   * stay until `removeOthers`, so the URL on the row never points at nothing.
   */
  upload: (companyId: string, file: CompanyCoverFile) => Promise<string>;
  /** Removes the company's cover files other than the one at `keepUrl`. */
  removeOthers: (companyId: string, keepUrl: string) => Promise<void>;
  removeAllForCompany: (companyId: string) => Promise<void>;
};
