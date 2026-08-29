import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin-guard";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;

  const { id } = await params;
  const { action } = await req.json().catch(() => ({ action: null }));
  if (action !== "resolve" && action !== "dismiss") {
    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  }

  const flag = await prisma.flag.update({
    where: { id },
    data: { status: action === "resolve" ? "RESOLVED" : "DISMISSED" },
  });

  return NextResponse.json({ flag });
}
