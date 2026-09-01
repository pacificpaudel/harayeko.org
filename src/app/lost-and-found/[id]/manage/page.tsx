import Link from "next/link";
import { format } from "date-fns";
import { prisma } from "@/lib/prisma";
import StatusBadge from "@/components/StatusBadge";
import ConfirmReturnButton from "@/components/ConfirmReturnButton";

export const dynamic = "force-dynamic";

export default async function ManageLostItemPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ token?: string; paid?: string }>;
}) {
  const { id } = await params;
  const { token, paid } = await searchParams;

  const invalid = (
    <div className="mx-auto max-w-lg rounded border border-[var(--border)] bg-[var(--background)] p-6 text-center">
      <p className="text-sm text-[var(--muted)]">
        Invalid or missing link. This page requires the private link shown when you reported your
        lost item.
      </p>
      <Link href="/lost-and-found" className="mt-4 inline-block font-medium text-[var(--accent)] underline">
        Back to Lost &amp; Found
      </Link>
    </div>
  );

  if (!token) return invalid;

  const lostItem = await prisma.lostItem.findUnique({ where: { id } });
  if (!lostItem || lostItem.verificationToken !== token) return invalid;

  const claims = await prisma.itemClaim.findMany({
    where: { lostItemId: lostItem.id, status: "PENDING_VERIFICATION" },
    include: { foundReport: true },
    orderBy: { createdAt: "asc" },
  });

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-bold">{lostItem.itemName}</h1>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <StatusBadge status={lostItem.status} />
        {lostItem.rewardAmountNpr != null && lostItem.rewardAmountNpr > 0 && (
          <span className="rounded border border-[var(--nepal-green)] bg-[var(--status-found-bg)] px-2 py-0.5 text-xs font-semibold text-[var(--status-found-fg)]">
            Reward: Rs {lostItem.rewardAmountNpr}
          </span>
        )}
      </div>

      {paid === "1" && (
        <p className="mt-4 rounded border border-[var(--nepal-green)] bg-[var(--status-found-bg)] p-3 text-sm text-[var(--status-found-fg)]">
          Reward payment received — thank you. This item is now marked returned.
        </p>
      )}

      {lostItem.status === "RETURNED" ? (
        <p className="mt-6 rounded border border-[var(--border)] bg-[var(--background)] p-4 text-sm text-[var(--muted)]">
          This item has already been confirmed returned. Nothing more to do here.
        </p>
      ) : (
        <div className="mt-6">
          <h2 className="font-semibold">People claiming to have found this item</h2>
          {claims.length === 0 ? (
            <p className="mt-2 text-sm text-[var(--muted)]">
              No one has claimed to have found this item yet. Check back later, or if someone
              contacts you directly, ask them to submit a &quot;Report Found Item&quot; and link it
              to this listing.
            </p>
          ) : (
            <ul className="mt-3 flex flex-col gap-3">
              {claims.map((claim) => (
                <li key={claim.id} className="rounded border border-[var(--border)] bg-[var(--surface)] p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-medium">{claim.foundReport.itemName || "(item described below)"}</p>
                      {claim.foundReport.description && (
                        <p className="mt-1 text-sm">{claim.foundReport.description}</p>
                      )}
                      {claim.foundReport.foundLocation && (
                        <p className="mt-1 text-sm text-[var(--muted)]">
                          Found at: {claim.foundReport.foundLocation}
                        </p>
                      )}
                      <p className="mt-1 text-sm text-[var(--muted)]">
                        Contact: {claim.foundReport.contactInfo}
                      </p>
                      <p className="mt-1 text-xs text-[var(--muted)]">
                        Submitted {format(new Date(claim.createdAt), "MMM d, yyyy p")}
                      </p>
                    </div>
                    {claim.foundReport.photoUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={claim.foundReport.photoUrl}
                        alt="Found item"
                        className="h-20 w-20 rounded object-cover"
                      />
                    )}
                  </div>
                  <p className="mt-3 text-xs text-[var(--muted)]">
                    Only confirm once you&apos;ve actually received the item back from this person.
                  </p>
                  <div className="mt-2">
                    <ConfirmReturnButton
                      lostItemId={lostItem.id}
                      claimId={claim.id}
                      token={token}
                      rewardAmountNpr={lostItem.rewardAmountNpr}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <Link href="/lost-and-found" className="mt-8 inline-block font-medium text-[var(--accent)] underline">
        Back to Lost &amp; Found / फर्कनुहोस्
      </Link>
    </div>
  );
}
