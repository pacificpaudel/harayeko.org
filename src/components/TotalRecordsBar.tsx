import { connection } from "next/server";
import { prisma } from "@/lib/prisma";

export default async function TotalRecordsBar() {
  await connection();
  const totalRecords = await prisma.person.count({
    where: { moderationStatus: "APPROVED" },
  });

  return (
    <div className="border-t border-[var(--border)] bg-[var(--surface)]">
      <p className="mx-auto w-full max-w-6xl px-4 py-3 text-center text-sm font-bold text-[var(--foreground)]">
        Total Records: {totalRecords}
      </p>
    </div>
  );
}
