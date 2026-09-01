import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getStripe } from "@/lib/stripe";
import type Stripe from "stripe";

// Durable source of truth for the items payment flow — Checkout Session
// completion here is what actually flips an ItemPayment to PAID (and, for
// reward settlements, verifies the claim and marks the item RETURNED). The
// submitted page also checks the session directly for an instant UI
// confirmation, but this webhook is authoritative even if the browser tab
// closes before redirecting back.
export async function POST(req: NextRequest) {
  const signature = req.headers.get("stripe-signature");
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!signature || !webhookSecret) {
    return NextResponse.json({ error: "Webhook not configured." }, { status: 503 });
  }

  const rawBody = await req.text();
  const stripe = getStripe();

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
  } catch (err) {
    console.error("Stripe webhook signature verification failed", err);
    return NextResponse.json({ error: "Invalid signature." }, { status: 400 });
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;
    await handleCheckoutCompleted(session);
  }

  return NextResponse.json({ received: true });
}

async function handleCheckoutCompleted(session: Stripe.Checkout.Session) {
  const payment = await prisma.itemPayment.findUnique({
    where: { stripeCheckoutSessionId: session.id },
  });
  if (!payment || payment.status === "PAID") return; // unknown or already-processed session — idempotent no-op

  const paymentIntentId =
    typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id;

  await prisma.itemPayment.update({
    where: { id: payment.id },
    data: { status: "PAID", stripePaymentIntentId: paymentIntentId },
  });

  if (payment.kind === "REWARD_SETTLEMENT" && payment.itemClaimId) {
    const claim = await prisma.itemClaim.update({
      where: { id: payment.itemClaimId },
      data: { status: "VERIFIED", verifiedAt: new Date() },
    });
    await prisma.lostItem.update({ where: { id: claim.lostItemId }, data: { status: "RETURNED" } });
    await prisma.itemPayment.update({ where: { id: payment.id }, data: { finderPayoutStatus: "OWED" } });
  }
}
