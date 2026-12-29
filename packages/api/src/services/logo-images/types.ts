export type LogoImageService = {
  /**
   * The logo as a small, clean PNG with its main colour (`#rrggbb`, or
   * 'none'). Null when the file can't be read as an image.
   */
  prepare: (
    image: Uint8Array,
  ) => Promise<{ png: Uint8Array; brandColor: string } | null>;
};
