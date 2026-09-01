"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import StatusBadge from "@/components/StatusBadge";
import { REPORT_FEE_NPR } from "@/lib/item-fees";

type Person = {
  id: string;
  fullName: string;
  age: number | null;
  gender: string | null;
  photoUrl: string | null;
  lastKnownLocation: string | null;
  lastSeenDate: string | null;
  description: string | null;
  additionalInfo: string | null;
  contactInfo: string | null;
  status: string;
  createdAt: string;
  updatedAt: string;
};

type FoundReport = {
  id: string;
  photoUrl: string | null;
  approxAge: number | null;
  gender: string | null;
  personCondition: string | null;
  approxLocation: string | null;
  foundAt: string | null;
  description: string | null;
  notes: string | null;
  contactInfo: string | null;
  createdAt: string;
  linkedPerson: { id: string; fullName: string } | null;
  matchSuggestions: { id: string; similarity: number; person: { fullName: string } }[];
};

type MatchSuggestion = {
  id: string;
  similarity: number;
  person: { id: string; fullName: string; photoUrl: string | null; status: string };
  foundReport: { id: string; photoUrl: string | null; approxLocation: string | null };
};

type Flag = {
  id: string;
  targetType: string;
  reason: string;
  createdAt: string;
  person: { id: string; fullName: string } | null;
  note: { id: string; text: string } | null;
};

type Note = {
  id: string;
  text: string;
  createdAt: string;
  person: { fullName: string };
};

type LostItem = {
  id: string;
  itemName: string;
  category: string;
  color: string | null;
  photoUrl: string | null;
  description: string | null;
  lastSeenLocation: string | null;
  lastSeenDate: string | null;
  rewardAmountNpr: number | null;
  contactInfo: string | null;
  createdAt: string;
  payments: { status: string }[];
};

type FoundItemReport = {
  id: string;
  itemName: string | null;
  category: string | null;
  color: string | null;
  photoUrl: string | null;
  description: string | null;
  foundLocation: string | null;
  contactInfo: string | null;
  createdAt: string;
  linkedLostItem: { id: string; itemName: string } | null;
};

type ItemClaim = {
  id: string;
  status: string;
  createdAt: string;
  lostItem: { id: string; itemName: string; rewardAmountNpr: number | null; contactInfo: string | null };
  foundReport: { id: string; itemName: string | null; contactInfo: string | null };
};

type PayoutOwed = {
  id: string;
  amountNpr: number;
  platformFeeNpr: number;
  finderPayoutNpr: number | null;
  lostItem: { itemName: string } | null;
  itemClaim: { foundReport: { contactInfo: string | null } } | null;
};

type QueueData = {
  pendingPersons: Person[];
  pendingFoundReports: FoundReport[];
  pendingMatches: MatchSuggestion[];
  openFlags: Flag[];
  pendingNotes: Note[];
  allPersons: Person[];
  pendingLostItems: LostItem[];
  pendingFoundItemReports: FoundItemReport[];
  pendingItemClaims: ItemClaim[];
  payoutsOwed: PayoutOwed[];
};

const TABS = [
  { key: "persons", label: "Missing Reports" },
  { key: "found", label: "Found Reports" },
  { key: "matches", label: "AI Matches" },
  { key: "notes", label: "Notes" },
  { key: "flags", label: "Flags" },
  { key: "all", label: "All Records" },
  { key: "lostItems", label: "Lost Items" },
  { key: "foundItems", label: "Found Item Reports" },
  { key: "itemClaims", label: "Item Claims & Payouts" },
] as const;

type TabKey = (typeof TABS)[number]["key"];

