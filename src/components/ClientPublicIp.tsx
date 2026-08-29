"use client";

import { useEffect, useState } from "react";

export default function ClientPublicIp() {
  const [ip, setIp] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("https://api.ipify.org?format=json")
      .then((res) => res.json())
      .then((data: { ip: string }) => {
        if (!cancelled) setIp(data.ip);
      })
      .catch(() => {
        if (!cancelled) setIp("unavailable");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <p className="mt-1 text-right text-xs text-[var(--muted)]">
      Your IP: {ip ?? "…"}
    </p>
  );
}
