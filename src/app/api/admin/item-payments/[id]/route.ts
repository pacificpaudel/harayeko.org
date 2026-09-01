import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin-guard";

// Marks a finder's 90% reward share as paid once sent manually (cash,
// eSewa, bank transfer) — Stripe can't pay out to Nepal-based accounts, so
// this is bookkeeping only, not a real disbursement trigger.
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;

  const { id } = await params;
  const { action } = await req.json().catch(() => ({ action: null }));

  if (action !== "mark-finder-paid") {
    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  }

  const payment = await prisma.itemPayment.update({
    where: { id },
    data: { finderPayoutStatus: "PAID" },
  });

  return NextResponse.json({ payment });
}
