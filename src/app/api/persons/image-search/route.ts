import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isRateLimited, getClientIp } from "@/lib/moderation";
import {
  extractFaceDescriptor,
  descriptorSimilarity,
  NoFaceDetectedError,
  MATCH_SUGGESTION_THRESHOLD,
} from "@/lib/face-matching";
import { Prisma } from "@/generated/prisma/client";

export async function POST(req: NextRequest) {
  const ip = getClientIp(req.headers);

  if (isRateLimited(`image-search:${ip}`, 10, 10 * 60 * 1000)) {
    return NextResponse.json(
      { error: "Too many photo searches. Please try again later." },
      { status: 429 }
    );
  }

  const formData = await req.formData();
  const photo = formData.get("photo");
  if (!(photo instanceof File) || photo.size === 0) {
    return NextResponse.json({ error: "A photo is required." }, { status: 400 });
  }

  let faceDescriptor: number[];
  try {
    const buffer = Buffer.from(await photo.arrayBuffer());
    faceDescriptor = await extractFaceDescriptor(buffer);
  } catch (err) {
    if (err instanceof NoFaceDetectedError) {
      return NextResponse.json({ noFaceDetected: true, matches: [] });
    }
    console.error("Photo processing failed", err);
    return NextResponse.json({ error: "Could not process this photo." }, { status: 400 });
  }

  const candidates = await prisma.person.findMany({
    where: {
      moderationStatus: "APPROVED",
      faceDescriptor: { not: Prisma.DbNull },
    },
    select: { id: true, fullName: true, photoUrl: true, status: true, faceDescriptor: true },
  });

  const matches = candidates
    .map((c) => ({
      personId: c.id,
      fullName: c.fullName,
      photoUrl: c.photoUrl,
      status: c.status,
      similarity: descriptorSimilarity(faceDescriptor, c.faceDescriptor as unknown as number[]),
    }))
    .filter((c) => c.similarity >= MATCH_SUGGESTION_THRESHOLD)
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, 10);

  return NextResponse.json({ noFaceDetected: false, matches });
}
