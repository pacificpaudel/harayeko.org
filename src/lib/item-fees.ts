// Flat report fee charged for every LostItem, regardless of reward. NPR 10
// was the originally-requested amount, but it's below Stripe's per-charge
// minimum (~$0.50 equivalent) and processing fees alone would exceed it —
// raised to NPR 100 so the charge clears the minimum with a real margin.
export const REPORT_FEE_NPR = 100;

// Platform's cut of the reward, taken from the finder's payout when a claim
// is verified as returned.
export const REWARD_PLATFORM_FEE_RATE = 0.1;

/**
 * Splits a reward amount into the platform's cut and the finder's payout.
 * The finder's share is paid out manually (see ItemPayment.finderPayoutStatus)
 * since Stripe doesn't support payouts to Nepal-based bank accounts.
 */
export function computeRewardSplit(rewardNpr: number): {
  platformFeeNpr: number;
  finderPayoutNpr: number;
} {
  const platformFeeNpr = Math.round(rewardNpr * REWARD_PLATFORM_FEE_RATE);
  return { platformFeeNpr, finderPayoutNpr: rewardNpr - platformFeeNpr };
}
