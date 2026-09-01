import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getStripe } from "@/lib/stripe";

export const dynamic = "force-dynamic";

export default async function LostItemSubmittedPage({
  searchParams,
}: {
  searchParams: Promise<{ session_id?: string }>;
}) {
  const { session_id: sessionId } = await searchParams;

  if (!sessionId) {
    return (
      <div className="mx-auto max-w-lg rounded border border-[var(--border)] bg-[var(--background)] p-6 text-center">
        <p className="text-sm text-[var(--muted)]">No payment session found.</p>
        <Link href="/report-lost-item" className="mt-4 inline-block font-medium text-[var(--accent)] underline">
          Back to Report Lost Item
        </Link>
      </div>
    );
  }

  const payment = await prisma.itemPayment.findUnique({
    where: { stripeCheckoutSessionId: sessionId },
    include: { lostItem: true },
  });

  if (!payment || !payment.lostItem) {
    return (
      <div className="mx-auto max-w-lg rounded border border-[var(--border)] bg-[var(--background)] p-6 text-center">
        <p className="text-sm text-[var(--muted)]">We couldn&apos;t find that payment.</p>
        <Link href="/report-lost-item" className="mt-4 inline-block font-medium text-[var(--accent)] underline">
          Back to Report Lost Item
        </Link>
      </div>
    );
  }

  // Check the session directly with Stripe for an immediate confirmation —
  // the webhook (the durable source of truth) may not have landed yet.
  let paid = payment.status === "PAID";
  if (!paid) {
    try {
      const session = await getStripe().checkout.sessions.retrieve(sessionId);
      paid = session.payment_status === "paid";
    } catch (err) {
      console.error("Failed to retrieve Stripe session", err);
    }
  }

  if (!paid) {
    return (
      <div className="mx-auto max-w-lg rounded border border-[var(--border)] bg-[var(--background)] p-6 text-center">
        <h1 className="text-xl font-bold">Payment not confirmed yet</h1>
        <p className="mt-2 text-sm text-[var(--muted)]">
          If you completed payment, refresh this page in a few seconds.
        </p>
      </div>
    );
  }

  const manageUrl = `/lost-and-found/${payment.lostItem.id}/manage?token=${payment.lostItem.verificationToken}`;

  return (
    <div className="mx-auto max-w-lg">
      <div className="rounded border border-[var(--status-found-border)] bg-[var(--status-found-bg)] p-6 text-center">
        <h1 className="text-xl font-bold text-[var(--status-found-fg)]">Report submitted for review.</h1>
        <p className="text-sm text-[var(--status-found-fg)]">रिपोर्ट समीक्षाको लागि पेश गरियो।</p>
        <p className="mt-2 text-sm">
          Payment received. A moderator will review this report before it appears publicly.
        </p>
      </div>

      <div className="mt-4 rounded border-2 border-[var(--nepal-crimson)] bg-[var(--background)] p-4">
        <p className="font-semibold text-[var(--nepal-crimson)]">Save this link — it&apos;s the only way to confirm you got your item back.</p>
        <p className="text-xs text-[var(--muted)]">यो लिङ्क सुरक्षित राख्नुहोस् — तपाईंको सामान फिर्ता पुष्टि गर्ने यही एकमात्र तरिका हो।</p>
        <p className="mt-3 break-all rounded border border-[var(--border)] bg-[var(--surface)] p-2 text-sm">
          <Link href={manageUrl} className="text-[var(--accent)] underline">
            {manageUrl}
          </Link>
        </p>
        <p className="mt-2 text-xs text-[var(--muted)]">
          There are no accounts on this site — anyone with this link can manage this report, so keep
          it private. Bookmark it or save it somewhere safe.
        </p>
      </div>

      <Link href="/lost-and-found" className="mt-6 inline-block font-medium text-[var(--accent)] underline">
        Back to Lost &amp; Found / फर्कनुहोस्
      </Link>
    </div>
  );
}
