"use client";

import Link from "next/link";
import { useEffect } from "react";
import { AlertTriangle, Home, RotateCcw } from "lucide-react";
import { Card } from "@/components/ui/Card";

interface DashboardErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function DashboardError({ error, reset }: DashboardErrorProps) {
  useEffect(() => {
    console.error("Dashboard route error:", error);
  }, [error]);

  return (
    <div className="flex min-h-[60vh] items-center justify-center p-4">
      <Card className="w-full max-w-lg p-6 text-center sm:p-8">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FCE8EA] text-[#BE123C]">
          <AlertTriangle className="h-6 w-6" />
        </div>

        <h1 className="mt-4 text-lg font-extrabold tracking-tight text-[#1C1917] sm:text-xl">
          Something went wrong loading this view
        </h1>
        <p className="mt-2 text-xs leading-relaxed text-[#78716C] sm:text-[13px]">
          An unexpected error occurred while rendering this section. You can
          retry the view or return to the dashboard overview.
        </p>

        {error?.digest && (
          <p className="mt-3 font-mono text-[11px] text-[#78716C]">
            Error Reference: {error.digest}
          </p>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={reset}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#EC6608] px-4 text-xs font-bold text-white shadow-xs transition-colors hover:bg-[#D45516]"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Try Again</span>
          </button>

          <Link
            href="/"
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#E6DFD6] bg-white px-4 text-xs font-bold text-[#292524] transition-colors hover:bg-[#FAF8F5]"
          >
            <Home className="h-4 w-4 text-[#78716C]" />
            <span>Dashboard Overview</span>
          </Link>
        </div>
      </Card>
    </div>
  );
}
