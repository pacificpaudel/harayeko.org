import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { foundReportSchema } from "@/lib/validation";
import { verifyTurnstileToken } from "@/lib/captcha";
import { containsBlockedContent, looksLikeSpam, isRateLimited, getClientIp } from "@/lib/moderation";
import { storeImage, ImageValidationError } from "@/lib/storage";
import {
  extractFaceDescriptor,
  descriptorSimilarity,
  NoFaceDetectedError,
  MATCH_SUGGESTION_THRESHOLD,
} from "@/lib/face-matching";
import { Prisma } from "@/generated/prisma/client";

export async function POST(req: NextRequest) {
  const ip = getClientIp(req.headers);

  if (isRateLimited(`create-found-report:${ip}`, 5, 10 * 60 * 1000)) {
    return NextResponse.json(
      { error: "Too many submissions. Please try again later." },
      { status: 429 }
    );
  }

  const formData = await req.formData();
  const captchaToken = formData.get("captchaToken") as string | null;
  const captchaOk = await verifyTurnstileToken(captchaToken, ip);
  if (!captchaOk) {
    return NextResponse.json({ error: "CAPTCHA verification failed." }, { status: 400 });
  }

  const parsed = foundReportSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid submission.", details: parsed.error.flatten() },
      { status: 400 }
    );
  }
  const data = parsed.data;

  const combinedText = [data.description, data.notes].filter(Boolean).join(" ");
  if (containsBlockedContent(combinedText)) {
    return NextResponse.json(
      { error: "Submission contains content that isn't allowed." },
      { status: 400 }
    );
  }
  if (looksLikeSpam(combinedText)) {
    return NextResponse.json(
      { error: "Submission looks like spam. Please revise and resubmit." },
      { status: 400 }
    );
  }

  const photo = formData.get("photo");
  if (!(photo instanceof File) || photo.size === 0) {
    return NextResponse.json({ error: "A photo is required for a found-person report." }, { status: 400 });
  }

  let photoUrl: string;
  try {
    photoUrl = await storeImage(photo);
  } catch (err) {
    if (err instanceof ImageValidationError) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    throw err;
  }

  let faceDescriptor: number[] | undefined;
  let noFaceDetected = false;
  try {
    const buffer = Buffer.from(await photo.arrayBuffer());
    faceDescriptor = await extractFaceDescriptor(buffer);
  } catch (err) {
    if (err instanceof NoFaceDetectedError) {
      noFaceDetected = true;
    } else {
      console.error("Face extraction failed", err);
    }
  }

  const foundReport = await prisma.foundReport.create({
    data: {
      photoUrl,
      faceDescriptor: (faceDescriptor as unknown as Prisma.InputJsonValue) ?? undefined,
      approxAge: data.approxAge,
      gender: data.gender,
      personCondition: data.personCondition,
      approxLocation: data.approxLocation,
      foundAt: data.foundAt ? new Date(data.foundAt) : undefined,
      description: data.description,
      notes: data.notes,
      contactInfo: data.contactInfo,
      linkedPersonId: data.linkedPersonId || undefined,
      submittedByIp: ip,
      moderationStatus: "PENDING",
    },
  });

  let matches: { personId: string; fullName: string; photoUrl: string | null; similarity: number }[] = [];

  if (faceDescriptor) {
    const candidates = await prisma.person.findMany({
      where: {
        moderationStatus: "APPROVED",
        status: "MISSING",
        faceDescriptor: { not: Prisma.DbNull },
      },
      select: { id: true, fullName: true, photoUrl: true, faceDescriptor: true },
    });

    const scored = candidates
      .map((c) => ({
        personId: c.id,
        fullName: c.fullName,
        photoUrl: c.photoUrl,
        similarity: descriptorSimilarity(faceDescriptor!, c.faceDescriptor as unknown as number[]),
      }))
      .filter((c) => c.similarity >= MATCH_SUGGESTION_THRESHOLD)
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, 5);

    if (scored.length > 0) {
      await prisma.matchSuggestion.createMany({
        data: scored.map((s) => ({
          foundReportId: foundReport.id,
          personId: s.personId,
          similarity: s.similarity,
        })),
      });
    }

    matches = scored;
  }

  return NextResponse.json(
    {
      id: foundReport.id,
      message: "Report submitted for review.",
      noFaceDetected,
      matches,
    },
    { status: 201 }
  );
}
