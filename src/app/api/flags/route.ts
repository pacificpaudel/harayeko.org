import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { flagSchema } from "@/lib/validation";
import { isRateLimited, getClientIp } from "@/lib/moderation";

export async function POST(req: NextRequest) {
  const ip = getClientIp(req.headers);

  if (isRateLimited(`flag:${ip}`, 10, 10 * 60 * 1000)) {
    return NextResponse.json(
      { error: "Too many reports. Please try again later." },
      { status: 429 }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = flagSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid submission.", details: parsed.error.flatten() },
      { status: 400 }
    );
  }
  const data = parsed.data;

  if (data.targetType === "PERSON" && !data.personId) {
    return NextResponse.json({ error: "Missing personId" }, { status: 400 });
  }
  if (data.targetType === "NOTE" && !data.noteId) {
    return NextResponse.json({ error: "Missing noteId" }, { status: 400 });
  }

  const flag = await prisma.flag.create({
    data: {
      targetType: data.targetType,
      personId: data.targetType === "PERSON" ? data.personId : undefined,
      noteId: data.targetType === "NOTE" ? data.noteId : undefined,
      reason: data.reason,
      submittedByIp: ip,
    },
  });

  return NextResponse.json({ id: flag.id, message: "Thank you — this has been sent for review." }, { status: 201 });
}
