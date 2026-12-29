import type { DbClient } from "../types";

/** Listed companies inside a paid placement at `now`, for the directory-wide cap. */
export const countPaidFeaturedCompanies = async (
  supabase: DbClient,
  now: Date,
): Promise<number> => {
  const { count, error } = await supabase
    .from("companies")
    .select("id", { count: "exact", head: true })
    .gt("featured_until", now.toISOString())
    .is("archived_at", null);

  if (error) throw error;

  return count ?? 0;
};

export const reserveCompanyFeaturedCheckout = async (
  supabase: DbClient,
  reservation: {
    id: string;
    companyId: string;
    provider: string;
    expiresAt: string;
    spotLimit: number;
  },
) => {
  const { data, error } = await supabase.rpc(
    "reserve_company_featured_checkout",
    {
      p_checkout_id: reservation.id,
      p_company_id: reservation.companyId,
      p_provider: reservation.provider,
      p_expires_at: reservation.expiresAt,
      p_spot_limit: reservation.spotLimit,
    },
  );

  if (error) throw error;
  return data;
};

export const releaseFeaturedCheckout = async (
  supabase: DbClient,
  id: string,
  provider: string,
) => {
  const { error } = await supabase
    .from("company_featured_checkouts")
    .delete()
    .eq("provider", provider)
    .eq("id", id);

  if (error) throw error;
};

export const getOverdueFeaturedCheckouts = async (
  supabase: DbClient,
  provider: string,
): Promise<string[]> => {
  const { data, error } = await supabase
    .from("company_featured_checkouts")
    .select("id")
    .eq("provider", provider)
    .lte("expires_at", new Date().toISOString())
    .order("expires_at", { ascending: false })
    .limit(10);

  if (error) throw error;
  return data.map(({ id }) => id);
};

export const applyCompanyFeaturedOrder = async (
  supabase: DbClient,
  input: {
    id: string;
    companyId: string;
    provider: string;
    status: string;
    placedAt: string;
    modifiedAt: string;
    days: number;
    customerId: string | null;
    purchasedBy: string | null;
    checkoutId?: string;
    reservationRequired?: boolean;
  },
) => {
  const { data, error } = await supabase
    .rpc("apply_company_featured_order", {
      p_order_id: input.id,
      p_company_id: input.companyId,
      p_provider: input.provider,
      p_status: input.status,
      p_placed_at: input.placedAt,
      p_modified_at: input.modifiedAt,
      p_days: input.days,
      p_reservation_required: input.reservationRequired ?? false,
      p_checkout_id: input.checkoutId,
      p_customer_id: input.customerId ?? undefined,
      p_purchased_by: input.purchasedBy ?? undefined,
    })
    .single();

  if (error) throw error;
  return data;
};
