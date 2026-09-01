"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

type Match = {
  personId: string;
  fullName: string;
  photoUrl: string | null;
  status: string;
  similarity: number;
};

export default function ImageSearchButton() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [noFaceDetected, setNoFaceDetected] = useState(false);
  const [matches, setMatches] = useState<Match[] | null>(null);

  useEffect(() => {
    if (!open) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open]);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    setFile(e.target.files?.[0] ?? null);
    setOpen(false);
    setError(null);
    setMatches(null);
    setNoFaceDetected(false);
  }

  async function handleSearch() {
    if (!file) return;

    setLoading(true);
    setOpen(true);
    setError(null);
    setNoFaceDetected(false);
    setMatches(null);

    try {
      const formData = new FormData();
      formData.set("photo", file);
      const res = await fetch("/api/persons/image-search", { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Search failed. / खोज असफल भयो।");
        return;
      }
      setNoFaceDetected(Boolean(data.noFaceDetected));
      setMatches(data.matches ?? []);
    } catch {
      setError("Something went wrong. Please try again. / केही गडबड भयो। कृपया पुनः प्रयास गर्नुहोस्।");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative w-full">
      <div className="flex w-full items-center gap-2 rounded border border-[var(--border)] bg-white px-2 py-1">
        <span className="shrink-0 text-xs font-medium text-[var(--muted)]">
          Photo Search / तस्बिर खोज्नुहोस्
        </span>

        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          onChange={handleFileChange}
        />

        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="flex min-w-0 flex-1 items-center gap-1.5 truncate rounded border border-dashed border-[var(--border)] px-2 py-1 text-xs text-[var(--accent)] hover:border-[var(--accent)]"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.5}
            aria-hidden="true"
            className="h-4 w-4 shrink-0"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M3 8.5A1.5 1.5 0 0 1 4.5 7H7l1.2-1.8A1.5 1.5 0 0 1 9.45 4.5h5.1a1.5 1.5 0 0 1 1.25.7L17 7h2.5A1.5 1.5 0 0 1 21 8.5v9A1.5 1.5 0 0 1 19.5 19h-15A1.5 1.5 0 0 1 3 17.5v-9Z"
            />
            <circle cx="11" cy="13" r="2.75" />
            <path strokeLinecap="round" d="M17.5 9v3.5M15.75 10.75h3.5" />
          </svg>
          <span className="truncate">{file ? file.name : "Add Image / फोटो थप्नुहोस्"}</span>
        </button>

        <button
          type="button"
          onClick={handleSearch}
          disabled={!file || loading}
          aria-label="Search by photo"
          className="flex shrink-0 items-center justify-center rounded border border-[var(--nepal-crimson)] bg-[var(--nepal-crimson)] px-3 py-1 text-white hover:opacity-90 disabled:opacity-40"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            aria-hidden="true"
            className="h-4 w-4"
          >
            <circle cx="9" cy="9" r="6" />
            <line x1="13.5" y1="13.5" x2="18" y2="18" />
          </svg>
        </button>
      </div>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
          onClick={() => setOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[80vh] w-full max-w-md flex-col rounded border border-[var(--border)] bg-[var(--surface)] p-4 shadow-xl"
          >
            <div className="mb-3 flex items-center justify-between">
              <p className="text-sm font-semibold">
                Photo search results
                <span className="block text-xs font-normal text-[var(--muted)]">फोटो खोज परिणामहरू</span>
              </p>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close"
                className="text-[var(--muted)] hover:text-[var(--foreground)]"
              >
                ✕
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto">
              {loading && <p className="text-sm text-[var(--muted)]">Searching… / खोज्दै...</p>}

              {!loading && error && <p className="text-sm text-[var(--status-deceased-fg)]">{error}</p>}

              {!loading && !error && noFaceDetected && (
                <p className="text-sm text-[var(--muted)]">
                  No face could be detected in that photo.
                  <br />
                  त्यो फोटोमा अनुहार पत्ता लगाउन सकिएन।
                </p>
              )}

              {!loading && !error && !noFaceDetected && matches && matches.length === 0 && (
                <p className="text-sm text-[var(--muted)]">
                  No matches found. / कुनै मिलान भेटिएन।
                </p>
              )}

              {!loading && matches && matches.length > 0 && (
                <ul className="flex flex-col gap-2">
                  {matches.map((m) => (
                    <li key={m.personId}>
                      <Link
                        href={`/person/${m.personId}`}
                        onClick={() => setOpen(false)}
                        className="flex items-center gap-3 rounded border border-[var(--border)] p-2 hover:border-[var(--accent)]"
                      >
                        {m.photoUrl && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={m.photoUrl} alt={m.fullName} className="h-12 w-12 rounded object-cover" />
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-[var(--accent)]">{m.fullName}</p>
                          <p className="text-xs text-[var(--muted)]">{m.status}</p>
                        </div>
                        <span className="shrink-0 text-xs font-semibold">{m.similarity}%</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <button
              type="button"
              onClick={() => setOpen(false)}
              className="mt-3 shrink-0 rounded border border-[var(--border)] px-3 py-1.5 text-sm text-[var(--foreground)] hover:border-[var(--accent)]"
            >
              Cancel / रद्द गर्नुहोस्
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
