"use client";

import { Building2, Clock, Map, Users } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { PCMC_WARDS } from "@/lib/data/pcmc-data";
import { formatIndianNumber } from "@/lib/utils/format";
import { useDashboard } from "@/lib/context/DashboardContext";

export function KpiStatsGrid() {
  const { selectedWard, extraPendingRevisions } = useDashboard();

  const scopeWards = selectedWard ? [selectedWard] : PCMC_WARDS;

  const totalElectors = scopeWards.reduce((sum, w) => sum + w.totalElectors, 0);
  const totalBooths = scopeWards.reduce((sum, w) => sum + w.boothsCount, 0);
  const totalPending =
    scopeWards.reduce((sum, w) => sum + w.pendingBloAudit, 0) +
    extraPendingRevisions;

  return (
    <section
      aria-label="Electoral Key Performance Indicators"
      className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4"
    >
      {/* Card 1: Total Registered Electors */}
      <Card square className="p-4 sm:p-5">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-[10.5px] font-bold tracking-[0.06em] text-[#78716C] uppercase">
              TOTAL REGISTERED ELECTORS
            </p>
            <p className="mt-1.5 text-2xl font-extrabold leading-tight tracking-tight text-[#1C1917] tabular-nums">
              {formatIndianNumber(totalElectors)}
            </p>
          </div>
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-none bg-[#FDECE0] text-[#C85014]">
            <Users className="h-5 w-5" />
          </div>
        </div>
      </Card>

      {/* Card 2: Ward Statistics */}
      <Card square className="p-4 sm:p-5">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-[10.5px] font-bold tracking-[0.06em] text-[#78716C] uppercase">
              WARD STATISTICS
            </p>
            <p className="mt-1.5 text-2xl font-extrabold leading-tight tracking-tight text-[#1C1917] tabular-nums">
              {selectedWard ? selectedWard.code : `${scopeWards.length} Wards`}
            </p>
          </div>
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-none bg-[#FDECE0] text-[#C85014]">
            <Map className="h-5 w-5" />
          </div>
        </div>
      </Card>

      {/* Card 3: Polling Booths */}
      <Card square className="p-4 sm:p-5">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-[10.5px] font-bold tracking-[0.06em] text-[#78716C] uppercase">
              POLLING BOOTHS
            </p>
            <p className="mt-1.5 text-2xl font-extrabold leading-tight tracking-tight text-[#1C1917] tabular-nums">
              {formatIndianNumber(totalBooths)} Booths
            </p>
          </div>
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-none bg-[#FEF3DC] text-[#B45309]">
            <Building2 className="h-5 w-5" />
          </div>
        </div>
      </Card>

      {/* Card 4: Pending Roll Revisions */}
      <Card square className="p-4 sm:p-5">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-[10.5px] font-bold tracking-[0.06em] text-[#78716C] uppercase">
              PENDING ROLL REVISIONS
            </p>
            <p className="mt-1.5 text-2xl font-extrabold leading-tight tracking-tight text-[#1C1917] tabular-nums">
              {formatIndianNumber(totalPending)}
            </p>
          </div>
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-none bg-[#FCE8EA] text-[#BE123C]">
            <Clock className="h-5 w-5" />
          </div>
        </div>
      </Card>
    </section>
  );
}
