import Link from "next/link";

export default function UrgentNoticeBar() {
  return (
    <div className="border-b border-[var(--nepal-crimson)] bg-[var(--status-deceased-bg)]">
      <div className="mx-auto flex w-full max-w-6xl flex-col items-center gap-2 px-4 py-3 text-center sm:flex-row sm:justify-between sm:text-left">
        <p className="text-sm font-medium text-[var(--status-deceased-fg)]">
          <span aria-hidden="true">❗</span> <strong>अत्यन्त जरुरी सूचना:</strong> रासुवा
          जिल्लामा आएको बाढी पीडितहरूले तुरुन्त आफ्ना हराएका आफन्तको विवरण यसमा भर्नुहोला।
          <br />
          <span aria-hidden="true">❗</span> <strong>URGENT NOTICE:</strong> Those affected by the
          flood in Rasuwa district should immediately fill in the details of their missing family
          members here.
        </p>
        <Link
          href="/report-missing"
          className="shrink-0 rounded border border-[var(--nepal-crimson)] bg-[var(--nepal-crimson)] px-3 py-2 text-sm font-medium text-white hover:opacity-90"
        >
          Report Now / अहिले नै रिपोर्ट गर्नुहोस्
        </Link>
      </div>
    </div>
  );
}
