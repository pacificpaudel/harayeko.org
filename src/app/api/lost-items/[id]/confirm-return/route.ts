import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { confirmReturnSchema } from "@/lib/validation";
import { isRateLimited, getClientIp } from "@/lib/moderation";
import { getStripe, nprToStripeAmount, StripeCurrencyNotConfiguredError } from "@/lib/stripe";
import { computeRewardSplit } from "@/lib/item-fees";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const ip = getClientIp(req.headers);
  if (isRateLimited(`confirm-return:${ip}`, 20, 10 * 60 * 1000)) {
    return NextResponse.json({ error: "Too many requests. Please try again later." }, { status: 429 });
  }

  const { id } = await params;
  const parsed = confirmReturnSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const { token, claimId } = parsed.data;

  const lostItem = await prisma.lostItem.findUnique({ where: { id } });
  // Deliberately generic error for both "not found" and "wrong token" —
  // never reveal which one it was, since that would leak whether an item
  // id exists.
  if (!lostItem || lostItem.verificationToken !== token) {
    return NextResponse.json({ error: "Invalid or expired link." }, { status: 403 });
  }

  if (lostItem.status !== "LOST") {
    return NextResponse.json({ error: "This item has already been marked returned." }, { status: 400 });
  }

  const claim = await prisma.itemClaim.findUnique({ where: { id: claimId } });
  if (!claim || claim.lostItemId !== lostItem.id || claim.status !== "PENDING_VERIFICATION") {
    return NextResponse.json({ error: "This claim is no longer available to confirm." }, { status: 400 });
  }

  if (!lostItem.rewardAmountNpr || lostItem.rewardAmountNpr <= 0) {
    await prisma.itemClaim.update({
      where: { id: claim.id },
      data: { status: "VERIFIED", verifiedAt: new Date() },
    });
    await prisma.lostItem.update({ where: { id: lostItem.id }, data: { status: "RETURNED" } });
    return NextResponse.json({ verified: true, rewardAmountNpr: 0 });
  }

  let stripeAmount: { currency: string; unitAmount: number };
  try {
    stripeAmount = nprToStripeAmount(lostItem.rewardAmountNpr);
  } catch (err) {
    if (err instanceof StripeCurrencyNotConfiguredError) {
      return NextResponse.json({ error: "Payments aren't set up yet. Please try again later." }, { status: 503 });
    }
    throw err;
  }

  const { platformFeeNpr, finderPayoutNpr } = computeRewardSplit(lostItem.rewardAmountNpr);

  const origin = req.nextUrl.origin;
  const stripe = getStripe();
  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    line_items: [
      {
        price_data: {
          currency: stripeAmount.currency,
          product_data: {
            name: `Reward for returned item — ${lostItem.itemName}`,
            description: `harayeko.org keeps 10% (Rs ${platformFeeNpr}); the finder receives Rs ${finderPayoutNpr}.`,
          },
          unit_amount: stripeAmount.unitAmount,
        },
        quantity: 1,
      },
    ],
    success_url: `${origin}/lost-and-found/${lostItem.id}/manage?token=${token}&paid=1`,
    cancel_url: `${origin}/lost-and-found/${lostItem.id}/manage?token=${token}`,
    metadata: { lostItemId: lostItem.id, claimId: claim.id, kind: "REWARD_SETTLEMENT" },
  });

  await prisma.itemPayment.create({
    data: {
      kind: "REWARD_SETTLEMENT",
      lostItemId: lostItem.id,
      itemClaimId: claim.id,
      amountNpr: lostItem.rewardAmountNpr,
      platformFeeNpr,
      finderPayoutNpr,
      status: "PENDING",
      stripeCheckoutSessionId: session.id,
    },
  });

  return NextResponse.json({ checkoutUrl: session.url });
}
