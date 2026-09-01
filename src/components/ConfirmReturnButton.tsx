"use client";

import { useState } from "react";

export default function ConfirmReturnButton({
  lostItemId,
  claimId,
  token,
  rewardAmountNpr,
}: {
  lostItemId: string;
  claimId: string;
  token: string;
  rewardAmountNpr: number | null;
}) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function confirm() {
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(`/api/lost-items/${lostItemId}/confirm-return`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, claimId }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Something went wrong. Please try again.");
        setSubmitting(false);
        return;
      }
      if (data.checkoutUrl) {
        window.location.href = data.checkoutUrl;
        return;
      }
      window.location.reload();
    } catch {
      setError("Something went wrong. Please try again.");
      setSubmitting(false);
    }
  }

  const hasReward = rewardAmountNpr != null && rewardAmountNpr > 0;

  return (
    <div>
      <button onClick={confirm} disabled={submitting} className="btn-approve disabled:opacity-50">
        {submitting
          ? "Confirming…"
          : hasReward
            ? `Confirm — I received my item (pay reward, Rs ${rewardAmountNpr})`
            : "Confirm — I received my item"}
      </button>
      {error && <p className="mt-2 text-sm text-[var(--status-deceased-fg)]">{error}</p>}
    </div>
  );
}
