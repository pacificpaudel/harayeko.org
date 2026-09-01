import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { foundItemSchema } from "@/lib/validation";
import { verifyTurnstileToken } from "@/lib/captcha";
import { containsBlockedContent, looksLikeSpam, isRateLimited, getClientIp } from "@/lib/moderation";
import { storeImage, ImageValidationError } from "@/lib/storage";
import { itemMatchScore, ITEM_MATCH_SUGGESTION_THRESHOLD } from "@/lib/item-matching";

export async function POST(req: NextRequest) {
  const ip = getClientIp(req.headers);

  if (isRateLimited(`create-found-item-report:${ip}`, 5, 10 * 60 * 1000)) {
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

  const parsed = foundItemSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid submission.", details: parsed.error.flatten() },
      { status: 400 }
    );
  }
  const data = parsed.data;

  const combinedText = [data.itemName, data.description].filter(Boolean).join(" ");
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
  const hasPhoto = photo instanceof File && photo.size > 0;
  if (!hasPhoto && !data.description) {
    return NextResponse.json(
      { error: "Please add a description or a photo of the item." },
      { status: 400 }
    );
  }

  let photoUrl: string | undefined;
  if (hasPhoto) {
    try {
      photoUrl = await storeImage(photo as File);
    } catch (err) {
      if (err instanceof ImageValidationError) {
        return NextResponse.json({ error: err.message }, { status: 400 });
      }
      throw err;
    }
  }

  let linkedLostItem = null;
  if (data.linkedLostItemId) {
    linkedLostItem = await prisma.lostItem.findUnique({ where: { id: data.linkedLostItemId } });
    if (!linkedLostItem || linkedLostItem.moderationStatus !== "APPROVED" || linkedLostItem.status !== "LOST") {
      return NextResponse.json(
        { error: "The selected lost-item report is no longer open for claims." },
        { status: 400 }
      );
    }
  }

  const foundReport = await prisma.foundItemReport.create({
    data: {
      itemName: data.itemName,
      category: data.category,
      color: data.color,
      description: data.description,
      photoUrl,
      foundLocation: data.foundLocation,
      foundAt: data.foundAt ? new Date(data.foundAt) : undefined,
      contactInfo: data.contactInfo,
      linkedLostItemId: linkedLostItem?.id,
      submittedByIp: ip,
      moderationStatus: "PENDING",
    },
  });

  if (linkedLostItem) {
    await prisma.itemClaim.create({
      data: { lostItemId: linkedLostItem.id, foundReportId: foundReport.id },
    });
  }

  // Text-based suggestions against other open lost items, for the finder to
  // review — never auto-linked, mirrors the AI match-suggestion UX used for
  // persons but with a simple keyword/category heuristic instead of ML.
  const openLostItems = await prisma.lostItem.findMany({
    where: { moderationStatus: "APPROVED", status: "LOST", id: { not: linkedLostItem?.id } },
    select: { id: true, itemName: true, category: true, color: true, description: true, photoUrl: true },
  });

  const matches = openLostItems
    .map((li) => ({
      lostItemId: li.id,
      itemName: li.itemName,
      photoUrl: li.photoUrl,
      similarity: itemMatchScore(li, { category: data.category ?? "", color: data.color ?? null, description: data.description ?? null }),
    }))
    .filter((m) => m.similarity >= ITEM_MATCH_SUGGESTION_THRESHOLD)
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, 5);

  return NextResponse.json(
    {
      id: foundReport.id,
      message: "Report submitted for review.",
      linked: Boolean(linkedLostItem),
      matches,
    },
    { status: 201 }
  );
}
