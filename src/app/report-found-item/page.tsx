import { prisma } from "@/lib/prisma";
import ReportFoundItemForm from "./ReportFoundItemForm";

export const dynamic = "force-dynamic";

export default async function ReportFoundItemPage({
  searchParams,
}: {
  searchParams: Promise<{ linkedLostItemId?: string }>;
}) {
  const { linkedLostItemId } = await searchParams;

  const openLostItems = await prisma.lostItem.findMany({
    where: { moderationStatus: "APPROVED", status: "LOST" },
    orderBy: { itemName: "asc" },
    select: { id: true, itemName: true, category: true, lastSeenLocation: true },
  });

  return <ReportFoundItemForm openLostItems={openLostItems} defaultLinkedLostItemId={linkedLostItemId ?? ""} />;
}
