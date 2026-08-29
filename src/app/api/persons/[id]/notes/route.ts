import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { noteSchema } from "@/lib/validation";
import { verifyTurnstileToken } from "@/lib/captcha";
import { containsBlockedContent, looksLikeSpam, isRateLimited, getClientIp } from "@/lib/moderation";
import { storeImage, ImageValidationError } from "@/lib/storage";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ip = getClientIp(req.headers);

  if (isRateLimited(`add-note:${ip}`, 10, 10 * 60 * 1000)) {
    return NextResponse.json(
      { error: "Too many submissions. Please try again later." },
      { status: 429 }
    );
  }

  const person = await prisma.person.findUnique({ where: { id } });
  if (!person || person.moderationStatus !== "APPROVED") {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const formData = await req.formData();
  const captchaToken = formData.get("captchaToken") as string | null;
  const captchaOk = await verifyTurnstileToken(captchaToken, ip);
  if (!captchaOk) {
    return NextResponse.json({ error: "CAPTCHA verification failed." }, { status: 400 });
  }

  const parsed = noteSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid submission.", details: parsed.error.flatten() },
      { status: 400 }
    );
  }
  const { text } = parsed.data;

  const flagged = containsBlockedContent(text) || looksLikeSpam(text);

  let photoUrl: string | undefined;
  const photo = formData.get("photo");
  if (photo instanceof File && photo.size > 0) {
    try {
      photoUrl = await storeImage(photo);
    } catch (err) {
      if (err instanceof ImageValidationError) {
        return NextResponse.json({ error: err.message }, { status: 400 });
      }
      console.error("Note photo upload failed", err);
    }
  }

  const note = await prisma.note.create({
    data: {
      personId: id,
      text,
      photoUrl,
      submittedByIp: ip,
      moderationStatus: flagged ? "PENDING" : "APPROVED",
    },
  });

  return NextResponse.json(
    {
      note,
      message: flagged
        ? "Your note was submitted and is awaiting moderation."
        : "Note added.",
    },
    { status: 201 }
  );
}
