export type CatalogCacheService = {
  /** Makes the next read of the companies catalog fetch fresh data. */
  expireCatalog: () => Promise<void>;
};
