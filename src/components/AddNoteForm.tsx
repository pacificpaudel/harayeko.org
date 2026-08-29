"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import TurnstileWidget from "@/components/TurnstileWidget";

export default function AddNoteForm({ personId }: { personId: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    if (!captchaToken) {
      setError("Please complete the CAPTCHA challenge. / कृपया क्याप्चा पूरा गर्नुहोस्।");
      return;
    }
    const form = e.currentTarget;
    const formData = new FormData(form);
    formData.set("captchaToken", captchaToken);

    setSubmitting(true);
    try {
      const res = await fetch(`/api/persons/${personId}/notes`, { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Submission failed.");
        setSubmitting(false);
        return;
      }
      setMessage(data.message);
      form.reset();
      setCaptchaToken(null);
      router.refresh();
    } catch {
      setError("Something went wrong. Please try again. / केही गडबड भयो। कृपया पुनः प्रयास गर्नुहोस्।");
    } finally {
      setSubmitting(false);
    }
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="rounded border border-[var(--accent)] px-3 py-1.5 text-sm font-medium text-[var(--accent)] hover:bg-[var(--background)]"
      >
        Add Information / जानकारी थप्नुहोस्
      </button>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="mt-3 flex flex-col gap-3 rounded border border-[var(--border)] bg-[var(--surface)] p-4">
      <label className="flex flex-col gap-1 text-sm font-medium">
        <span>
          Information <span className="font-normal text-[var(--muted)]">/ जानकारी</span>
        </span>
        <textarea
          name="text"
          required
          maxLength={2000}
          rows={3}
          className="input"
          placeholder="What did you see or learn? / तपाईंले के देख्नुभयो वा थाहा पाउनुभयो?"
        />
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium">
        <span>
          Photo/evidence (optional){" "}
          <span className="font-normal text-[var(--muted)]">/ फोटो/प्रमाण (वैकल्पिक)</span>
        </span>
        <input name="photo" type="file" accept="image/jpeg,image/png,image/webp" className="input" />
      </label>
      <TurnstileWidget onVerify={setCaptchaToken} />
      {error && <p className="text-sm text-[var(--status-deceased-fg)]">{error}</p>}
      {message && <p className="text-sm text-[var(--status-found-fg)]">{message}</p>}
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={submitting}
          className="rounded bg-[var(--accent)] px-3 py-1.5 text-sm font-medium text-[var(--accent-foreground)] disabled:opacity-50"
        >
          {submitting ? "Submitting… / पेश गर्दै..." : "Submit / पेश गर्नुहोस्"}
        </button>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="rounded border border-[var(--border)] px-3 py-1.5 text-sm"
        >
          Cancel / रद्द गर्नुहोस्
        </button>
      </div>
    </form>
  );
}
