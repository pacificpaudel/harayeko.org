import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin-guard";
import { computeRewardSplit } from "@/lib/item-fees";

// Manual override for support cases (e.g. the reporter lost their private
// verification link). Force-verifying bypasses the Stripe reward checkout —
// if a reward is owed, it's recorded as PENDING/OWED for admin to collect
// and disburse manually, same as the normal off-platform finder payout.
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;

  const { id } = await params;
  const { action } = await req.json().catch(() => ({ action: null }));

  if (action !== "force-verify" && action !== "reject") {
    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  }

  const claim = await prisma.itemClaim.findUnique({
    where: { id },
    include: { lostItem: true },
  });
  if (!claim) {
    return NextResponse.json({ error: "Claim not found" }, { status: 404 });
  }

  if (action === "reject") {
    const updated = await prisma.itemClaim.update({
      where: { id },
      data: { status: "REJECTED" },
    });
    return NextResponse.json({ claim: updated });
  }

  const updated = await prisma.itemClaim.update({
    where: { id },
    data: { status: "VERIFIED", verifiedAt: new Date() },
  });
  await prisma.lostItem.update({ where: { id: claim.lostItemId }, data: { status: "RETURNED" } });

  if (claim.lostItem.rewardAmountNpr && claim.lostItem.rewardAmountNpr > 0) {
    const { platformFeeNpr, finderPayoutNpr } = computeRewardSplit(claim.lostItem.rewardAmountNpr);
    await prisma.itemPayment.create({
      data: {
        kind: "REWARD_SETTLEMENT",
        lostItemId: claim.lostItemId,
        itemClaimId: claim.id,
        amountNpr: claim.lostItem.rewardAmountNpr,
        platformFeeNpr,
        finderPayoutNpr,
        finderPayoutStatus: "OWED",
        status: "PENDING",
        stripeCheckoutSessionId: `admin-override-${claim.id}`,
      },
    });
  }

  return NextResponse.json({ claim: updated });
}
