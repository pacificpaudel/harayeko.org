import { notFound } from "next/navigation";
import { format } from "date-fns";
import { prisma } from "@/lib/prisma";
import StatusBadge from "@/components/StatusBadge";
import AddNoteForm from "@/components/AddNoteForm";
import FlagButton from "@/components/FlagButton";

export const dynamic = "force-dynamic";

export default async function PersonDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const person = await prisma.person.findUnique({
    where: { id },
    include: {
      notes: { where: { moderationStatus: "APPROVED" }, orderBy: { createdAt: "asc" } },
      statusEvents: { orderBy: { createdAt: "asc" } },
    },
  });

  if (!person || person.moderationStatus !== "APPROVED") {
    notFound();
  }

  return (
    <div className="mx-auto max-w-3xl">
      <div className="flex flex-col gap-6 sm:flex-row">
        <div className="h-48 w-48 shrink-0 overflow-hidden rounded border border-[var(--border)] bg-[var(--surface)]">
          {person.photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={person.photoUrl} alt={person.fullName} className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-sm text-[var(--muted)]">
              No photo
            </div>
          )}
        </div>

        <div className="flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold">{person.fullName}</h1>
            {person.isDemo && (
              <span className="rounded bg-[var(--background)] px-1.5 py-0.5 text-[10px] font-medium uppercase text-[var(--muted)]">
                Demo data
              </span>
            )}
          </div>
          <div className="mt-2">
            <StatusBadge status={person.status} />
          </div>

          {person.status === "DECEASED" && person.deceasedVerifiedBy && (
            <p className="mt-2 text-xs text-[var(--muted)]">
              Verified by {person.deceasedVerifiedBy}
              {person.deceasedVerifiedAt ? ` on ${format(new Date(person.deceasedVerifiedAt), "MMM d, yyyy")}` : ""}
              . This status was confirmed through human review, not inferred by AI.
            </p>
          )}

          <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
            {person.age != null && (
              <>
                <dt className="text-[var(--muted)]">Age</dt>
                <dd>{person.age}</dd>
              </>
            )}
            {person.gender && (
              <>
                <dt className="text-[var(--muted)]">Gender</dt>
                <dd>{person.gender}</dd>
              </>
            )}
            {person.lastKnownLocation && (
              <>
                <dt className="text-[var(--muted)]">Last seen</dt>
                <dd>{person.lastKnownLocation}</dd>
              </>
            )}
            {person.lastSeenDate && (
              <>
                <dt className="text-[var(--muted)]">Last seen date</dt>
                <dd>{format(new Date(person.lastSeenDate), "MMMM d, yyyy")}</dd>
              </>
            )}
          </dl>

          <div className="mt-3">
            <FlagButton targetType="PERSON" personId={person.id} />
          </div>
        </div>
      </div>

      {person.description && (
        <section className="mt-8">
          <h2 className="font-semibold">Description</h2>
          <p className="mt-1 whitespace-pre-wrap text-sm">{person.description}</p>
        </section>
      )}

      {person.additionalInfo && (
        <section className="mt-4">
          <h2 className="font-semibold">Additional identifying information</h2>
          <p className="mt-1 whitespace-pre-wrap text-sm">{person.additionalInfo}</p>
        </section>
      )}

      <section className="mt-8">
        <h2 className="font-semibold">Status history</h2>
        <ol className="mt-2 flex flex-col gap-1 border-l-2 border-[var(--border)] pl-4 text-sm">
          {person.statusEvents.map((ev) => (
            <li key={ev.id} className="relative">
              <span className="font-medium">{format(new Date(ev.createdAt), "MMM d, yyyy")}</span>{" "}
              — <StatusBadge status={ev.status} /> {ev.note && <span className="text-[var(--muted)]">{ev.note}</span>}
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-8">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">Notes</h2>
        </div>
        <ul className="mt-3 flex flex-col gap-3">
          {person.notes.length === 0 && (
            <li className="text-sm text-[var(--muted)]">No community notes yet.</li>
          )}
          {person.notes.map((note) => (
            <li key={note.id} className="rounded border border-[var(--border)] bg-[var(--surface)] p-3">
              <p className="text-xs text-[var(--muted)]">{format(new Date(note.createdAt), "MMMM d, yyyy")}</p>
              <p className="mt-1 whitespace-pre-wrap text-sm">{note.text}</p>
              {note.photoUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={note.photoUrl} alt="Note evidence" className="mt-2 h-32 w-32 rounded object-cover" />
              )}
              <div className="mt-2">
                <FlagButton targetType="NOTE" noteId={note.id} />
              </div>
            </li>
          ))}
        </ul>
        <div className="mt-4">
          <AddNoteForm personId={person.id} />
        </div>
      </section>
    </div>
  );
}
