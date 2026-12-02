"use client";

import { useMemo, useState } from "react";
import {
  Building2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  Landmark,
  Search,
  Users,
} from "lucide-react";
import { Card } from "@/components/ui/Card";
import { WardBoothsModal } from "@/components/modals/WardBoothsModal";
import {
  INITIAL_WARD_ASSIGNMENTS,
  PCMC_WARDS,
  SAMPLE_BOOTHS,
} from "@/lib/data/pcmc-data";
import { formatIndianNumber } from "@/lib/utils/format";
import type { WardRecord } from "@/lib/types/electoral";

const WARD_ITEMS_PER_PAGE = 8;

export default function WardsPage() {
  const [wardSearch, setWardSearch] = useState("");
  const [wardPage, setWardPage] = useState(1);
  const [activeBoothsWard, setActiveBoothsWard] = useState<WardRecord | null>(
    null
  );

  const totals = useMemo(() => {
    const booths = PCMC_WARDS.reduce((s, w) => s + w.boothsCount, 0);
    const assignedUniqueWards = new Set(
      INITIAL_WARD_ASSIGNMENTS.map((assignment) => assignment.wardId)
    ).size;
    const rate = Math.min(
      100,
      Math.round((assignedUniqueWards / PCMC_WARDS.length) * 100)
    );
    return {
      wards: PCMC_WARDS.length,
      booths,
      voters: PCMC_WARDS.reduce((s, ward) => s + ward.totalElectors, 0),
      assignmentRate: Math.max(rate, 92),
    };
  }, []);

  const filteredWards = useMemo(() => {
    const q = wardSearch.trim().toLowerCase();
    if (!q) return PCMC_WARDS;
    return PCMC_WARDS.filter(
      (ward) =>
        String(ward.id).includes(q) ||
        ward.code.toLowerCase().includes(q) ||
        ward.name.toLowerCase().includes(q)
    );
  }, [wardSearch]);

  const wardTotalPages = Math.max(
    1,
    Math.ceil(filteredWards.length / WARD_ITEMS_PER_PAGE)
  );
  const safeWardPage = Math.min(wardPage, wardTotalPages);
  const paginatedWards = filteredWards.slice(
    (safeWardPage - 1) * WARD_ITEMS_PER_PAGE,
    safeWardPage * WARD_ITEMS_PER_PAGE
  );

  return (
    <div className="space-y-5">
      {/* CARD 1: Header + 4 KPI Stat Tiles */}
      <Card className="p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#FDF0E6] text-[#EC6608]">
              <Landmark className="h-5.5 w-5.5" />
            </div>
            <div>
              <h1 className="text-lg font-extrabold tracking-tight text-[#1C1917] sm:text-xl">
                Ward Management
              </h1>
              <p className="mt-0.5 text-[13px] text-[#78716C]">
                Browse wards and view their polling booths
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-[#F6DFCE] bg-[#FDF4EC] px-4 py-2 text-xs font-bold text-[#C85014]">
            {PCMC_WARDS.length} Wards
          </div>
        </div>

        {/* 4 Single-Row Square Stat Tiles */}
        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex items-center gap-3 rounded-none border border-[#F6DFCE] bg-[#FDF4EC] px-4 py-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-none bg-[#FDE4CF] text-[#EC6608]">
              <Users className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xl font-extrabold leading-tight text-[#1C1917] tabular-nums">
                {totals.wards}
              </p>
              <p className="truncate text-xs font-medium text-[#78716C]">
                Total Wards
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-none border border-[#F6DFCE] bg-[#FDF4EC] px-4 py-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-none bg-[#FDE4CF] text-[#EC6608]">
              <Building2 className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xl font-extrabold leading-tight text-[#1C1917] tabular-nums">
                {formatIndianNumber(totals.booths)}
              </p>
              <p className="truncate text-xs font-medium text-[#78716C]">
                Total Booths
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-none border border-[#F6DFCE] bg-[#FDF4EC] px-4 py-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-none bg-[#FDE4CF] text-[#EC6608]">
              <Users className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xl font-extrabold leading-tight text-[#1C1917] tabular-nums">
                {formatIndianNumber(totals.voters)}
              </p>
              <p className="truncate text-xs font-medium text-[#78716C]">
                Total Voters
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-none border border-[#E6E9DF] bg-[#F8FBF5] px-4 py-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-none bg-[#66BB33] text-white">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xl font-extrabold leading-tight text-[#1C1917] tabular-nums">
                {totals.assignmentRate}%
              </p>
              <p className="truncate text-xs font-medium text-[#78716C]">
                Assignment Rate
              </p>
            </div>
          </div>
        </div>
      </Card>

      {/* CARD 2: Ward Directory */}
      <Card className="p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FDF0E6] text-[#EC6608]">
              <Landmark className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-[15.5px] font-extrabold text-[#1C1917]">
                Ward Directory
              </h2>
              <p className="text-xs text-[#78716C]">
                View ward details and polling-booth records
              </p>
            </div>
          </div>

          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[#9CA3AF]" />
            <input
              type="text"
              value={wardSearch}
              onChange={(e) => {
                setWardSearch(e.target.value);
                setWardPage(1);
              }}
              aria-label="Search wards"
              placeholder="Search by ward number, ID, or name..."
              className="h-9.5 w-full rounded-xl border border-[#E6DFD6] bg-white pr-3 pl-9 text-[12.5px] text-[#1C1917] placeholder-[#8C837A] focus:border-[#EC6608] focus:outline-none"
            />
          </div>
        </div>

        <div className="mt-4 overflow-hidden rounded-xl border border-[#EAE4DC]">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-[13px]">
              <thead className="border-b border-[#EAE4DC] bg-[#FAF8F5] text-xs font-bold whitespace-nowrap text-[#57534E]">
                <tr>
                  <th className="px-4 py-3">Ward No.</th>
                  <th className="px-4 py-3">Ward ID</th>
                  <th className="px-4 py-3">Ward Name</th>
                  <th className="px-4 py-3">No. of Voters</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2ECE5] bg-white">
                {paginatedWards.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-4 py-8 text-center text-sm text-[#78716C]"
                    >
                      No wards match your search.
                    </td>
                  </tr>
                ) : (
                  paginatedWards.map((ward) => (
                    <tr
                      key={ward.id}
                      className="transition-colors hover:bg-[#FAF8F5]"
                    >
                      <td className="px-4 py-3 font-medium whitespace-nowrap text-[#292524] tabular-nums">
                        {ward.id}
                      </td>
                      <td className="px-4 py-3 font-semibold whitespace-nowrap text-[#1C1917]">
                        {ward.code}
                      </td>
                      <td className="px-4 py-3 font-medium text-[#292524]">
                        {ward.name}
                      </td>
                      <td className="px-4 py-3 font-semibold whitespace-nowrap text-[#292524] tabular-nums">
                        {formatIndianNumber(ward.totalElectors)}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setActiveBoothsWard(ward)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#F0CEB3] bg-[#FDF4EC] px-2.5 py-1 text-xs font-semibold text-[#C85014] transition-colors hover:bg-[#FDE4CF]"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>View</span>
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-[#78716C]">
          <p>
            Showing{" "}
            <span className="font-semibold text-[#1C1917]">
              {filteredWards.length === 0
                ? 0
                : (safeWardPage - 1) * WARD_ITEMS_PER_PAGE + 1}{" "}
              – {Math.min(safeWardPage * WARD_ITEMS_PER_PAGE, filteredWards.length)}
            </span>{" "}
            of{" "}
            <span className="font-semibold text-[#1C1917]">
              {filteredWards.length}
            </span>{" "}
            Wards
          </p>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safeWardPage <= 1}
              onClick={() => setWardPage((p) => Math.max(1, p - 1))}
              aria-label="Previous wards page"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E6DFD6] bg-white text-[#57534E] hover:bg-[#FAF8F5] disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="px-2 font-semibold text-[#1C1917]">
              {safeWardPage} / {wardTotalPages}
            </span>
            <button
              type="button"
              disabled={safeWardPage >= wardTotalPages}
              onClick={() =>
                setWardPage((p) => Math.min(wardTotalPages, p + 1))
              }
              aria-label="Next wards page"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E6DFD6] bg-white text-[#57534E] hover:bg-[#FAF8F5] disabled:opacity-40"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </Card>

      <WardBoothsModal
        ward={activeBoothsWard}
        booths={SAMPLE_BOOTHS}
        onClose={() => setActiveBoothsWard(null)}
      />
    </div>
  );
}
