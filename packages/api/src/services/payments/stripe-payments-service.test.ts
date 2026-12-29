import Stripe from "stripe";
import { describe, expect, it, vi } from "vitest";
import { createStripePaymentsService } from "./stripe-payments-service";

const stripe = new Stripe("sk_test_featured_test");
const checkoutCreate = vi.fn();
const checkoutList = vi.fn();
const priceRetrieve = vi.fn();
const refundList = vi.fn();
vi.spyOn(stripe.prices, "retrieve").mockImplementation(priceRetrieve);
vi.spyOn(stripe.checkout.sessions, "create").mockImplementation(checkoutCreate);
vi.spyOn(stripe.checkout.sessions, "list").mockImplementation(checkoutList);
vi.spyOn(stripe.refunds, "list").mockImplementation(refundList);

const secret = "whsec_featured_test";
const createService = (liveMode = false, getStripeClient = () => stripe) =>
  createStripePaymentsService({
    getStripeClient,
    liveMode,
    webhookKey: secret,
    featuredPriceId: "price_month",
    featured90DaysPriceId: "price_quarter",
  });

const session = {
  id: "cs_test_featured",
  created: 1_798_200_000,
  payment_status: "paid",
  metadata: {
    company_id: "company",
    featured_reservation: "required",
    featured_days: "90",
  },
};

const webhook = (type: string, object: unknown) => {
  const timestamp = Math.floor(Date.now() / 1000);
  const body = JSON.stringify({
    type,
    created: timestamp,
    livemode: false,
    data: { object },
  });
  const signature = stripe.webhooks.generateTestHeaderString({
    payload: body,
    secret,
    timestamp,
  });
  return { body, headers: { "stripe-signature": signature } };
};

describe("Stripe Featured payments", () => {
  it("only requests the client for operations that need Stripe", async () => {
    const getStripeClient = vi.fn(() => stripe);
    const service = createService(false, getStripeClient);
    await service.parseWebhook("{}", {});
    expect(getStripeClient).not.toHaveBeenCalled();

    const event = webhook("checkout.session.completed", session);
    await service.parseWebhook(event.body, event.headers);
    expect(getStripeClient).toHaveBeenCalledTimes(1);

    priceRetrieve.mockResolvedValueOnce({ active: false });
    await service.getFeaturedOffer(30);
    expect(getStripeClient).toHaveBeenCalledTimes(2);
  });

  it("uses the configured one-time price and enables Managed Payments", async () => {
    priceRetrieve.mockResolvedValue({
      active: true,
      type: "one_time",
      unit_amount: 12495,
      currency: "eur",
      product: { active: true },
    });
    checkoutCreate.mockResolvedValue({
      id: session.id,
      url: "https://checkout.stripe.com/test",
      expires_at: session.created + 1860,
    });
    await createService().createFeaturedCheckout({
      companyId: "company",
      days: 90,
      userId: null,
      customerEmail: null,
      successUrl: "https://example.com/success",
      returnUrl: "https://example.com",
    });
    expect(checkoutCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        mode: "payment",
        managed_payments: { enabled: true },
        line_items: [{ price: "price_quarter", quantity: 1 }],
        metadata: session.metadata,
      }),
    );
  });

  it("ignores signed sandbox events in live mode", async () => {
    const event = webhook("checkout.session.completed", session);
    expect(
      await createService(true).parseWebhook(event.body, event.headers),
    ).toMatchObject({
      kind: "ignored",
    });
  });

  it("requires a valid signature and waits for payment to settle", async () => {
    const service = createService();
    const pending = webhook("checkout.session.completed", {
      ...session,
      payment_status: "unpaid",
    });
    expect(await service.parseWebhook(pending.body, {})).toEqual({
      kind: "invalid",
    });
    expect(
      await service.parseWebhook(pending.body, pending.headers),
    ).toMatchObject({
      kind: "ignored",
    });

    const paid = webhook("checkout.session.async_payment_succeeded", session);
    expect(await service.parseWebhook(paid.body, paid.headers)).toMatchObject({
      kind: "order",
      order: { id: session.id, provider: "stripe", days: 90, status: "paid" },
    });
  });

  it("removes the placement only after the full refund has settled", async () => {
    const service = createService();
    const event = webhook("charge.refunded", {
      id: "ch_featured",
      amount_captured: 12495,
      refunded: true,
      payment_intent: "pi_featured",
    });
    const first = { status: "succeeded", amount: 4900 };
    refundList.mockReturnValueOnce([
      first,
      { status: "pending", amount: 7595 },
    ]);
    expect(await service.parseWebhook(event.body, event.headers)).toMatchObject(
      {
        kind: "ignored",
      },
    );

    refundList.mockReturnValueOnce([
      first,
      { status: "succeeded", amount: 7595 },
    ]);
    checkoutList.mockResolvedValueOnce({ data: [session] });
    expect(await service.parseWebhook(event.body, event.headers)).toMatchObject(
      {
        kind: "order",
        order: { id: session.id, status: "refunded" },
      },
    );
  });
});
