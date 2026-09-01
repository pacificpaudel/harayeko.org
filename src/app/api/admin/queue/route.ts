import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin-guard";

export async function GET() {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;

  const [
    pendingPersons,
    pendingFoundReports,
    pendingMatches,
    openFlags,
    pendingNotes,
    allPersons,
    pendingLostItems,
    pendingFoundItemReports,
    pendingItemClaims,
    payoutsOwed,
  ] = await Promise.all([
      prisma.person.findMany({
        where: { moderationStatus: "PENDING" },
        orderBy: { createdAt: "asc" },
      }),
      prisma.foundReport.findMany({
        where: { moderationStatus: "PENDING" },
        orderBy: { createdAt: "asc" },
        include: {
          matchSuggestions: { include: { person: true } },
          linkedPerson: true,
        },
      }),
      prisma.matchSuggestion.findMany({
        where: { status: "PENDING_REVIEW" },
        orderBy: { similarity: "desc" },
        include: { person: true, foundReport: true },
      }),
      prisma.flag.findMany({
        where: { status: "OPEN" },
        orderBy: { createdAt: "asc" },
        include: { person: true, note: true },
      }),
      prisma.note.findMany({
        where: { moderationStatus: "PENDING" },
        orderBy: { createdAt: "asc" },
        include: { person: { select: { fullName: true } } },
      }),
      prisma.person.findMany({
        where: { moderationStatus: "APPROVED" },
        orderBy: { updatedAt: "desc" },
        select: {
          id: true,
          fullName: true,
          status: true,
          photoUrl: true,
          lastKnownLocation: true,
          createdAt: true,
          updatedAt: true,
        },
      }),
      prisma.lostItem.findMany({
        where: { moderationStatus: "PENDING" },
        orderBy: { createdAt: "asc" },
        include: { payments: { where: { kind: "REPORT_FEE" } } },
      }),
      prisma.foundItemReport.findMany({
        where: { moderationStatus: "PENDING" },
        orderBy: { createdAt: "asc" },
        include: { linkedLostItem: true },
      }),
      prisma.itemClaim.findMany({
        where: { status: "PENDING_VERIFICATION" },
        orderBy: { createdAt: "asc" },
        include: { lostItem: true, foundReport: true },
      }),
      prisma.itemPayment.findMany({
        where: { kind: "REWARD_SETTLEMENT", status: "PAID", finderPayoutStatus: "OWED" },
        orderBy: { createdAt: "asc" },
        include: { lostItem: true, itemClaim: { include: { foundReport: true } } },
      }),
    ]);

  return NextResponse.json({
    pendingPersons,
    pendingFoundReports,
    pendingMatches,
    openFlags,
    pendingNotes,
    allPersons,
    pendingLostItems,
    pendingFoundItemReports,
    pendingItemClaims,
    payoutsOwed,
  });
}
