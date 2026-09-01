"use client";

import { useState } from "react";
import Link from "next/link";
import TurnstileWidget from "@/components/TurnstileWidget";
import Field from "@/components/FormField";
import CategorySelect from "@/components/CategorySelect";
import PhotoUploadField from "@/components/PhotoUploadField";

type OpenLostItem = { id: string; itemName: string; category: string; lastSeenLocation: string | null };
type MatchResult = { lostItemId: string; itemName: string; photoUrl: string | null; similarity: number };

export default function ReportFoundItemForm({
  openLostItems,
  defaultLinkedLostItemId,
}: {
  openLostItems: OpenLostItem[];
  defaultLinkedLostItemId: string;
}) {
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ linked: boolean; matches: MatchResult[] } | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (!captchaToken) {
      setError("Please complete the CAPTCHA challenge. / कृपया क्याप्चा पूरा गर्नुहोस्।");
      return;
    }

    const form = e.currentTarget;
    const formData = new FormData(form);

    const photo = formData.get("photo");
    const description = (formData.get("description") as string | null)?.trim();
    if (!(photo instanceof File && photo.size > 0) && !description) {
      setError("Please add a description or a photo. / कृपया विवरण वा फोटो थप्नुहोस्।");
      return;
    }

    formData.set("captchaToken", captchaToken);

    setSubmitting(true);
    try {
      const res = await fetch("/api/found-item-reports", { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Submission failed. / पेश गर्न असफल भयो।");
        setSubmitting(false);
        return;
      }
      setResult({ linked: Boolean(data.linked), matches: data.matches ?? [] });
    } catch {
      setError("Something went wrong. Please try again. / केही गडबड भयो। कृपया पुनः प्रयास गर्नुहोस्।");
    } finally {
      setSubmitting(false);
    }
  }

  if (result) {
    return (
      <div className="mx-auto max-w-2xl">
        <div className="rounded border border-[var(--status-found-border)] bg-[var(--status-found-bg)] p-6 text-center">
          <h1 className="text-xl font-bold text-[var(--status-found-fg)]">Report submitted for review.</h1>
          <p className="text-sm text-[var(--status-found-fg)]">रिपोर्ट समीक्षाको लागि पेश गरियो।</p>
          <p className="mt-2 text-sm">
            A moderator will review this report before any action is taken.
            <br />
            कुनै कारबाही गर्नु अघि मोडरेटरले यो रिपोर्ट समीक्षा गर्नेछन्।
          </p>
        </div>

        {result.linked && (
          <p className="mt-4 rounded border border-[var(--nepal-green)] bg-[var(--status-found-bg)] p-3 text-center text-sm text-[var(--status-found-fg)]">
            Linked to the lost-item report you selected. Its reporter will see your contact details on
            their private confirmation page once approved.
          </p>
        )}

        {result.matches.length > 0 && (
          <div className="mt-6">
            <h2 className="font-semibold">Possible matches — please verify</h2>
            <p className="mt-1 text-sm text-[var(--muted)]">
              These are suggested possibilities based on category/description similarity only. They
              are <strong>not confirmed matches</strong> — resubmit and select one from the dropdown
              if it&apos;s the right item.
            </p>
            <ul className="mt-3 flex flex-col gap-2">
              {result.matches.map((m) => (
                <li
                  key={m.lostItemId}
                  className="flex items-center justify-between rounded border border-[var(--border)] bg-[var(--surface)] p-3"
                >
                  <div className="flex items-center gap-3">
                    {m.photoUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={m.photoUrl} alt={m.itemName} className="h-12 w-12 rounded object-cover" />
                    )}
                    <Link href={`/lost-and-found/${m.lostItemId}`} className="font-medium text-[var(--accent)] underline">
                      {m.itemName}
                    </Link>
                  </div>
                  <span className="text-sm font-semibold">{m.similarity}% match</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <Link href="/lost-and-found" className="mt-6 inline-block font-medium text-[var(--accent)] underline">
          Back to Lost &amp; Found / फर्कनुहोस्
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-bold">Report a Found Item</h1>
      <p className="text-sm font-medium text-[var(--muted)]">भेटिएको सामान रिपोर्ट गर्नुहोस्</p>
      <p className="mt-2 text-sm text-[var(--muted)]">
        If you can link this to a specific lost-item listing below, its reporter will see your
        contact details on their private page so you can arrange the handover and any reward.
        <br />
        तपाईंले तलको कुनै हराएको सामान सूचीसँग लिङ्क गर्न सक्नुभयो भने, रिपोर्ट गर्नेले तपाईंको सम्पर्क विवरण
        देख्नेछन्।
      </p>
      <p className="mt-2 rounded border border-[var(--border)] bg-[var(--background)] p-3 text-xs text-[var(--muted)]">
        For safety, the IP address of the mobile device or computer used to submit this form is
        recorded and may be used to identify and track misuse.
        <br />
        सुरक्षाका लागि, यो फारम पेश गर्न प्रयोग गरिएको उपकरणको आईपी ठेगाना रेकर्ड गरिन्छ र दुरुपयोग
        पहिचान गर्न प्रयोग हुन सक्छ।
      </p>

      <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-4">
        <Field label="Item name" labelNe="सामानको नाम">
          <input name="itemName" maxLength={120} className="input" />
        </Field>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Category" labelNe="श्रेणी">
            <CategorySelect name="category" />
          </Field>
          <Field label="Color" labelNe="रङ">
            <input name="color" maxLength={60} className="input" />
          </Field>
        </div>

        <Field label="Photo" labelNe="फोटो" hint="Description or photo is required" hintNe="विवरण वा फोटो आवश्यक छ">
          <PhotoUploadField name="photo" />
        </Field>

        <Field label="Description" labelNe="विवरण">
          <textarea name="description" maxLength={2000} rows={3} className="input" />
        </Field>

        <Field label="Where found" labelNe="कहाँ भेटियो">
          <input name="foundLocation" maxLength={200} className="input" />
        </Field>

        <Field label="Date/time found" labelNe="भेटिएको मिति/समय">
          <input name="foundAt" type="datetime-local" className="input" />
        </Field>

        <Field
          label="Contact information"
          labelNe="सम्पर्क जानकारी"
          required
          hint="Shared only with the lost-item reporter (if linked) and moderators."
          hintNe="लिङ्क गरिएको भए हराउने व्यक्ति र मोडरेटरहरूसँग मात्र साझा गरिन्छ।"
        >
          <input name="contactInfo" required maxLength={500} className="input" />
        </Field>

        <Field
          label="Which lost-item report is this? (optional)"
          labelNe="कुन हराएको सामान सूचीसँग मिल्छ? (वैकल्पिक)"
        >
          <select name="linkedLostItemId" defaultValue={defaultLinkedLostItemId} className="input">
            <option value="">— None / कुनै पनि होइन —</option>
            {openLostItems.map((li) => (
              <option key={li.id} value={li.id}>
                {li.itemName} ({li.category})
                {li.lastSeenLocation ? ` — ${li.lastSeenLocation}` : ""}
              </option>
            ))}
          </select>
        </Field>

        <TurnstileWidget onVerify={setCaptchaToken} />

        {error && <p className="text-sm text-[var(--status-deceased-fg)]">{error}</p>}

        <button
          type="submit"
          disabled={submitting}
          className="rounded bg-[var(--accent)] px-4 py-2 font-medium text-[var(--accent-foreground)] disabled:opacity-50"
        >
          {submitting ? "Submitting… / पेश गर्दै..." : "Submit Report / रिपोर्ट पेश गर्नुहोस्"}
        </button>
      </form>
    </div>
  );
}
