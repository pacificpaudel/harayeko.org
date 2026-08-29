"use client";

import { useState } from "react";
import Link from "next/link";
import TurnstileWidget from "@/components/TurnstileWidget";
import Field from "@/components/FormField";
import GenderSelect from "@/components/GenderSelect";
import ConditionSelect from "@/components/ConditionSelect";
import PhotoUploadField from "@/components/PhotoUploadField";

type MissingPerson = { id: string; fullName: string; lastKnownLocation: string | null };
type MatchResult = { personId: string; fullName: string; photoUrl: string | null; similarity: number };

export default function ReportFoundForm({ missingPersons }: { missingPersons: MissingPerson[] }) {
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ matches: MatchResult[]; noFaceDetected: boolean } | null>(
    null
  );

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
    if (!(photo instanceof File) || photo.size === 0) {
      setError("Please add a photo. / कृपया फोटो थप्नुहोस्।");
      return;
    }

    formData.set("captchaToken", captchaToken);

    setSubmitting(true);
    try {
      const res = await fetch("/api/found-reports", { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Submission failed. / पेश गर्न असफल भयो।");
        setSubmitting(false);
        return;
      }
      setResult({ matches: data.matches ?? [], noFaceDetected: Boolean(data.noFaceDetected) });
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

        {result.noFaceDetected && (
          <p className="mt-4 text-sm text-[var(--muted)]">
            No face could be automatically detected in the photo — it was still saved, but AI
            matching could not run.
            <br />
            फोटोमा अनुहार स्वचालित रूपमा पत्ता लगाउन सकिएन — फोटो सुरक्षित गरियो, तर एआई मिलान चलाउन
            सकिएन।
          </p>
        )}

        <div
          className={`mt-4 rounded border p-4 text-center ${
            result.matches.length > 0
              ? "border-[var(--nepal-green)] bg-[var(--status-found-bg)]"
              : "border-[var(--border)] bg-[var(--background)]"
          }`}
        >
          <p className="text-lg font-bold">{result.matches.length > 0 ? "Match Found" : "No Match Found"}</p>
          <p className="text-sm text-[var(--muted)]">
            {result.matches.length > 0 ? "मिलान भेटियो" : "कुनै मिलान भेटिएन"}
          </p>
        </div>

        {result.matches.length > 0 && (
          <div className="mt-6">
            <h2 className="font-semibold">Possible matches — please verify</h2>
            <p className="mt-1 text-sm text-[var(--muted)]">
              These are AI-suggested possibilities based on visual similarity only. They are{" "}
              <strong>not confirmed identifications</strong>. A moderator will review each one
              before any status changes.
            </p>
            <ul className="mt-3 flex flex-col gap-2">
              {result.matches.map((m) => (
                <li
                  key={m.personId}
                  className="flex items-center justify-between rounded border border-[var(--border)] bg-[var(--surface)] p-3"
                >
                  <div className="flex items-center gap-3">
                    {m.photoUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={m.photoUrl} alt={m.fullName} className="h-12 w-12 rounded object-cover" />
                    )}
                    <div>
                      <Link href={`/person/${m.personId}`} className="font-medium text-[var(--accent)] underline">
                        {m.fullName}
                      </Link>
                      <p className="text-xs text-[var(--muted)]">Possible match found — please verify.</p>
                    </div>
                  </div>
                  <span className="text-sm font-semibold">{m.similarity}% similarity</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <Link href="/" className="mt-6 inline-block font-medium text-[var(--accent)] underline">
          Back to homepage / गृहपृष्ठमा फर्कनुहोस्
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-bold">Report Someone Found</h1>
      <p className="text-sm font-medium text-[var(--muted)]">भेटिएको व्यक्ति रिपोर्ट गर्नुहोस्</p>
      <p className="mt-2 text-sm text-[var(--muted)]">
        Uploading a photo lets us run AI-assisted matching against existing missing-person reports.
        Any match shown is a suggestion only — never treated as confirmed identification.
        <br />
        फोटो अपलोड गर्नाले हामीलाई हराएको व्यक्तिको रिपोर्टहरूसँग एआई-सहायता प्राप्त मिलान चलाउन दिन्छ।
        देखाइएको कुनै पनि मिलान केवल सुझाव मात्र हो — कहिल्यै पुष्टि गरिएको पहिचान मानिँदैन।
      </p>
      <p className="mt-2 rounded border border-[var(--border)] bg-[var(--background)] p-3 text-xs text-[var(--muted)]">
        For safety, the IP address of the mobile device or computer used to submit this form is
        recorded and may be used to identify and track misuse.
        <br />
        सुरक्षाका लागि, यो फारम पेश गर्न प्रयोग गरिएको उपकरणको आईपी ठेगाना रेकर्ड गरिन्छ र दुरुपयोग
        पहिचान गर्न प्रयोग हुन सक्छ।
      </p>

      <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-4">
        <Field label="Upload photo" labelNe="फोटो अपलोड गर्नुहोस्" required>
          <PhotoUploadField name="photo" />
        </Field>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Approximate age" labelNe="अनुमानित उमेर">
            <input name="approxAge" type="number" min={0} max={130} className="input" />
          </Field>
          <Field label="Gender" labelNe="लिङ्ग" required>
            <GenderSelect name="gender" required />
          </Field>
        </div>

        <Field
          label="Is the person alive or deceased?"
          labelNe="व्यक्ति जीवित छ वा मृत्यु भएको छ?"
          required
        >
          <ConditionSelect name="personCondition" required />
        </Field>

        <Field label="Approximate location" labelNe="अनुमानित स्थान">
          <input name="approxLocation" maxLength={200} className="input" />
        </Field>

        <Field label="Date/time found" labelNe="भेटिएको मिति/समय">
          <input name="foundAt" type="datetime-local" className="input" />
        </Field>

        <Field label="Description" labelNe="विवरण">
          <textarea name="description" maxLength={2000} rows={3} className="input" />
        </Field>

        <Field label="Notes" labelNe="टिप्पणी">
          <textarea name="notes" maxLength={2000} rows={3} className="input" />
        </Field>

        <Field
          label="Contact information"
          labelNe="सम्पर्क जानकारी"
          required
          hint="Kept private — used by moderators only."
          hintNe="गोप्य राखिनेछ — मोडरेटरहरूले मात्र प्रयोग गर्नेछन्।"
        >
          <input name="contactInfo" required maxLength={500} className="input" />
        </Field>

        <Field
          label="Reference an existing missing-person report (optional)"
          labelNe="हराएको व्यक्तिको रिपोर्टसँग लिङ्क गर्नुहोस् (वैकल्पिक)"
        >
          <select name="linkedPersonId" className="input">
            <option value="">— None / कुनै पनि होइन —</option>
            {missingPersons.map((p) => (
              <option key={p.id} value={p.id}>
                {p.fullName}
                {p.lastKnownLocation ? ` (${p.lastKnownLocation})` : ""}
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
