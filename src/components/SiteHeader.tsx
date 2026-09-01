"use client";

import Link from "next/link";
import Image from "next/image";
import { Suspense } from "react";
import { usePathname } from "next/navigation";
import SearchBox from "@/components/SearchBox";
import ImageSearchButton from "@/components/ImageSearchButton";
import ClientPublicIp from "@/components/ClientPublicIp";

const LOST_AND_FOUND_PATH_PREFIXES = ["/lost-and-found", "/report-lost-item", "/report-found-item"];

export default function SiteHeader() {
  const pathname = usePathname();
  const inLostAndFoundSection = LOST_AND_FOUND_PATH_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );

  return (
    <header className="relative border-b border-[var(--border)] bg-[var(--surface)]">
      <div className="nepal-flag-bar" />

      <div className="mx-auto max-w-6xl px-4 py-2">
        <div className="flex flex-wrap items-center gap-3">
          <Link href="/" className="relative z-10 -mb-8 flex shrink-0 items-center sm:-mb-12">
            <Image
              src="/brand/logo.png"
              alt="harayeko.org"
              width={384}
              height={256}
              priority
              className="h-32 w-auto object-contain drop-shadow-md sm:h-48"
            />
          </Link>

          <div className="flex min-w-[200px] flex-1 flex-col">
            <Suspense fallback={<div className="h-9" />}>
              <SearchBox />
            </Suspense>
            <ImageSearchButton />
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Link
              href="/lost-and-found"
              className="flex flex-col items-center rounded border border-[#b8860b] bg-[#ffd700] px-3 py-1.5 text-center text-sm font-medium leading-tight text-[#1c1c1a] hover:opacity-90"
            >
              <span>Lost and Found Items</span>
              <span className="text-xs font-normal opacity-80">हराएको र भेटिएको सामानहरू</span>
            </Link>
            {!inLostAndFoundSection && (
              <>
                <Link
                  href="/report-missing"
                  className="flex flex-col items-center rounded border border-[var(--nepal-crimson)] bg-[var(--nepal-crimson)] px-3 py-1.5 text-center text-sm font-medium leading-tight text-white hover:opacity-90"
                >
                  <span>Report Missing Person</span>
                  <span className="text-xs font-normal opacity-90">हराएको व्यक्ति रिपोर्ट गर्नुहोस्</span>
                </Link>
                <Link
                  href="/report-found"
                  className="flex flex-col items-center rounded border border-[var(--nepal-green)] bg-[var(--nepal-green)] px-3 py-1.5 text-center text-sm font-medium leading-tight text-white hover:opacity-90"
                >
                  <span>Report Found Person</span>
                  <span className="text-xs font-normal opacity-90">भेटिएको व्यक्ति रिपोर्ट गर्नुहोस्</span>
                </Link>
              </>
            )}
          </div>
        </div>
        <ClientPublicIp />
      </div>
    </header>
  );
}
