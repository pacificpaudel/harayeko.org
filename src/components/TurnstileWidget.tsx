"use client";

import { useEffect, useId, useRef } from "react";
import Script from "next/script";

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: HTMLElement,
        options: { sitekey: string; callback: (token: string) => void; "expired-callback"?: () => void }
      ) => string;
      reset: (widgetId?: string) => void;
    };
  }
}

export default function TurnstileWidget({ onVerify }: { onVerify: (token: string | null) => void }) {
  const containerId = useId().replace(/[^a-zA-Z0-9]/g, "");
  const widgetIdRef = useRef<string | null>(null);
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

  useEffect(() => {
    const tryRender = () => {
      if (!window.turnstile || widgetIdRef.current) return;
      const el = document.getElementById(containerId);
      if (!el) return;
      widgetIdRef.current = window.turnstile.render(el, {
        sitekey: siteKey || "1x00000000000000000000AA",
        callback: (token: string) => onVerify(token),
        "expired-callback": () => onVerify(null),
      });
    };
    tryRender();
    const interval = setInterval(tryRender, 300);
    return () => clearInterval(interval);
  }, [containerId, onVerify, siteKey]);

  return (
    <>
      <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer strategy="afterInteractive" />
      <div id={containerId} />
    </>
  );
}
