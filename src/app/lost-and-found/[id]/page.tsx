import Link from "next/link";
import { notFound } from "next/navigation";
import { format } from "date-fns";
import { prisma } from "@/lib/prisma";
import StatusBadge from "@/components/StatusBadge";

export const dynamic = "force-dynamic";

export default async function LostItemDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const item = await prisma.lostItem.findUnique({ where: { id } });

  if (!item || item.moderationStatus !== "APPROVED") {
    notFound();
  }

  return (
    <div className="mx-auto max-w-3xl">
      <div className="flex flex-col gap-6 sm:flex-row">
        <div className="h-48 w-48 shrink-0 overflow-hidden rounded border border-[var(--border)] bg-[var(--surface)]">
          {item.photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={item.photoUrl} alt={item.itemName} className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-sm text-[var(--muted)]">
              No photo
            </div>
          )}
        </div>

        <div className="flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold">{item.itemName}</h1>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <StatusBadge status={item.status} />
            {item.rewardAmountNpr != null && item.rewardAmountNpr > 0 && (
              <span className="rounded border border-[var(--nepal-green)] bg-[var(--status-found-bg)] px-2 py-0.5 text-xs font-semibold text-[var(--status-found-fg)]">
                Reward: Rs {item.rewardAmountNpr}
              </span>
            )}
          </div>

          <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
            <dt className="text-[var(--muted)]">Category</dt>
            <dd>{item.category}</dd>
            {item.color && (
              <>
                <dt className="text-[var(--muted)]">Color</dt>
                <dd>{item.color}</dd>
              </>
            )}
            {item.lastSeenLocation && (
              <>
                <dt className="text-[var(--muted)]">Last seen</dt>
                <dd>{item.lastSeenLocation}</dd>
              </>
            )}
            {item.lastSeenDate && (
              <>
                <dt className="text-[var(--muted)]">Last seen date</dt>
                <dd>{format(new Date(item.lastSeenDate), "MMMM d, yyyy")}</dd>
              </>
            )}
          </dl>

          {item.status === "LOST" && (
            <div className="mt-4">
              <Link
                href={`/report-found-item?linkedLostItemId=${item.id}`}
                className="inline-block rounded border border-[var(--nepal-green)] bg-[var(--nepal-green)] px-3 py-1.5 text-sm font-medium text-white hover:opacity-90"
              >
                Found this item? Report it / यो सामान भेट्टाउनुभयो? रिपोर्ट गर्नुहोस्
              </Link>
            </div>
          )}
        </div>
      </div>

      {item.description && (
        <section className="mt-8">
          <h2 className="font-semibold">Description</h2>
          <p className="mt-1 whitespace-pre-wrap text-sm">{item.description}</p>
        </section>
      )}

      <p className="mt-8 text-xs text-[var(--muted)]">
        Reported {format(new Date(item.createdAt), "MMMM d, yyyy")}
      </p>

      <Link href="/lost-and-found" className="mt-6 inline-block font-medium text-[var(--accent)] underline">
        Back to Lost &amp; Found / फर्कनुहोस्
      </Link>
    </div>
  );
}
