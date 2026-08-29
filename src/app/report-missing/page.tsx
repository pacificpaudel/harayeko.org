"use client";

import { useState } from "react";
import Link from "next/link";
import TurnstileWidget from "@/components/TurnstileWidget";
import Field from "@/components/FormField";
import GenderSelect from "@/components/GenderSelect";
import PhotoUploadField from "@/components/PhotoUploadField";

type MatchResult = { foundReportId: string; photoUrl: string | null; similarity: number };

export default function ReportMissingPage() {
  const [acknowledged, setAcknowledged] = useState(false);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    matchFound: boolean;
    matches: MatchResult[];
    noFaceDetected: boolean;
  } | null>(null);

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
      const res = await fetch("/api/persons", { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Submission failed. / पेश गर्न असफल भयो।");
        setSubmitting(false);
        return;
      }
      setResult({
        matchFound: Boolean(data.matchFound),
        matches: data.matches ?? [],
        noFaceDetected: Boolean(data.noFaceDetected),
      });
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
          <h1 className="text-xl font-bold text-[var(--status-found-fg)]">
            Report submitted for review.
          </h1>
          <p className="text-sm text-[var(--status-found-fg)]">रिपोर्ट समीक्षाको लागि पेश गरियो।</p>
          <p className="mt-2 text-sm">
            A moderator will review this report before it appears publicly.
            <br />
            एक मोडरेटरले सार्वजनिक रूपमा देखिनु अघि यो रिपोर्ट समीक्षा गर्नेछन्।
          </p>
        </div>

        {result.noFaceDetected ? (
          <div className="mt-4 rounded border border-[var(--border)] bg-[var(--background)] p-4 text-center">
            <p className="text-sm text-[var(--muted)]">
              No face could be automatically detected in the photo — it was still saved, but AI
              matching could not run.
              <br />
              फोटोमा अनुहार स्वचालित रूपमा पत्ता लगाउन सकिएन — फोटो सुरक्षित गरियो, तर एआई मिलान चलाउन
              सकिएन।
            </p>
          </div>
        ) : (
          <div
            className={`mt-4 rounded border p-4 text-center ${
              result.matchFound
                ? "border-[var(--nepal-green)] bg-[var(--status-found-bg)]"
                : "border-[var(--border)] bg-[var(--background)]"
            }`}
          >
            <p className="text-lg font-bold">
              {result.matchFound ? "Match Found" : "No Match Found"}
            </p>
            <p className="text-sm text-[var(--muted)]">
              {result.matchFound ? "मिलान भेटियो" : "कुनै मिलान भेटिएन"}
            </p>
            <p className="mt-2 text-xs text-[var(--muted)]">
              {result.matchFound
                ? "The uploaded photo has a possible match with an existing found-person report. A moderator will verify and reach out."
                : "No existing found-person report currently matches this photo. We will keep checking automatically as new reports come in."}
            </p>
          </div>
        )}

        {result.matches.length > 0 && (
          <div className="mt-6">
            <h2 className="font-semibold">Possible matches — please verify</h2>
            <p className="mt-1 text-sm text-[var(--muted)]">
              These are AI-suggested possibilities based on visual similarity only. They are{" "}
              <strong>not confirmed identifications</strong>.
            </p>
            <ul className="mt-3 flex flex-col gap-2">
              {result.matches.map((m) => (
                <li
                  key={m.foundReportId}
                  className="flex items-center justify-between rounded border border-[var(--border)] bg-[var(--surface)] p-3"
                >
                  <div className="flex items-center gap-3">
                    {m.photoUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={m.photoUrl} alt="Found report" className="h-12 w-12 rounded object-cover" />
                    )}
                    <p className="text-xs text-[var(--muted)]">Possible match — please verify.</p>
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
      <h1 className="text-2xl font-bold">Report a Missing Person</h1>
      <p className="text-sm font-medium text-[var(--muted)]">हराएको व्यक्ति रिपोर्ट गर्नुहोस्</p>
      <p className="mt-2 rounded border border-[var(--status-missing-border)] bg-[var(--status-missing-bg)] p-3 text-sm text-[var(--status-missing-fg)]">
        Please only submit information about a real missing person. False reports can seriously
        harm people and families.
        <br />
        कृपया साँचो हराएको व्यक्तिको बारेमा मात्र जानकारी पेश गर्नुहोस्। झूटा रिपोर्टले व्यक्ति र
        परिवारलाई गम्भीर हानि पुर्‍याउन सक्छ।
      </p>
      <p className="mt-2 rounded border border-[var(--border)] bg-[var(--background)] p-3 text-xs text-[var(--muted)]">
        For safety, the IP address of the mobile device or computer used to submit this form is
        recorded and may be used to identify and track misuse.
        <br />
        सुरक्षाका लागि, यो फारम पेश गर्न प्रयोग गरिएको उपकरणको आईपी ठेगाना रेकर्ड गरिन्छ र दुरुपयोग
        पहिचान गर्न प्रयोग हुन सक्छ।
      </p>

      <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-4">
        <Field label="Full name" labelNe="पूरा नाम" required>
          <input name="fullName" required maxLength={120} className="input" />
        </Field>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Age" labelNe="उमेर">
            <input name="age" type="number" min={0} max={130} className="input" />
          </Field>
          <Field label="Gender" labelNe="लिङ्ग" required>
            <GenderSelect name="gender" required />
          </Field>
        </div>

        <Field label="Photo" labelNe="फोटो" required>
          <PhotoUploadField name="photo" />
        </Field>

        <Field label="Last known location" labelNe="अन्तिम ज्ञात स्थान">
          <input name="lastKnownLocation" maxLength={200} className="input" />
        </Field>

        <Field label="Date last seen" labelNe="अन्तिम देखिएको मिति">
          <input name="lastSeenDate" type="date" className="input" />
        </Field>

        <Field label="Clothing / physical description" labelNe="पहिरन / शारीरिक विवरण">
          <textarea name="description" maxLength={2000} rows={3} className="input" />
        </Field>

        <Field label="Additional identifying information" labelNe="थप पहिचान जानकारी">
          <textarea name="additionalInfo" maxLength={2000} rows={3} className="input" />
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

        <TurnstileWidget onVerify={setCaptchaToken} />

        <label className="flex items-start gap-2 text-sm">
          <input
            type="checkbox"
            checked={acknowledged}
            onChange={(e) => setAcknowledged(e.target.checked)}
            className="mt-1"
            required
          />
          <span>
            I confirm this is a genuine report about a real missing person.
            <br />
            <span className="text-[var(--muted)]">
              म पुष्टि गर्दछु कि यो साँचो हराएको व्यक्तिको बारेमा वास्तविक रिपोर्ट हो।
            </span>
          </span>
        </label>

        {error && <p className="text-sm text-[var(--status-deceased-fg)]">{error}</p>}

        <button
          type="submit"
          disabled={submitting || !acknowledged}
          className="rounded bg-[var(--accent)] px-4 py-2 font-medium text-[var(--accent-foreground)] disabled:opacity-50"
        >
          {submitting ? "Submitting… / पेश गर्दै..." : "Submit Report / रिपोर्ट पेश गर्नुहोस्"}
        </button>
      </form>
    </div>
  );
}