export default function AdminDashboard() {
  const router = useRouter();
  const [tab, setTab] = useState<TabKey>("persons");
  const [data, setData] = useState<QueueData | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch("/api/admin/queue");
    if (res.status === 401) {
      router.push("/admin/login");
      return;
    }
    const json = await res.json();
    setData(json);
    setLoading(false);
  }, [router]);

  useEffect(() => {
    // Fetch-on-mount: `load` awaits before touching state, so this doesn't
    // trigger the synchronous cascading-render case the rule guards against.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" });
    router.push("/admin/login");
  }

  if (loading || !data) {
    return <p className="text-sm text-[var(--muted)]">Loading…</p>;
  }

  const counts: Record<TabKey, number> = {
    persons: data.pendingPersons.length,
    found: data.pendingFoundReports.length,
    matches: data.pendingMatches.length,
    notes: data.pendingNotes.length,
    flags: data.openFlags.length,
    all: data.allPersons.length,
    lostItems: data.pendingLostItems.length,
    foundItems: data.pendingFoundItemReports.length,
    itemClaims: data.pendingItemClaims.length + data.payoutsOwed.length,
  };

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">Admin Moderation</h1>
        <button onClick={logout} className="text-sm text-[var(--muted)] underline">
          Log out
        </button>
      </div>

      <div className="mt-4 flex flex-wrap gap-2 border-b border-[var(--border)] pb-2">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`rounded px-3 py-1.5 text-sm font-medium ${
              tab === t.key
                ? "bg-[var(--accent)] text-[var(--accent-foreground)]"
                : "border border-[var(--border)] hover:border-[var(--accent)]"
            }`}
          >
            {t.label} {counts[t.key] > 0 && `(${counts[t.key]})`}
          </button>
        ))}
      </div>

      <div className="mt-4">
        {tab === "persons" && <PendingPersons persons={data.pendingPersons} onChange={load} />}
        {tab === "found" && <PendingFoundReports reports={data.pendingFoundReports} onChange={load} />}
        {tab === "matches" && <PendingMatches matches={data.pendingMatches} onChange={load} />}
        {tab === "notes" && <PendingNotes notes={data.pendingNotes} onChange={load} />}
        {tab === "flags" && <OpenFlags flags={data.openFlags} onChange={load} />}
        {tab === "all" && <AllPersons persons={data.allPersons} onChange={load} />}
        {tab === "lostItems" && <PendingLostItems items={data.pendingLostItems} onChange={load} />}
        {tab === "foundItems" && <PendingFoundItemReports reports={data.pendingFoundItemReports} onChange={load} />}
        {tab === "itemClaims" && (
          <ItemClaimsAndPayouts claims={data.pendingItemClaims} payouts={data.payoutsOwed} onChange={load} />
        )}
      </div>
    </div>
  );
}

function Empty({ text }: { text: string }) {
  return <p className="text-sm text-[var(--muted)]">{text}</p>;
}

