import { randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { lostItemSchema } from "@/lib/validation";
import { verifyTurnstileToken } from "@/lib/captcha";
import { containsBlockedContent, looksLikeSpam, isRateLimited, getClientIp } from "@/lib/moderation";
import { storeImage, ImageValidationError } from "@/lib/storage";
import { getStripe, nprToStripeAmount, StripeCurrencyNotConfiguredError } from "@/lib/stripe";
import { REPORT_FEE_NPR } from "@/lib/item-fees";
import { extractItemImageEmbedding } from "@/lib/item-image-matching";

export async function POST(req: NextRequest) {
  const ip = getClientIp(req.headers);

  if (isRateLimited(`create-lost-item:${ip}`, 5, 10 * 60 * 1000)) {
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

  const parsed = lostItemSchema.safeParse(Object.fromEntries(formData.entries()));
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
  let imageEmbedding: number[] | undefined;
  if (hasPhoto) {
    try {
      photoUrl = await storeImage(photo as File);
    } catch (err) {
      if (err instanceof ImageValidationError) {
        return NextResponse.json({ error: err.message }, { status: 400 });
      }
      throw err;
    }
    // Non-fatal: photo search is a nice-to-have, so don't block the report
    // over a feature-extraction failure once the photo is safely stored.
    try {
      imageEmbedding = await extractItemImageEmbedding(Buffer.from(await (photo as File).arrayBuffer()));
    } catch (err) {
      console.error("Item image embedding extraction failed", err);
    }
  }

  let stripeAmount: { currency: string; unitAmount: number };
  try {
    stripeAmount = nprToStripeAmount(REPORT_FEE_NPR);
  } catch (err) {
    if (err instanceof StripeCurrencyNotConfiguredError) {
      return NextResponse.json(
        { error: "Payments aren't set up yet. Please try again later." },
        { status: 503 }
      );
    }
    throw err;
  }

  const lostItem = await prisma.lostItem.create({
    data: {
      itemName: data.itemName,
      category: data.category,
      color: data.color,
      description: data.description,
      photoUrl,
      imageEmbedding,
      lastSeenLocation: data.lastSeenLocation,
      lastSeenDate: data.lastSeenDate ? new Date(data.lastSeenDate) : undefined,
      rewardAmountNpr: data.rewardAmountNpr,
      contactInfo: data.contactInfo,
      status: "LOST",
      moderationStatus: "PENDING",
      submittedByIp: ip,
      verificationToken: randomBytes(24).toString("base64url"),
    },
  });

  const origin = req.nextUrl.origin;
  const stripe = getStripe();
  // If Stripe rejects the session (e.g. amount below its minimum), delete
  // the LostItem we just created rather than leave an orphaned unpaid
  // record with no way to retry payment.
  try {
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      line_items: [
        {
          price_data: {
            currency: stripeAmount.currency,
            product_data: {
              name: `Lost item report fee — ${lostItem.itemName}`,
              description: "Flat per-report fee for listing a lost item on harayeko.org.",
            },
            unit_amount: stripeAmount.unitAmount,
          },
          quantity: 1,
        },
      ],
      success_url: `${origin}/report-lost-item/submitted?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/report-lost-item?cancelled=1`,
      metadata: { lostItemId: lostItem.id, kind: "REPORT_FEE" },
    });

    await prisma.itemPayment.create({
      data: {
        kind: "REPORT_FEE",
        lostItemId: lostItem.id,
        amountNpr: REPORT_FEE_NPR,
        platformFeeNpr: REPORT_FEE_NPR,
        status: "PENDING",
        stripeCheckoutSessionId: session.id,
      },
    });

    return NextResponse.json({ checkoutUrl: session.url }, { status: 201 });
  } catch (err) {
    await prisma.lostItem.delete({ where: { id: lostItem.id } });
    console.error("Stripe checkout session creation failed", err);
    return NextResponse.json(
      { error: "Could not start payment. Please try again later." },
      { status: 502 }
    );
  }
}
