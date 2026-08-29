import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isAdminAuthenticated } from "@/lib/auth";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const isAdmin = await isAdminAuthenticated();

  const person = await prisma.person.findUnique({
    where: { id },
    include: {
      notes: {
        where: isAdmin ? undefined : { moderationStatus: "APPROVED" },
        orderBy: { createdAt: "asc" },
      },
      statusEvents: { orderBy: { createdAt: "asc" } },
    },
  });

  if (!person || (!isAdmin && person.moderationStatus !== "APPROVED")) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  // Never expose contact/authority info or raw face descriptors on the
  // public detail page.
  const { contactInfo, faceDescriptor, submittedByIp, ...publicPerson } = person;
  void contactInfo;
  void faceDescriptor;
  void submittedByIp;

  return NextResponse.json({
    person: isAdmin ? person : publicPerson,
  });
}
