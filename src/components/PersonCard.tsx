import Link from "next/link";
import { format } from "date-fns";
import StatusBadge from "@/components/StatusBadge";

type PersonCardData = {
  id: string;
  fullName: string;
  age: number | null;
  photoUrl: string | null;
  lastKnownLocation: string | null;
  lastSeenDate: Date | string | null;
  description: string | null;
  status: string;
  isDemo?: boolean;
  createdAt: Date | string;
};

export default function PersonCard({ person }: { person: PersonCardData }) {
  return (
    <Link
      href={`/person/${person.id}`}
      className="flex gap-4 rounded border border-[var(--border)] bg-[var(--surface)] p-4 transition hover:border-[var(--accent)] sm:items-center"
    >
      <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded border border-[var(--border)] bg-[var(--background)]">
        {person.photoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={person.photoUrl}
            alt={person.fullName}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-xs text-[var(--muted)]">
            No photo
          </div>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-semibold">{person.fullName}</h3>
          {person.isDemo && (
            <span className="rounded bg-[var(--background)] px-1.5 py-0.5 text-[10px] font-medium uppercase text-[var(--muted)]">
              Demo data
            </span>
          )}
          <StatusBadge status={person.status} />
        </div>
        <p className="mt-1 text-sm text-[var(--muted)]">
          {person.age != null ? `${person.age} years old` : "Age unknown"}
          {person.lastKnownLocation ? ` · ${person.lastKnownLocation}` : ""}
        </p>
        <p className="text-sm text-[var(--muted)]">
          {person.status === "MISSING" ? "Last seen" : "Reported"}{" "}
          {person.lastSeenDate
            ? format(new Date(person.lastSeenDate), "MMM d, yyyy")
            : format(new Date(person.createdAt), "MMM d, yyyy")}
        </p>
        {person.description && (
          <p className="mt-1 line-clamp-1 text-sm text-[var(--foreground)]">{person.description}</p>
        )}
      </div>
    </Link>
  );
}
