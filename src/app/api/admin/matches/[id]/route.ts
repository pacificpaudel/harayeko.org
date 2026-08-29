import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin-guard";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;

  const { id } = await params;
  const { action } = await req.json().catch(() => ({ action: null }));

  if (action !== "confirm" && action !== "reject") {
    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  }

  const suggestion = await prisma.matchSuggestion.findUnique({ where: { id } });
  if (!suggestion) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  if (action === "reject") {
    const updated = await prisma.matchSuggestion.update({
      where: { id },
      data: { status: "REJECTED", reviewedBy: "admin", reviewedAt: new Date() },
    });
    return NextResponse.json({ matchSuggestion: updated });
  }

  // Confirming a match is a human decision that moves the person to
  // "Found" — AI similarity is only ever a suggestion, never proof, and
  // this action never sets Deceased.
  const [updated] = await prisma.$transaction([
    prisma.matchSuggestion.update({
      where: { id },
      data: { status: "CONFIRMED", reviewedBy: "admin", reviewedAt: new Date() },
    }),
    prisma.person.update({
      where: { id: suggestion.personId },
      data: {
        status: "FOUND",
        statusEvents: {
          create: {
            status: "FOUND",
            note: `Confirmed via AI-suggested match review (${suggestion.similarity}% similarity), verified by admin.`,
            actor: "admin",
          },
        },
      },
    }),
    prisma.foundReport.update({
      where: { id: suggestion.foundReportId },
      data: { linkedPersonId: suggestion.personId },
    }),
  ]);

  return NextResponse.json({ matchSuggestion: updated });
}
