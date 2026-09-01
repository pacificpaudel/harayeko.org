import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isRateLimited, getClientIp } from "@/lib/moderation";
import {
  extractItemImageEmbedding,
  embeddingSimilarity,
  ImageEmbeddingError,
  ITEM_IMAGE_MATCH_THRESHOLD,
} from "@/lib/item-image-matching";

export async function POST(req: NextRequest) {
  const ip = getClientIp(req.headers);
  if (isRateLimited(`item-image-search:${ip}`, 15, 10 * 60 * 1000)) {
    return NextResponse.json(
      { error: "Too many searches. Please try again later." },
      { status: 429 }
    );
  }

  const formData = await req.formData();
  const photo = formData.get("photo");
  if (!(photo instanceof File) || photo.size === 0) {
    return NextResponse.json({ error: "Please provide a photo." }, { status: 400 });
  }

  let queryEmbedding: number[];
  try {
    queryEmbedding = await extractItemImageEmbedding(Buffer.from(await photo.arrayBuffer()));
  } catch (err) {
    if (err instanceof ImageEmbeddingError) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    throw err;
  }

  const items = await prisma.lostItem.findMany({
    where: { moderationStatus: "APPROVED", photoUrl: { not: null } },
    select: {
      id: true,
      itemName: true,
      category: true,
      photoUrl: true,
      status: true,
      imageEmbedding: true,
    },
  });

  const matches = items
    .filter((item) => Array.isArray(item.imageEmbedding))
    .map((item) => ({
      itemId: item.id,
      itemName: item.itemName,
      category: item.category,
      photoUrl: item.photoUrl,
      status: item.status,
      similarity: embeddingSimilarity(queryEmbedding, item.imageEmbedding as number[]),
    }))
    .filter((match) => match.similarity >= ITEM_IMAGE_MATCH_THRESHOLD)
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, 10);

  return NextResponse.json({ matches });
}
