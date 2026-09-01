import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin-guard";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;

  const { id } = await params;
  const { action } = await req.json().catch(() => ({ action: null }));

  if (action !== "approve" && action !== "reject") {
    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  }

  const foundItemReport = await prisma.foundItemReport.update({
    where: { id },
    data: { moderationStatus: action === "approve" ? "APPROVED" : "REJECTED" },
  });

  return NextResponse.json({ foundItemReport });
}
