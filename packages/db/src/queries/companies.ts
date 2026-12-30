import type { DbClient, Tables, TablesInsert } from "../types";

/**
 * What the site renders from: `buildCompaniesCatalog` maps these.
 * `is_claimed`: the company has an owner in `company_members`.
 * `featured_until`: end of its paid "Featured" placement, if any.
 */
export type CompanyRow = Pick<
  Tables<"companies">,
  | "slug"
  | "name"
  | "description"
  | "website_url"
  | "careers_url"
  | "github_url"
  | "instagram_url"
  | "facebook_url"
  | "categories"
  | "locations"
  | "logo_url"
  | "cover_url"
  | "brand_color"
  | "is_featured"
  | "featured_until"
  | "updated_at"
  | "created_at"
> & { is_claimed: boolean };

const COMPANY_ROW_COLUMNS =
  "slug, name, description, website_url, careers_url, github_url, instagram_url, facebook_url, categories, locations, logo_url, cover_url, brand_color, is_featured, featured_until, updated_at, created_at, company_members(role)";

const hasOwner = (members: { role: string }[]) =>
  members.some((member) => member.role === "owner");

/** Listed (non-archived) companies; `buildCompaniesCatalog` orders them. */
export const getListedCompanyRows = async (
  supabase: DbClient,
): Promise<CompanyRow[]> => {
  const { data, error } = await supabase
    .from("companies")
    .select(COMPANY_ROW_COLUMNS)
    .is("archived_at", null);

  if (error) throw error;

  return data.map(({ company_members, ...row }) => ({
    ...row,
    is_claimed: hasOwner(company_members),
  }));
};

/**
 * Listed companies featured at `now`: hand-picked, or inside a paid
 * placement. Name order.
 */
export const getListedFeaturedCompanies = async (
  supabase: DbClient,
  now: Date,
): Promise<{ slug: string; name: string }[]> => {
  const { data, error } = await supabase
    .from("companies")
    .select("slug, name")
    .is("archived_at", null)
    .or(`is_featured.eq.true,featured_until.gt.${now.toISOString()}`)
    .order("name", { ascending: true });

  if (error) throw error;

  return data;
};

/**
 * Listed companies first added after `since`, oldest first. `created_at` is
 * set once on insert, so archived-then-restored companies are not "new".
 */
export const getListedCompaniesCreatedAfter = async (
  supabase: DbClient,
  since: string,
): Promise<
  {
    slug: string;
    name: string;
    categories: string[];
    locations: string[];
    logo_url: string | null;
  }[]
> => {
  const { data, error } = await supabase
    .from("companies")
    .select("slug, name, categories, locations, logo_url")
    .is("archived_at", null)
    .gt("created_at", since)
    .order("created_at", { ascending: true });

  if (error) throw error;

  return data;
};

/** Identity, website and status of every company, for domain checks. */
export type CompanyWebsite = Pick<
  Tables<"companies">,
  "id" | "slug" | "name" | "website_url" | "archived_at" | "source"
>;

/** Every company row (archived and any source): a few hundred, read whole. */
export const getAllCompanyWebsites = async (
  supabase: DbClient,
): Promise<CompanyWebsite[]> => {
  const { data, error } = await supabase
    .from("companies")
    .select("id, slug, name, website_url, archived_at, source");

  if (error) throw error;

  return data;
};

/** What a member edits, plus what the editor page shows read-only. */
export type EditableCompany = Pick<
  Tables<"companies">,
  | "id"
  | "slug"
  | "name"
  | "website_url"
  | "description"
  | "careers_url"
  | "github_url"
  | "instagram_url"
  | "facebook_url"
  | "categories"
  | "locations"
  | "logo_url"
  | "cover_url"
  | "brand_color"
  | "is_featured"
  | "featured_until"
  | "updated_at"
>;

const EDITABLE_COMPANY_COLUMNS =
  "id, slug, name, website_url, description, careers_url, github_url, instagram_url, facebook_url, categories, locations, logo_url, cover_url, brand_color, is_featured, featured_until, updated_at";

/** A listed company by slug; null when missing or archived. */
export const getListedCompanyBySlug = async (
  supabase: DbClient,
  slug: string,
): Promise<EditableCompany | null> => {
  const { data, error } = await supabase
    .from("companies")
    .select(EDITABLE_COMPANY_COLUMNS)
    .eq("slug", slug)
    .is("archived_at", null)
    .maybeSingle();

  if (error) throw error;

  return data;
};

/** A listed company by id; null when missing or archived. */
export const getListedCompanyById = async (
  supabase: DbClient,
  id: string,
): Promise<EditableCompany | null> => {
  const { data, error } = await supabase
    .from("companies")
    .select(EDITABLE_COMPANY_COLUMNS)
    .eq("id", id)
    .is("archived_at", null)
    .maybeSingle();

  if (error) throw error;

  return data;
};

/** The listing fields a member may change. Never name, website or slug. */
export type CompanyListingPatch = Partial<
  Pick<
    Tables<"companies">,
    | "description"
    | "website_url"
    | "careers_url"
    | "github_url"
    | "instagram_url"
    | "facebook_url"
    | "categories"
    | "locations"
    | "logo_url"
    | "cover_url"
  >
>;

