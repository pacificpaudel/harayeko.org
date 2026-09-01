import Link from "next/link";
import { format } from "date-fns";
import StatusBadge from "@/components/StatusBadge";

type ItemCardData = {
  id: string;
  itemName: string;
  category: string;
  photoUrl: string | null;
  lastSeenLocation: string | null;
  lastSeenDate: Date | string | null;
  description: string | null;
  rewardAmountNpr: number | null;
  status: string;
  createdAt: Date | string;
};

export default function ItemCard({ item }: { item: ItemCardData }) {
  return (
    <Link
      href={`/lost-and-found/${item.id}`}
      className="flex gap-4 rounded border border-[var(--border)] bg-[var(--surface)] p-4 transition hover:border-[var(--accent)] sm:items-center"
    >
      <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded border border-[var(--border)] bg-[var(--background)]">
        {item.photoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={item.photoUrl} alt={item.itemName} className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-xs text-[var(--muted)]">
            No photo
          </div>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-semibold">{item.itemName}</h3>
          <StatusBadge status={item.status} />
          {item.rewardAmountNpr != null && item.rewardAmountNpr > 0 && (
            <span className="rounded border border-[var(--nepal-green)] bg-[var(--status-found-bg)] px-2 py-0.5 text-xs font-semibold text-[var(--status-found-fg)]">
              Reward: Rs {item.rewardAmountNpr}
            </span>
          )}
        </div>
        <p className="mt-1 text-sm text-[var(--muted)]">
          {item.category}
          {item.lastSeenLocation ? ` · ${item.lastSeenLocation}` : ""}
        </p>
        <p className="text-sm text-[var(--muted)]">
          {item.status === "LOST" ? "Last seen" : "Reported"}{" "}
          {item.lastSeenDate
            ? format(new Date(item.lastSeenDate), "MMM d, yyyy")
            : format(new Date(item.createdAt), "MMM d, yyyy")}
        </p>
        {item.description && (
          <p className="mt-1 line-clamp-1 text-sm text-[var(--foreground)]">{item.description}</p>
        )}
      </div>
    </Link>
  );
}
