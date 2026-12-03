"use client";

import { useEffect } from "react";

interface GlobalErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function GlobalError({ error, reset }: GlobalErrorProps) {
  useEffect(() => {
    console.error("Application global error:", error);
  }, [error]);

  return (
    <html lang="en">
      <body className="flex min-h-screen items-center justify-center bg-[#F7F4F0] p-4 text-[#1C1917] antialiased">
        <div className="w-full max-w-md rounded-2xl border border-[#EAE4DC] bg-white p-6 text-center shadow-sm sm:p-8">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FCE8EA] text-lg font-extrabold text-[#BE123C]">
            !
          </div>
          <h1 className="mt-4 text-lg font-extrabold tracking-tight text-[#1C1917]">
            Application Error
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-[#78716C] sm:text-sm">
            The application encountered an unexpected error. Please try
            reloading this view.
          </p>
          {error?.digest && (
            <p className="mt-3 font-mono text-[11px] text-[#78716C]">
              Reference: {error.digest}
            </p>
          )}
          <button
            type="button"
            onClick={reset}
            className="mt-6 inline-flex h-10 items-center justify-center rounded-xl bg-[#EC6608] px-5 text-xs font-bold text-white transition-colors hover:bg-[#D45516]"
          >
            Reload Application
          </button>
        </div>
      </body>
    </html>
  );
}
