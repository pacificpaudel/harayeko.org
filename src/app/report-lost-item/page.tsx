"use client";

import { useState } from "react";
import TurnstileWidget from "@/components/TurnstileWidget";
import Field from "@/components/FormField";
import CategorySelect from "@/components/CategorySelect";
import PhotoUploadField from "@/components/PhotoUploadField";
import { REPORT_FEE_NPR } from "@/lib/item-fees";

export default function ReportLostItemPage() {
  const [acknowledged, setAcknowledged] = useState(false);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
      const res = await fetch("/api/lost-items/checkout", { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Submission failed. / पेश गर्न असफल भयो।");
        setSubmitting(false);
        return;
      }
      window.location.href = data.checkoutUrl;
    } catch {
      setError("Something went wrong. Please try again. / केही गडबड भयो। कृपया पुनः प्रयास गर्नुहोस्।");
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-bold">Report a Lost Item</h1>
      <p className="text-sm font-medium text-[var(--muted)]">हराएको सामान रिपोर्ट गर्नुहोस्</p>
      <p className="mt-2 rounded border border-[var(--status-missing-border)] bg-[var(--status-missing-bg)] p-3 text-sm text-[var(--status-missing-fg)]">
        Please only submit information about a real lost item. False reports can seriously harm
        people.
        <br />
        कृपया साँचो हराएको सामानको बारेमा मात्र जानकारी पेश गर्नुहोस्। झूटा रिपोर्टले हानि पुर्‍याउन सक्छ।
      </p>
      <p className="mt-2 rounded border border-[var(--border)] bg-[var(--background)] p-3 text-xs text-[var(--muted)]">
        A flat NPR {REPORT_FEE_NPR} report fee applies to every listing, paid next via Stripe — this
        is non-refundable, including if the report is not approved. If you offer a reward,
        harayeko.org keeps 10% of it when the item is confirmed returned; the finder receives the
        rest. For safety, the IP address used to submit this form is also recorded.
        <br />
        हरेक सूचीमा एनपीआर {REPORT_FEE_NPR} शुल्क लाग्छ, जुन फिर्ता हुँदैन। इनाम प्रस्ताव गर्नुभयो भने,
        सामान फिर्ता पुष्टि भएपछि harayeko.org ले त्यसको १०% राख्छ।
      </p>

      <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-4">
        <Field label="Item name" labelNe="सामानको नाम" required>
          <input name="itemName" required maxLength={120} className="input" />
        </Field>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Category" labelNe="श्रेणी" required>
            <CategorySelect name="category" required />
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

        <Field label="Last seen location" labelNe="अन्तिम देखिएको स्थान">
          <input name="lastSeenLocation" maxLength={200} className="input" />
        </Field>

        <Field label="Date last seen" labelNe="अन्तिम देखिएको मिति">
          <input name="lastSeenDate" type="date" className="input" />
        </Field>

        <Field
          label="Reward offered (NPR, optional)"
          labelNe="इनाम (एनपीआर, वैकल्पिक)"
          hint="harayeko.org keeps 10% of this when the item is confirmed returned."
          hintNe="सामान फिर्ता पुष्टि भएपछि यसको १०% harayeko.org ले राख्छ।"
        >
          <input name="rewardAmountNpr" type="number" min={0} step={1} className="input" />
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
            I confirm this is a genuine report and understand the report fee is non-refundable.
            <br />
            <span className="text-[var(--muted)]">
              म पुष्टि गर्दछु कि यो साँचो रिपोर्ट हो र रिपोर्ट शुल्क फिर्ता हुँदैन भन्ने बुझेको छु।
            </span>
          </span>
        </label>

        {error && <p className="text-sm text-[var(--status-deceased-fg)]">{error}</p>}

        <button
          type="submit"
          disabled={submitting || !acknowledged}
          className="rounded bg-[var(--accent)] px-4 py-2 font-medium text-[var(--accent-foreground)] disabled:opacity-50"
        >
          {submitting ? "Redirecting to payment… / भुक्तानीमा लैजाँदै..." : `Continue to Payment (Rs ${REPORT_FEE_NPR}) / भुक्तानीमा जानुहोस्`}
        </button>
      </form>
    </div>
  );
}
