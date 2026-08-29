export default function SiteFooter() {
  return (
    <footer className="border-t border-[var(--border)] bg-[var(--surface)]">
      <div className="nepal-flag-bar" />
      <div className="mx-auto max-w-6xl px-4 py-3 text-xs leading-snug text-[var(--muted)]">
        <div className="grid grid-cols-1 gap-x-8 gap-y-2 sm:grid-cols-2">
          <div className="space-y-1.5">
            <p>
              <strong>Information on this website is community submitted and may not be verified.</strong>{" "}
              Do not rely on this website as a substitute for contacting emergency services or law
              enforcement. For emergencies, contact your local authorities immediately.
            </p>
            <p>
              AI-assisted photo matching only ever produces suggestions for human review — it never
              confirms an identity and never determines that a person is deceased.
            </p>
            <p>
              Website:{" "}
              <a href="https://harayeko.org" className="text-[var(--accent)] hover:underline">
                harayeko.org
              </a>
            </p>
          </div>

          <div className="space-y-1.5" lang="ne">
            <p>
              <strong>यस वेबसाइटमा भएको जानकारी सामुदायिक रूपमा पेश गरिएको हो र यो प्रमाणित नहुन सक्छ।</strong>{" "}
              आपतकालीन सेवा वा प्रहरीलाई सम्पर्क गर्नुको विकल्पको रूपमा यस वेबसाइटमा भर पर्नुहोस्। आपतकालीन
              अवस्थामा, कृपया तुरुन्तै आफ्नो स्थानीय अधिकारीलाई सम्पर्क गर्नुहोस्।
            </p>
            <p>
              एआई-सहायता प्राप्त फोटो मिलान केवल मानव समीक्षाका लागि सुझावहरू मात्र दिन्छ — यसले कहिल्यै
              पहिचान पुष्टि गर्दैन र कसैको मृत्यु भएको निर्धारण गर्दैन।
            </p>
            <p>
              वेबसाइट:{" "}
              <a href="https://harayeko.org" className="text-[var(--accent)] hover:underline">
                harayeko.org
              </a>
            </p>
          </div>
        </div>

        <p className="mt-2 border-t border-[var(--border)] pt-2 text-center italic">
          <a
            href="https://prashantapaudel.com.np"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[var(--accent)] hover:underline"
          >
            Made with Love for Nepal
          </a>
        </p>
      </div>
    </footer>
  );
}
