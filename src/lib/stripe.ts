import Stripe from "stripe";

let stripeClient: Stripe | null = null;

/** Lazily-initialized Stripe client — only ever used from route handlers/server code. */
export function getStripe(): Stripe {
  if (!stripeClient) {
    const key = process.env.STRIPE_SECRET_KEY;
    if (!key) throw new Error("STRIPE_SECRET_KEY is not configured.");
    stripeClient = new Stripe(key);
  }
  return stripeClient;
}

export class StripeCurrencyNotConfiguredError extends Error {}

/**
 * Stripe's supported checkout currencies don't reliably include NPR, and
 * which currency this account can even charge in depends on the country
 * chosen during Stripe onboarding. Rather than guess an exchange rate for
 * real money, both are required env vars — set STRIPE_CHARGE_CURRENCY
 * (e.g. "usd") and NPR_TO_STRIPE_CURRENCY_RATE (e.g. "0.0075" for an
 * NPR->USD rate) once onboarding is complete and the target currency is
 * known. All UI amounts stay in NPR; only the actual Stripe charge is
 * converted using this rate.
 */
export function nprToStripeAmount(nprAmount: number): { currency: string; unitAmount: number } {
  const currency = process.env.STRIPE_CHARGE_CURRENCY;
  const rateRaw = process.env.NPR_TO_STRIPE_CURRENCY_RATE;
  if (!currency || !rateRaw) {
    throw new StripeCurrencyNotConfiguredError(
      "Stripe charge currency isn't configured yet — set STRIPE_CHARGE_CURRENCY and NPR_TO_STRIPE_CURRENCY_RATE once Stripe onboarding determines a supported currency."
    );
  }
  const rate = Number(rateRaw);
  if (!Number.isFinite(rate) || rate <= 0) {
    throw new StripeCurrencyNotConfiguredError("NPR_TO_STRIPE_CURRENCY_RATE must be a positive number.");
  }
  // Smallest-unit conversion assumes a 2-decimal currency (true for USD,
  // EUR, INR, etc.) — revisit if the eventual currency is zero-decimal.
  return { currency, unitAmount: Math.round(nprAmount * rate * 100) };
}
