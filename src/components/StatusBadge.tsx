const LABELS: Record<string, string> = {
  MISSING: "Missing",
  FOUND: "Found",
  DECEASED: "Deceased",
  LOST: "Lost",
  RETURNED: "Returned",
};

const CLASSES: Record<string, string> = {
  MISSING: "status-missing",
  FOUND: "status-found",
  DECEASED: "status-deceased",
  LOST: "status-missing",
  RETURNED: "status-found",
};

export default function StatusBadge({ status }: { status: string }) {
  const cls = CLASSES[status] ?? "status-missing";
  const label = LABELS[status] ?? status;
  return <span className={`status-badge ${cls}`}>{label}</span>;
}
