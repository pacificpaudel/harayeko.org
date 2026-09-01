import Link from "next/link";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/generated/prisma/client";
import ItemCard from "@/components/ItemCard";
import ItemStatusFilterTabs from "@/components/ItemStatusFilterTabs";
import ItemSearchBox from "@/components/ItemSearchBox";
import ItemImageSearchButton from "@/components/ItemImageSearchButton";

export const dynamic = "force-dynamic";

export default async function LostAndFoundPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string }>;
}) {
  const params = await searchParams;
  const q = params.q?.trim();
  const status = params.status;

  const where: Prisma.LostItemWhereInput = { moderationStatus: "APPROVED" };
  if (status && ["LOST", "RETURNED"].includes(status)) {
    where.status = status as "LOST" | "RETURNED";
  }
  if (q) {
    where.OR = [
      { itemName: { contains: q, mode: "insensitive" } },
      { category: { contains: q, mode: "insensitive" } },
      { lastSeenLocation: { contains: q, mode: "insensitive" } },
      { description: { contains: q, mode: "insensitive" } },
    ];
  }

  const items = await prisma.lostItem.findMany({
    where,
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      itemName: true,
      category: true,
      photoUrl: true,
      lastSeenLocation: true,
      lastSeenDate: true,
      description: true,
      rewardAmountNpr: true,
      status: true,
      createdAt: true,
    },
  });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/report-lost-item"
            className="flex flex-col items-center rounded border border-[var(--nepal-crimson)] bg-[var(--nepal-crimson)] px-3 py-1.5 text-center text-sm font-medium leading-tight text-white hover:opacity-90"
          >
            <span>Report Lost Item</span>
            <span className="text-xs font-normal opacity-90">हराएको सामान रिपोर्ट गर्नुहोस्</span>
          </Link>
          <Link
            href="/report-found-item"
            className="flex flex-col items-center rounded border border-[var(--nepal-green)] bg-[var(--nepal-green)] px-3 py-1.5 text-center text-sm font-medium leading-tight text-white hover:opacity-90"
          >
            <span>Report Found Item</span>
            <span className="text-xs font-normal opacity-90">भेटिएको सामान रिपोर्ट गर्नुहोस्</span>
          </Link>
        </div>

        <p className="max-w-2xl text-sm text-[var(--muted)]">
          A public community bulletin board for reporting and finding lost items. Anyone can submit
          a report — no account required. Lost item reports offering a reward pay the finder
          directly through the platform.
          <br />
          हराएको सामान रिपोर्ट गर्न र फेला पार्न सामुदायिक सूचना पाटी। कुनै पनि व्यक्तिले रिपोर्ट पेश गर्न
          सक्छ — खाता आवश्यक पर्दैन।
        </p>

        <ItemSearchBox />
        <ItemImageSearchButton />
        <ItemStatusFilterTabs active={status ?? ""} q={q} />
      </div>

      {items.length === 0 ? (
        <p className="rounded border border-dashed border-[var(--border)] p-8 text-center text-[var(--muted)]">
          No matching records found.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {items.map((item) => (
            <ItemCard key={item.id} item={item} />
          ))}
        </div>
      )}
    </div>
  );
}
