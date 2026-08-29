import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin-guard";
import { statusChangeSchema } from "@/lib/validation";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;

  const { id } = await params;
  const body = await req.json().catch(() => null);
  const parsed = statusChangeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid submission.", details: parsed.error.flatten() },
      { status: 400 }
    );
  }
  const { status, note, verifiedBy } = parsed.data;

  // Safety rule: Deceased can only be set through this explicit,
  // human-operated admin action, and only with a named verifier — AI
  // matching never sets this status directly, and it is never inferred
  // from an unmatched or stale record.
  if (status === "DECEASED" && !verifiedBy) {
    return NextResponse.json(
      { error: "Deceased status requires the name/role of the person verifying it." },
      { status: 400 }
    );
  }

  const person = await prisma.person.update({
    where: { id },
    data: {
      status,
      ...(status === "DECEASED"
        ? { deceasedVerifiedBy: verifiedBy, deceasedVerifiedAt: new Date() }
        : {}),
      statusEvents: {
        create: {
          status,
          note: note || (status === "DECEASED" ? `Verified by ${verifiedBy}` : undefined),
          actor: "admin",
        },
      },
    },
  });

  return NextResponse.json({ person });
}
