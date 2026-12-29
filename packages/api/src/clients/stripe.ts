import Stripe from "stripe";

let client: Stripe | undefined;

export const getStripeClient = (): Stripe => {
  if (client) return client;
  const apiKey = process.env.STRIPE_SECRET_KEY;
  if (!apiKey)
    throw new Error("Missing STRIPE_SECRET_KEY environment variable.");
  client = new Stripe(apiKey);
  return client;
};
