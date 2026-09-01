import { connection } from "next/server";
import { prisma } from "@/lib/prisma";

export default async function TotalRecordsBar() {
  await connection();
  const [totalPersons, totalItems] = await Promise.all([
    prisma.person.count({ where: { moderationStatus: "APPROVED" } }),
    prisma.lostItem.count({ where: { moderationStatus: "APPROVED" } }),
  ]);

  return (
    <div className="border-t border-[var(--border)] bg-[var(--surface)]">
      <p className="mx-auto flex w-full max-w-6xl flex-wrap justify-center gap-x-6 gap-y-1 px-4 py-3 text-center text-sm font-bold text-[var(--foreground)]">
        <span>Total Persons Record: {totalPersons}</span>
        <span>Total Items Record: {totalItems}</span>
      </p>
    </div>
  );
}