function PendingPersons({ persons, onChange }: { persons: Person[]; onChange: () => void }) {
  async function moderate(id: string, action: "approve" | "reject") {
    await fetch(`/api/admin/persons/${id}/moderate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    onChange();
  }

  if (persons.length === 0) return <Empty text="No pending missing-person reports." />;

  return (
    <ul className="flex flex-col gap-3">
      {persons.map((p) => (
        <li key={p.id} className="rounded border border-[var(--border)] bg-[var(--surface)] p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="font-semibold">
                {p.fullName} {p.age != null && `(${p.age})`}
              </p>
              <p className="text-sm text-[var(--muted)]">
                {p.lastKnownLocation} {p.lastSeenDate && `· ${format(new Date(p.lastSeenDate), "MMM d, yyyy")}`}
              </p>
              {p.description && <p className="mt-1 text-sm">{p.description}</p>}
              {p.additionalInfo && <p className="mt-1 text-sm text-[var(--muted)]">{p.additionalInfo}</p>}
              {p.contactInfo && <p className="mt-1 text-xs text-[var(--muted)]">Contact: {p.contactInfo}</p>}
              <p className="mt-1 text-xs text-[var(--muted)]">Submitted {format(new Date(p.createdAt), "MMM d, yyyy p")}</p>
            </div>
            {p.photoUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={p.photoUrl} alt={p.fullName} className="h-20 w-20 rounded object-cover" />
            )}
          </div>
          <div className="mt-3 flex gap-2">
            <button onClick={() => moderate(p.id, "approve")} className="btn-approve">
              Approve
            </button>
            <button onClick={() => moderate(p.id, "reject")} className="btn-reject">
              Reject
            </button>
          </div>
        </li>
      ))}
    </ul>
  );
}

function PendingFoundReports({ reports, onChange }: { reports: FoundReport[]; onChange: () => void }) {
  async function moderate(id: string, action: "approve" | "reject") {
    await fetch(`/api/admin/found-reports/${id}/moderate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    onChange();
  }

  if (reports.length === 0) return <Empty text="No pending found-person reports." />;

  return (
    <ul className="flex flex-col gap-3">
      {reports.map((r) => (
        <li key={r.id} className="rounded border border-[var(--border)] bg-[var(--surface)] p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              {r.personCondition && (
                <span
                  className={`status-badge ${
                    r.personCondition === "DECEASED" ? "status-deceased" : "status-found"
                  }`}
                >
                  {r.personCondition === "DECEASED" ? "Deceased" : "Alive"}
                </span>
              )}
              <p className="mt-1 text-sm text-[var(--muted)]">
                {r.approxLocation} {r.gender && `· ${r.gender}`}{" "}
                {r.approxAge != null && `· ~${r.approxAge} yrs`}{" "}
                {r.foundAt && `· ${format(new Date(r.foundAt), "MMM d, yyyy p")}`}
              </p>
              {r.description && <p className="mt-1 text-sm">{r.description}</p>}
              {r.notes && <p className="mt-1 text-sm text-[var(--muted)]">{r.notes}</p>}
              {r.contactInfo && <p className="mt-1 text-xs text-[var(--muted)]">Contact: {r.contactInfo}</p>}
              {r.linkedPerson && (
                <p className="mt-1 text-xs text-[var(--muted)]">Referenced record: {r.linkedPerson.fullName}</p>
              )}
              {r.matchSuggestions.length > 0 && (
                <p className="mt-1 text-xs text-[var(--accent)]">
                  {r.matchSuggestions.length} AI-suggested match(es) — see &quot;AI Matches&quot; tab
                </p>
              )}
            </div>
            {r.photoUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={r.photoUrl} alt="Found report evidence" className="h-20 w-20 rounded object-cover" />
            )}
          </div>
          <div className="mt-3 flex gap-2">
            <button onClick={() => moderate(r.id, "approve")} className="btn-approve">
              Approve
            </button>
            <button onClick={() => moderate(r.id, "reject")} className="btn-reject">
              Reject
            </button>
          </div>
        </li>
      ))}
    </ul>
  );
}

