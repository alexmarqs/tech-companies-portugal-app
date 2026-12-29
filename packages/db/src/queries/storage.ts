import type { DbClient } from "../types";

/** Public bucket, one folder per user id. */
export const AVATARS_BUCKET = "avatars";

/**
 * Uploads the user's avatar, replacing the previous one, and returns its
 * public URL. Storage RLS limits users to their own folder.
 */
export const uploadAvatarFile = async (
  supabase: DbClient,
  userId: string,
  file: File,
): Promise<string> => {
  // From the MIME type, not the file name: names can lack an extension or hold
  // spaces, which the API's avatar URL check rejects.
  const fileExt = file.type.split("/")[1]?.replace(/\W/g, "") || "img";
  const filePath = `${userId}/avatar.${fileExt}`;
  const bucket = supabase.storage.from(AVATARS_BUCKET);

  // not adding cache control because we want to update the avatar immediately
  const { error } = await bucket.upload(filePath, file, {
    upsert: true,
    contentType: file.type,
  });
  if (error) throw error;

  return bucket.getPublicUrl(filePath).data.publicUrl;
};

/** Public bucket: `<slug>.png` from Logo.dev, `members/<id>.png` uploaded. */
export const COMPANY_LOGOS_BUCKET = "company-logos";

/**
 * Uploads a company's PNG logo, replacing the previous one, and returns its
 * public URL. Cached for a year, so callers version the URL they store.
 */
export const uploadCompanyLogoFile = async (
  supabase: DbClient,
  slug: string,
  image: Uint8Array,
): Promise<string> => {
  const filePath = `${slug}.png`;
  const bucket = supabase.storage.from(COMPANY_LOGOS_BUCKET);

  const { error } = await bucket.upload(filePath, image, {
    contentType: "image/png",
    upsert: true,
    cacheControl: "31536000, immutable",
  });
  if (error) throw error;

  return bucket.getPublicUrl(filePath).data.publicUrl;
};

// Apart from the Logo.dev file, which later lookups may still point at.
const memberLogoPath = (companyId: string) => `members/${companyId}.png`;

/**
 * Stores the logo a member uploaded, replacing their previous one, and returns
 * its public URL. The file is cached for a year, so every upload gets a new
 * `?v=`.
 */
export const uploadMemberLogoFile = async (
  supabase: DbClient,
  companyId: string,
  png: Uint8Array,
): Promise<string> => {
  const bucket = supabase.storage.from(COMPANY_LOGOS_BUCKET);
  const path = memberLogoPath(companyId);

  const { error } = await bucket.upload(path, png, {
    contentType: "image/png",
    upsert: true,
    cacheControl: "31536000, immutable",
  });
  if (error) throw error;

  return `${bucket.getPublicUrl(path).data.publicUrl}?v=${Date.now()}`;
};

/** Fine when there is no such file. */
export const removeMemberLogoFile = async (
  supabase: DbClient,
  companyId: string,
) => {
  const { error } = await supabase.storage
    .from(COMPANY_LOGOS_BUCKET)
    .remove([memberLogoPath(companyId)]);
  if (error) throw error;
};

/** Removes every file in the user's avatar folder. */
export const removeUserAvatars = async (supabase: DbClient, userId: string) => {
  const bucket = supabase.storage.from(AVATARS_BUCKET);

  const { data: files, error } = await bucket.list(userId);
  if (error) throw error;
  if (!files?.length) return;

  const { error: removeError } = await bucket.remove(
    files.map((file) => `${userId}/${file.name}`),
  );
  if (removeError) throw removeError;
};

/** Public bucket, one folder per company id. */
export const COMPANY_COVERS_BUCKET = "company-covers";

/**
 * Uploads a company's cover image and returns its public URL. Each upload
 * gets a new name (cached for a year). The older covers stay until the
 * caller has stored the new URL: see `removeCompanyCoverFiles`.
 */
export const uploadCompanyCoverFile = async (
  supabase: DbClient,
  companyId: string,
  { image, contentType }: { image: Uint8Array; contentType: string },
): Promise<string> => {
  const bucket = supabase.storage.from(COMPANY_COVERS_BUCKET);
  const extension = contentType.split("/")[1]?.replace(/\W/g, "") || "img";
  const fileName = `cover-${Date.now()}.${extension}`;

  const { error } = await bucket.upload(`${companyId}/${fileName}`, image, {
    contentType,
    cacheControl: "31536000, immutable",
  });
  if (error) throw error;

  return bucket.getPublicUrl(`${companyId}/${fileName}`).data.publicUrl;
};

/**
 * Removes the cover files the company has: all of them, or all but the one
 * behind `keepUrl` (the cover just stored on its row).
 */
export const removeCompanyCoverFiles = async (
  supabase: DbClient,
  companyId: string,
  { keepUrl }: { keepUrl?: string } = {},
) => {
  const bucket = supabase.storage.from(COMPANY_COVERS_BUCKET);

  const { data: files, error } = await bucket.list(companyId);
  if (error) throw error;

  const paths = (files ?? [])
    .map((file) => `${companyId}/${file.name}`)
    .filter((path) => bucket.getPublicUrl(path).data.publicUrl !== keepUrl);
  if (paths.length === 0) return;

  const { error: removeError } = await bucket.remove(paths);
  if (removeError) throw removeError;
};
