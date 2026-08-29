import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { missingPersonSchema } from "@/lib/validation";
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

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q")?.trim();
  const status = searchParams.get("status");
  const location = searchParams.get("location")?.trim();
  const age = searchParams.get("age");

  const where: Prisma.PersonWhereInput = {
    moderationStatus: "APPROVED",
  };

  if (status && ["MISSING", "FOUND", "DECEASED"].includes(status)) {
    where.status = status as "MISSING" | "FOUND" | "DECEASED";
  }

  if (q) {
    where.OR = [
      { fullName: { contains: q, mode: "insensitive" } },
      { lastKnownLocation: { contains: q, mode: "insensitive" } },
      { description: { contains: q, mode: "insensitive" } },
    ];
  }

  if (location) {
    where.lastKnownLocation = { contains: location, mode: "insensitive" };
  }

  if (age) {
    const ageNum = Number(age);
    if (!Number.isNaN(ageNum)) where.age = ageNum;
  }

  const persons = await prisma.person.findMany({
    where,
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      fullName: true,
      age: true,
      photoUrl: true,
      lastKnownLocation: true,
      lastSeenDate: true,
      description: true,
      status: true,
      isDemo: true,
      createdAt: true,
    },
  });

  return NextResponse.json({ persons });
}

export async function POST(req: NextRequest) {
  const ip = getClientIp(req.headers);

  if (isRateLimited(`create-person:${ip}`, 5, 10 * 60 * 1000)) {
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

  const raw = Object.fromEntries(formData.entries());
  const parsed = missingPersonSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid submission.", details: parsed.error.flatten() },
      { status: 400 }
    );
  }
  const data = parsed.data;

  const combinedText = [data.description, data.additionalInfo].filter(Boolean).join(" ");
  if (containsBlockedContent(combinedText) || containsBlockedContent(data.fullName)) {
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
    return NextResponse.json({ error: "A photo is required for a missing-person report." }, { status: 400 });
  }

  let photoUrl: string;
  let faceDescriptor: number[] | undefined;
  let noFaceDetected = false;
  try {
    photoUrl = await storeImage(photo);
  } catch (err) {
    if (err instanceof ImageValidationError) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    throw err;
  }
  try {
    const buffer = Buffer.from(await photo.arrayBuffer());
    faceDescriptor = await extractFaceDescriptor(buffer);
  } catch (err) {
    if (err instanceof NoFaceDetectedError) {
      noFaceDetected = true;
    } else {
      console.error("Photo processing failed", err);
    }
    // No face detected is not fatal — the photo is still stored, it just
    // won't participate in AI matching.
  }

  const person = await prisma.person.create({
    data: {
      fullName: data.fullName,
      age: data.age,
      gender: data.gender,
      photoUrl,
      faceDescriptor: faceDescriptor as unknown as Prisma.InputJsonValue,
      lastKnownLocation: data.lastKnownLocation,
      lastSeenDate: data.lastSeenDate ? new Date(data.lastSeenDate) : undefined,
      description: data.description,
      additionalInfo: data.additionalInfo,
      contactInfo: data.contactInfo,
      status: "MISSING",
      moderationStatus: "PENDING",
      submittedByIp: ip,
      statusEvents: {
        create: { status: "MISSING", note: "Report submitted for review.", actor: "system" },
      },
    },
  });

  let matches: { foundReportId: string; photoUrl: string | null; similarity: number }[] = [];

  if (faceDescriptor) {
    const candidates = await prisma.foundReport.findMany({
      where: {
        moderationStatus: "APPROVED",
        faceDescriptor: { not: Prisma.DbNull },
      },
      select: { id: true, photoUrl: true, faceDescriptor: true },
    });

    const scored = candidates
      .map((c) => ({
        foundReportId: c.id,
        photoUrl: c.photoUrl,
        similarity: descriptorSimilarity(faceDescriptor!, c.faceDescriptor as unknown as number[]),
      }))
      .filter((c) => c.similarity >= MATCH_SUGGESTION_THRESHOLD)
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, 5);

    if (scored.length > 0) {
      await prisma.matchSuggestion.createMany({
        data: scored.map((s) => ({
          foundReportId: s.foundReportId,
          personId: person.id,
          similarity: s.similarity,
        })),
      });
    }

    matches = scored;
  }

  return NextResponse.json(
    {
      id: person.id,
      message: "Report submitted for review.",
      noFaceDetected,
      matchFound: matches.length > 0,
      matches,
    },
    { status: 201 }
  );
}
