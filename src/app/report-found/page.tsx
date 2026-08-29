import { prisma } from "@/lib/prisma";
import ReportFoundForm from "./ReportFoundForm";

export const dynamic = "force-dynamic";

export default async function ReportFoundPage() {
  const missingPersons = await prisma.person.findMany({
    where: { moderationStatus: "APPROVED", status: "MISSING" },
    orderBy: { fullName: "asc" },
    select: { id: true, fullName: true, lastKnownLocation: true },
  });

  return <ReportFoundForm missingPersons={missingPersons} />;
}
