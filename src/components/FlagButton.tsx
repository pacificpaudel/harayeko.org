"use client";

import { useState } from "react";

export default function FlagButton({
  targetType,
  personId,
  noteId,
}: {
  targetType: "PERSON" | "NOTE";
  personId?: string;
  noteId?: string;
}) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  async function submit() {
    if (!reason.trim()) return;
    setSubmitting(true);
    try {
      await fetch("/api/flags", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetType, personId, noteId, reason }),
      });
      setDone(true);
    } finally {
      setSubmitting(false);
    }
  }

  if (done) {
    return (
      <span className="text-xs text-[var(--muted)]">
        Reported — thank you. / रिपोर्ट गरियो — धन्यवाद।
      </span>
    );
  }

  if (!open) {
    return (
      <button onClick={() => setOpen(true)} className="text-xs text-[var(--muted)] underline">
        Report / flag <span className="text-[var(--muted)]">/ रिपोर्ट गर्नुहोस्</span>
      </button>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <input
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        placeholder="Why are you flagging this? / तपाईं यसलाई किन फ्ल्याग गर्दै हुनुहुन्छ?"
        className="rounded border border-[var(--border)] px-2 py-1 text-xs"
      />
      <button
        onClick={submit}
        disabled={submitting}
        className="text-xs font-medium text-[var(--accent)] underline disabled:opacity-50"
      >
        Submit / पेश गर्नुहोस्
      </button>
    </div>
  );
}
