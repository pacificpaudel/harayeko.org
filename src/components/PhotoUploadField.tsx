"use client";

import { useRef, useState } from "react";

export default function PhotoUploadField({ name }: { name: string }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) {
      setPreviewUrl(null);
      setFileName(null);
      return;
    }
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => setPreviewUrl(reader.result as string);
    reader.readAsDataURL(file);
  }

  function clear(e: React.MouseEvent) {
    e.stopPropagation();
    if (inputRef.current) inputRef.current.value = "";
    setPreviewUrl(null);
    setFileName(null);
  }

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => inputRef.current?.click()}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") inputRef.current?.click();
      }}
      className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded border-2 border-dashed border-[var(--border)] bg-[var(--background)] p-5 text-center hover:border-[var(--accent)]"
    >
      <input
        ref={inputRef}
        name={name}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        onChange={handleChange}
      />
      {previewUrl ? (
        <div className="flex flex-col items-center gap-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={previewUrl}
            alt="Selected photo preview"
            className="h-28 w-28 rounded object-cover"
          />
          <p className="max-w-[220px] truncate text-xs text-[var(--muted)]">{fileName}</p>
          <button
            type="button"
            onClick={clear}
            className="text-xs font-medium text-[var(--status-deceased-fg)] underline"
          >
            Remove / हटाउनुहोस्
          </button>
        </div>
      ) : (
        <>
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.5}
            aria-hidden="true"
            className="h-8 w-8 text-[var(--accent)]"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M3 8.5A1.5 1.5 0 0 1 4.5 7H7l1.2-1.8A1.5 1.5 0 0 1 9.45 4.5h5.1a1.5 1.5 0 0 1 1.25.7L17 7h2.5A1.5 1.5 0 0 1 21 8.5v9A1.5 1.5 0 0 1 19.5 19h-15A1.5 1.5 0 0 1 3 17.5v-9Z"
            />
            <circle cx="12" cy="13" r="3.25" />
          </svg>
          <span className="text-sm font-medium text-[var(--accent)]">
            Add Photo / फोटो थप्नुहोस्
          </span>
          <span className="text-xs text-[var(--muted)]">JPEG, PNG or WEBP</span>
        </>
      )}
    </div>
  );
}
