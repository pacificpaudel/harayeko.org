import Link from "next/link";

export default function SubmittedPage() {
  return (
    <div className="mx-auto max-w-lg rounded border border-[var(--status-found-border)] bg-[var(--status-found-bg)] p-6 text-center">
      <h1 className="text-xl font-bold text-[var(--status-found-fg)]">Report submitted for review.</h1>
      <p className="mt-2 text-sm text-[var(--foreground)]">
        Thank you. A moderator will review this report before it appears publicly.
      </p>
      <Link href="/" className="mt-4 inline-block font-medium text-[var(--accent)] underline">
        Back to homepage
      </Link>
    </div>
  );
}
