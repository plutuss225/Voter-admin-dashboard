"use client";

import { Download } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { downloadWardsCsv } from "@/lib/utils/format";
import { useDashboard } from "@/lib/context/DashboardContext";

export function HeroBanner() {
  const { selectedWard, dashboardWards, showToast } = useDashboard();

  const handleExportCsv = () => {
    const scopeWards = selectedWard ? [selectedWard] : dashboardWards;
    if (scopeWards.length === 0) {
      showToast("No ward roll records available to export.");
      return;
    }

    const filename = selectedWard
      ? `ward-${selectedWard.code.toLowerCase()}-roll.csv`
      : `all-${scopeWards.length}-wards-roll.csv`;
    downloadWardsCsv(scopeWards, filename);
    showToast(`Exported ${scopeWards.length} ward roll record(s) to ${filename}`);
  };

  return (
    <Card className="relative overflow-hidden border-[#F1DFCE] bg-gradient-to-r from-[#FFFDFB] via-[#FEF7F0] to-[#FBEBD9] p-4 sm:p-5">
      {/* Subtle decorative warm arc matching reference */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-16 -right-14 h-56 w-56 rounded-full bg-[#F7D7BC]/55"
      />

      <div className="relative flex flex-col items-stretch justify-end gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        <div className="flex w-full shrink-0 flex-col gap-2.5 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-[#E4DDD5] bg-[#FAF7F3] px-4 text-[13px] font-semibold text-[#292524] shadow-2xs transition-colors hover:bg-white sm:w-auto"
          >
            <Download className="h-4 w-4 text-[#57534E]" />
            <span>Export Ward Roll CSV</span>
          </button>
        </div>
      </div>
    </Card>
  );
}