function PendingMatches({ matches, onChange }: { matches: MatchSuggestion[]; onChange: () => void }) {
  async function act(id: string, action: "confirm" | "reject") {
    await fetch(`/api/admin/matches/${id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    onChange();
  }

  if (matches.length === 0) return <Empty text="No AI-suggested matches awaiting review." />;

  return (
    <ul className="flex flex-col gap-3">
      {matches.map((m) => (
        <li key={m.id} className="rounded border border-[var(--border)] bg-[var(--surface)] p-4">
          <p className="text-sm text-[var(--muted)]">Possible match found — please verify.</p>
          <div className="mt-2 flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2">
              {m.person.photoUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={m.person.photoUrl} alt={m.person.fullName} className="h-16 w-16 rounded object-cover" />
              )}
              <div>
                <p className="font-medium">{m.person.fullName}</p>
                <p className="text-xs text-[var(--muted)]">Missing-person record</p>
              </div>
            </div>
            <span className="font-semibold">{m.similarity}% similarity</span>
            <div className="flex items-center gap-2">
              {m.foundReport.photoUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={m.foundReport.photoUrl} alt="Found report" className="h-16 w-16 rounded object-cover" />
              )}
              <div>
                <p className="text-sm">Found report</p>
                <p className="text-xs text-[var(--muted)]">{m.foundReport.approxLocation}</p>
              </div>
            </div>
          </div>
          <p className="mt-2 text-xs text-[var(--muted)]">
            Confirming will mark the missing-person record as Found. This never sets Deceased.
          </p>
          <div className="mt-3 flex gap-2">
            <button onClick={() => act(m.id, "confirm")} className="btn-approve">
              Confirm match → mark Found
            </button>
            <button onClick={() => act(m.id, "reject")} className="btn-reject">
              Reject suggestion
            </button>
          </div>
        </li>
      ))}
    </ul>
  );
}

function PendingNotes({ notes, onChange }: { notes: Note[]; onChange: () => void }) {
  async function act(id: string, action: "approve" | "reject") {
    await fetch(`/api/admin/notes/${id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    onChange();
  }

  if (notes.length === 0) return <Empty text="No notes awaiting moderation." />;

  return (
    <ul className="flex flex-col gap-3">
      {notes.map((n) => (
        <li key={n.id} className="rounded border border-[var(--border)] bg-[var(--surface)] p-4">
          <p className="text-sm text-[var(--muted)]">On: {n.person.fullName}</p>
          <p className="mt-1 text-sm">{n.text}</p>
          <div className="mt-3 flex gap-2">
            <button onClick={() => act(n.id, "approve")} className="btn-approve">
              Approve
            </button>
            <button onClick={() => act(n.id, "reject")} className="btn-reject">
              Remove
            </button>
          </div>
        </li>
      ))}
    </ul>
  );
}

function OpenFlags({ flags, onChange }: { flags: Flag[]; onChange: () => void }) {
  async function act(id: string, action: "resolve" | "dismiss") {
    await fetch(`/api/admin/flags/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    onChange();
  }

  if (flags.length === 0) return <Empty text="No open flags." />;

  return (
    <ul className="flex flex-col gap-3">
      {flags.map((f) => (
        <li key={f.id} className="rounded border border-[var(--border)] bg-[var(--surface)] p-4">
          <p className="text-sm text-[var(--muted)]">
            Flag on {f.targetType === "PERSON" ? "person" : "note"}:{" "}
            {f.person?.fullName || f.note?.text?.slice(0, 60) || "unknown"}
          </p>
          <p className="mt-1 text-sm">Reason: {f.reason}</p>
          <p className="mt-1 text-xs text-[var(--muted)]">{format(new Date(f.createdAt), "MMM d, yyyy p")}</p>
          <div className="mt-3 flex gap-2">
            <button onClick={() => act(f.id, "resolve")} className="btn-approve">
              Mark resolved
            </button>
            <button onClick={() => act(f.id, "dismiss")} className="btn-reject">
              Dismiss
            </button>
          </div>
        </li>
      ))}
    </ul>
  );
}

function PendingLostItems({ items, onChange }: { items: LostItem[]; onChange: () => void }) {
  async function moderate(id: string, action: "approve" | "reject") {
    await fetch(`/api/admin/lost-items/${id}/moderate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    onChange();
  }

  if (items.length === 0) return <Empty text="No pending lost-item reports." />;

  return (
    <ul className="flex flex-col gap-3">
      {items.map((item) => {
        const feePaid = item.payments.some((p) => p.status === "PAID");
        return (
          <li key={item.id} className="rounded border border-[var(--border)] bg-[var(--surface)] p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-semibold">
                  {item.itemName} <span className="font-normal text-[var(--muted)]">({item.category})</span>
                </p>
                <p className="text-sm text-[var(--muted)]">
                  {item.lastSeenLocation} {item.lastSeenDate && `· ${format(new Date(item.lastSeenDate), "MMM d, yyyy")}`}
                </p>
                {item.description && <p className="mt-1 text-sm">{item.description}</p>}
                {item.rewardAmountNpr != null && item.rewardAmountNpr > 0 && (
                  <p className="mt-1 text-sm font-medium text-[var(--status-found-fg)]">
                    Reward offered: Rs {item.rewardAmountNpr}
                  </p>
                )}
                {item.contactInfo && <p className="mt-1 text-xs text-[var(--muted)]">Contact: {item.contactInfo}</p>}
                <p className="mt-1 text-xs text-[var(--muted)]">
                  Report fee: {feePaid ? "Paid" : "Not paid yet"} · Submitted{" "}
                  {format(new Date(item.createdAt), "MMM d, yyyy p")}
                </p>
              </div>
              {item.photoUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={item.photoUrl} alt={item.itemName} className="h-20 w-20 rounded object-cover" />
              )}
            </div>
            <div className="mt-3 flex gap-2">
              <button
                onClick={() => moderate(item.id, "approve")}
                disabled={!feePaid}
                className="btn-approve disabled:opacity-40"
                title={feePaid ? undefined : `Waiting on the NPR ${REPORT_FEE_NPR} report fee payment`}
              >
                Approve
              </button>
              <button onClick={() => moderate(item.id, "reject")} className="btn-reject">
                Reject
              </button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function PendingFoundItemReports({ reports, onChange }: { reports: FoundItemReport[]; onChange: () => void }) {
  async function moderate(id: string, action: "approve" | "reject") {
    await fetch(`/api/admin/found-item-reports/${id}/moderate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    onChange();
  }

  if (reports.length === 0) return <Empty text="No pending found-item reports." />;

  return (
    <ul className="flex flex-col gap-3">
      {reports.map((r) => (
        <li key={r.id} className="rounded border border-[var(--border)] bg-[var(--surface)] p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="font-semibold">
                {r.itemName || "(unnamed item)"} {r.category && <span className="font-normal text-[var(--muted)]">({r.category})</span>}
              </p>
              <p className="text-sm text-[var(--muted)]">{r.foundLocation}</p>
              {r.description && <p className="mt-1 text-sm">{r.description}</p>}
              {r.contactInfo && <p className="mt-1 text-xs text-[var(--muted)]">Contact: {r.contactInfo}</p>}
              {r.linkedLostItem && (
                <p className="mt-1 text-xs text-[var(--accent)]">Claims to match: {r.linkedLostItem.itemName}</p>
              )}
            </div>
            {r.photoUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={r.photoUrl} alt="Found item evidence" className="h-20 w-20 rounded object-cover" />
            )}
          </div>
          <div className="mt-3 flex gap-2">
            <button onClick={() => moderate(r.id, "approve")} className="btn-approve">
              Approve
            </button>
            <button onClick={() => moderate(r.id, "reject")} className="btn-reject">
              Reject
            </button>
          </div>
        </li>
      ))}
    </ul>
  );
}

function ItemClaimsAndPayouts({
  claims,
  payouts,
  onChange,
}: {
  claims: ItemClaim[];
  payouts: PayoutOwed[];
  onChange: () => void;
}) {
  async function act(id: string, action: "force-verify" | "reject") {
    await fetch(`/api/admin/item-claims/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    onChange();
  }

  async function markPaid(id: string) {
    await fetch(`/api/admin/item-payments/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "mark-finder-paid" }),
    });
    onChange();
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="font-semibold">Claims awaiting the reporter&apos;s confirmation</h2>
        {claims.length === 0 ? (
          <Empty text="No claims awaiting verification." />
        ) : (
          <ul className="mt-2 flex flex-col gap-3">
            {claims.map((c) => (
              <li key={c.id} className="rounded border border-[var(--border)] bg-[var(--surface)] p-4">
                <p className="text-sm">
                  <span className="font-medium">{c.lostItem.itemName}</span> — claimed found by report{" "}
                  <span className="font-medium">{c.foundReport.itemName || c.foundReport.id}</span>
                </p>
                {c.lostItem.rewardAmountNpr != null && c.lostItem.rewardAmountNpr > 0 && (
                  <p className="mt-1 text-xs text-[var(--status-found-fg)]">
                    Reward offered: Rs {c.lostItem.rewardAmountNpr}
                  </p>
                )}
                <p className="mt-1 text-xs text-[var(--muted)]">
                  Submitted {format(new Date(c.createdAt), "MMM d, yyyy p")}. Normally verified by the
                  reporter via their private link — use these only for support cases.
                </p>
                <div className="mt-3 flex gap-2">
                  <button onClick={() => act(c.id, "force-verify")} className="btn-approve">
                    Force verify → mark returned
                  </button>
                  <button onClick={() => act(c.id, "reject")} className="btn-reject">
                    Reject claim
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div>
        <h2 className="font-semibold">Finder payouts owed (manual — Stripe can&apos;t pay out to Nepal)</h2>
        {payouts.length === 0 ? (
          <Empty text="No payouts currently owed." />
        ) : (
          <ul className="mt-2 flex flex-col gap-3">
            {payouts.map((p) => (
              <li key={p.id} className="rounded border border-[var(--border)] bg-[var(--surface)] p-4">
                <p className="text-sm font-medium">{p.lostItem?.itemName}</p>
                <p className="mt-1 text-sm">
                  Reward Rs {p.amountNpr} → platform Rs {p.platformFeeNpr} → finder owed Rs{" "}
                  {p.finderPayoutNpr}
                </p>
                {p.itemClaim?.foundReport.contactInfo && (
                  <p className="mt-1 text-xs text-[var(--muted)]">
                    Finder contact: {p.itemClaim.foundReport.contactInfo}
                  </p>
                )}
                <div className="mt-3">
                  <button onClick={() => markPaid(p.id)} className="btn-approve">
                    Mark finder paid
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function AllPersons({ persons, onChange }: { persons: Person[]; onChange: () => void }) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [status, setStatus] = useState("MISSING");
  const [note, setNote] = useState("");
  const [verifiedBy, setVerifiedBy] = useState("");
  const [error, setError] = useState<string | null>(null);

  function startEdit(p: Person) {
    setEditingId(p.id);
    setStatus(p.status);
    setNote("");
    setVerifiedBy("");
    setError(null);
  }

  async function save(id: string) {
    setError(null);
    const res = await fetch(`/api/admin/persons/${id}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status, note, verifiedBy: status === "DECEASED" ? verifiedBy : undefined }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Failed to update status.");
      return;
    }
    setEditingId(null);
    onChange();
  }

  if (persons.length === 0) return <Empty text="No approved records yet." />;

  return (
    <ul className="flex flex-col gap-3">
      {persons.map((p) => (
        <li key={p.id} className="rounded border border-[var(--border)] bg-[var(--surface)] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <p className="font-medium">{p.fullName}</p>
              <StatusBadge status={p.status} />
            </div>
            {editingId !== p.id && (
              <button onClick={() => startEdit(p)} className="text-sm text-[var(--accent)] underline">
                Change status
              </button>
            )}
          </div>

          {editingId === p.id && (
            <div className="mt-3 flex flex-col gap-2 rounded border border-[var(--border)] bg-[var(--background)] p-3">
              <label className="text-sm font-medium">
                New status
                <select value={status} onChange={(e) => setStatus(e.target.value)} className="input mt-1">
                  <option value="MISSING">Missing</option>
                  <option value="FOUND">Found</option>
                  <option value="DECEASED">Deceased (requires verification)</option>
                </select>
              </label>
              {status === "DECEASED" && (
                <label className="text-sm font-medium">
                  Verified by (name/role) — required
                  <input
                    value={verifiedBy}
                    onChange={(e) => setVerifiedBy(e.target.value)}
                    className="input mt-1"
                    placeholder="e.g. Admin, coroner report reference, etc."
                  />
                </label>
              )}
              <label className="text-sm font-medium">
                Note (optional)
                <textarea value={note} onChange={(e) => setNote(e.target.value)} className="input mt-1" rows={2} />
              </label>
              {error && <p className="text-sm text-[var(--status-deceased-fg)]">{error}</p>}
              <div className="flex gap-2">
                <button onClick={() => save(p.id)} className="btn-approve">
                  Save
                </button>
                <button onClick={() => setEditingId(null)} className="rounded border border-[var(--border)] px-3 py-1.5 text-sm">
                  Cancel
                </button>
              </div>
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}
