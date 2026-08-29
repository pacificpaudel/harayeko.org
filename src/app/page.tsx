import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/generated/prisma/client";
import PersonCard from "@/components/PersonCard";
import StatusFilterTabs from "@/components/StatusFilterTabs";

export const dynamic = "force-dynamic";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string }>;
}) {
  const params = await searchParams;
  const q = params.q?.trim();
  const status = params.status;

  const where: Prisma.PersonWhereInput = { moderationStatus: "APPROVED" };
  if (status && ["MISSING", "FOUND", "DECEASED"].includes(status)) {
    where.status = status as "MISSING" | "FOUND" | "DECEASED";
  }
  if (q) {
    where.OR = [
      { fullName: { contains: q, mode: "insensitive" } },
      { lastKnownLocation: { contains: q, mode: "insensitive" } },
      { description: { contains: q, mode: "insensitive" } },
    ];
  }

  const persons = await prisma.person.findMany({
    where,
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      fullName: true,
      age: true,
      photoUrl: true,
      lastKnownLocation: true,
      lastSeenDate: true,
      description: true,
      status: true,
      isDemo: true,
      createdAt: true,
    },
  });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <p className="max-w-2xl text-sm text-[var(--muted)]">
          A public community bulletin board for reporting and finding missing people. Anyone can
          submit a report — no account required.
        </p>
        <StatusFilterTabs active={status ?? ""} q={q} />
      </div>

      {persons.length === 0 ? (
        <p className="rounded border border-dashed border-[var(--border)] p-8 text-center text-[var(--muted)]">
          No matching records found.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {persons.map((p) => (
            <PersonCard key={p.id} person={p} />
          ))}
        </div>
      )}
    </div>
  );
}
