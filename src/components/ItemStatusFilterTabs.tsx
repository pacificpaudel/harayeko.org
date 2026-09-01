import Link from "next/link";

const FILTERS = [
  { key: "", label: "All", labelNe: "सबै" },
  { key: "LOST", label: "Lost", labelNe: "हराएको" },
  { key: "RETURNED", label: "Returned", labelNe: "फिर्ता भएको" },
];

export default function ItemStatusFilterTabs({
  active,
  q,
}: {
  active: string;
  q?: string;
}) {
  return (
    <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter by status">
      {FILTERS.map((f) => {
        const params = new URLSearchParams();
        if (q) params.set("q", q);
        if (f.key) params.set("status", f.key);
        const href = params.toString() ? `/lost-and-found?${params.toString()}` : "/lost-and-found";
        const isActive = active === f.key;
        return (
          <Link
            key={f.key || "all"}
            href={href}
            role="tab"
            aria-selected={isActive}
            className={`rounded border px-3 py-1.5 text-sm font-medium ${
              isActive
                ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-foreground)]"
                : "border-[var(--border)] bg-[var(--surface)] text-[var(--foreground)] hover:border-[var(--accent)]"
            }`}
          >
            {f.label} <span className="font-normal opacity-80">/ {f.labelNe}</span>
          </Link>
        );
      })}
    </div>
  );
}