export const updateCompanyListing = async (
  supabase: DbClient,
  {
    id,
    patch,
    updatedBy,
  }: {
    id: string;
    patch: CompanyListingPatch;
    updatedBy: string;
  },
): Promise<EditableCompany> => {
  const { data, error } = await supabase
    .from("companies")
    .update({ ...patch, updated_by: updatedBy })
    .eq("id", id)
    .is("archived_at", null)
    .select(EDITABLE_COMPANY_COLUMNS)
    .single();

  if (error) throw error;

  return data;
};

/**
 * Brings back an archived company with fresh details from an approved
 * submission. Keeps its `id`, `slug`, `source` and `created_at`.
 */
export const restoreArchivedCompany = async (
  supabase: DbClient,
  id: string,
  fields: Pick<
    Tables<"companies">,
    | "name"
    | "description"
    | "website_url"
    | "careers_url"
    | "github_url"
    | "categories"
    | "locations"
    | "source"
  > & { logo_url?: string | null },
): Promise<void> => {
  const { error } = await supabase
    .from("companies")
    .update({ ...fields, archived_at: null })
    .eq("id", id)
    .not("archived_at", "is", null);

  if (error) throw error;
};

/** Inserts and returns the new row's id and slug. */
export const insertCompanyReturningId = async (
  supabase: DbClient,
  company: TablesInsert<"companies">,
): Promise<{ id: string; slug: string }> => {
  const { data, error } = await supabase
    .from("companies")
    .insert(company)
    .select("id, slug")
    .single();

  if (error) throw error;

  return data;
};

/**
 * Listed companies without a logo, added after `since`. Leaves out those a
 * member has edited: they may have removed the logo on purpose.
 */
export const getListedCompaniesWithoutLogo = async (
  supabase: DbClient,
  since: string,
): Promise<{ id: string; slug: string; website_url: string }[]> => {
  const { data, error } = await supabase
    .from("companies")
    .select("id, slug, website_url")
    .is("archived_at", null)
    .is("logo_url", null)
    .is("updated_by", null)
    .gt("created_at", since)
    .order("slug");

  if (error) throw error;

  return data;
};

/** Stores a logo found later; never replaces one set in the meantime. */
export const setMissingCompanyLogo = async (
  supabase: DbClient,
  { id, logoUrl }: { id: string; logoUrl: string },
): Promise<void> => {
  const { error } = await supabase
    .from("companies")
    .update({ logo_url: logoUrl })
    .eq("id", id)
    .is("logo_url", null);

  if (error) throw error;
};

/** Listed companies with a logo whose brand colour is still unknown. */
export const getCompaniesForBrandColor = async (
  supabase: DbClient,
  { limit }: { limit: number },
): Promise<{ id: string; slug: string; logo_url: string }[]> => {
  const { data, error } = await supabase
    .from("companies")
    .select("id, slug, logo_url")
    .is("archived_at", null)
    .not("logo_url", "is", null)
    .is("brand_color", null)
    .order("slug")
    .limit(limit);

  if (error) throw error;

  return data.flatMap((row) =>
    row.logo_url
      ? [{ id: row.id, slug: row.slug, logo_url: row.logo_url }]
      : [],
  );
};

/**
 * A `#rrggbb` colour, or 'none' when the logo has no usable colour. Stored
 * only while the company still has the logo it was worked out from
 * (`logoUrl`): a logo replaced in the meantime keeps no colour, and the next
 * run works it out from the new one.
 */
export const setCompanyBrandColor = async (
  supabase: DbClient,
  {
    id,
    logoUrl,
    brandColor,
  }: { id: string; logoUrl: string; brandColor: string },
) => {
  const { error } = await supabase
    .from("companies")
    .update({ brand_color: brandColor })
    .eq("id", id)
    .eq("logo_url", logoUrl);

  if (error) throw error;
};

export type CompanyPlacementEnding = {
  id: string;
  slug: string;
  name: string;
  featured_until: string;
};

/**
 * Listed companies whose paid placement ends after `from` and by `until`,
 * and whose owner has not been reminded about that end date yet. Hand-picked
 * (`is_featured`) companies are left out: nothing ends for them.
 */
export const getCompaniesWithPlacementEnding = async (
  supabase: DbClient,
  { from, until }: { from: Date; until: Date },
): Promise<CompanyPlacementEnding[]> => {
  const { data, error } = await supabase
    .from("companies")
    .select("id, slug, name, featured_until, featured_reminder_for")
    .is("archived_at", null)
    .eq("is_featured", false)
    .gt("featured_until", from.toISOString())
    .lte("featured_until", until.toISOString())
    .order("featured_until");

  if (error) throw error;

  return data.flatMap((row) =>
    row.featured_until &&
    (!row.featured_reminder_for ||
      Date.parse(row.featured_reminder_for) !== Date.parse(row.featured_until))
      ? [
          {
            id: row.id,
            slug: row.slug,
            name: row.name,
            featured_until: row.featured_until,
          },
        ]
      : [],
  );
};

/** Records that the owner was reminded about this end date. */
export const setFeaturedReminderFor = async (
  supabase: DbClient,
  id: string,
  featuredUntil: string,
) => {
  const { error } = await supabase
    .from("companies")
    .update({ featured_reminder_for: featuredUntil })
    .eq("id", id);

  if (error) throw error;
};
