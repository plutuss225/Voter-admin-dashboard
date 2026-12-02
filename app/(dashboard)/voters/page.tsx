"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Eye,
  RotateCcw,
  Search,
  Users,
} from "lucide-react";
import { Card } from "@/components/ui/Card";
import { VoterDetailsModal } from "@/components/modals/VoterDetailsModal";
import { PCMC_WARDS } from "@/lib/data/pcmc-data";
import { formatIndianNumber } from "@/lib/utils/format";
import { useDashboard } from "@/lib/context/DashboardContext";
import type { VoterCategory, VoterRecord } from "@/lib/types/electoral";
import { cn } from "@/lib/utils/cn";

const PAGE_SIZE = 6;

const CATEGORY_STYLE: Record<
  VoterCategory,
  { bg: string; text: string; dot: string; short: string }
> = {
  Loyal: {
    bg: "bg-[#E6F7ED]",
    text: "text-[#15803D]",
    dot: "bg-[#16A34A]",
    short: "Loyal (Green)",
  },
  Opposition: {
    bg: "bg-[#FCE8EA]",
    text: "text-[#DC2626]",
    dot: "bg-[#E63928]",
    short: "Opposition (Red)",
  },
  Neutral: {
    bg: "bg-[#FEF3DC]",
    text: "text-[#B45309]",
    dot: "bg-[#F5C018]",
    short: "Neutral (Yellow)",
  },
  Others: {
    bg: "bg-[#F3F4F6] border border-[#D1D5DB]",
    text: "text-[#374151]",
    dot: "bg-white border border-[#9CA3AF]",
    short: "Others (White)",
  },
};

export default function VotersPage() {
  const {
    voters,
    searchQuery,
    setSearchQuery,
    selectedWardId,
    setSelectedWardId,
    selectedWard,
    toggleVoterDeceased,
  } = useDashboard();

  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [page, setPage] = useState(1);
  const [activeVoterId, setActiveVoterId] = useState<string | null>(null);

  const activeVoter: VoterRecord | null = useMemo(
    () => voters.find((v) => v.id === activeVoterId) ?? null,
    [voters, activeVoterId]
  );

  const scopeElectors = useMemo(
    () =>
      selectedWard
        ? selectedWard.totalElectors
        : PCMC_WARDS.reduce((s, w) => s + w.totalElectors, 0),
    [selectedWard]
  );

  const filteredVoters = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return voters.filter((voter) => {
      if (selectedWardId !== "all" && voter.wardId !== selectedWardId) {
        return false;
      }
      if (statusFilter === "Deceased") {
        if (!voter.isDeceased) return false;
      } else if (statusFilter !== "all") {
        if (voter.voterCategory !== statusFilter) return false;
      }

      if (!q) return true;
      return (
        voter.epicNo.toLowerCase().includes(q) ||
        voter.fullName.toLowerCase().includes(q) ||
        voter.wardName.toLowerCase().includes(q) ||
        voter.boothNo.toLowerCase().includes(q)
      );
    });
  }, [voters, searchQuery, selectedWardId, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredVoters.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedVoters = filteredVoters.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const resetFilters = () => {
    setSearchQuery("");
    setSelectedWardId("all");
    setStatusFilter("all");
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <Card className="p-5 sm:p-6">
        {/* Header Row */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FDF0E6] text-[#D9581A]">
              <Users className="h-5.5 w-5.5" />
            </div>
            <div>
              <h1 className="text-lg font-extrabold tracking-tight text-[#1C1917] sm:text-xl">
                Voter Records Registry
              </h1>
              <p className="mt-0.5 text-[13px] text-[#78716C]">
                Search verified EPIC records, Form-6 enrolments, and BLO audit
                queues across Pimpri-Chinchwad.
              </p>
            </div>
          </div>
        </div>

        {/* Search & Filters */}
        <div className="mt-5 flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-[#9CA3AF]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search by EPIC No., Elector Name, Ward, or Booth..."
              className="h-10 w-full rounded-xl border border-[#E6DFD6] bg-white pr-3 pl-10 text-[13px] text-[#1C1917] placeholder-[#8C837A] focus:border-[#D9581A] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 lg:flex lg:items-center">
            <select
              aria-label="Filter voters by ward"
              value={selectedWardId}
              onChange={(e) => {
                setSelectedWardId(
                  e.target.value === "all" ? "all" : Number(e.target.value)
                );
                setPage(1);
              }}
              className="h-10 rounded-xl border border-[#E6DFD6] bg-white px-3 text-[13px] font-medium text-[#292524] focus:border-[#D9581A] focus:outline-none"
            >
              <option value="all">All Wards (32)</option>
              {PCMC_WARDS.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.code} - {w.name}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter voters by status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="h-10 rounded-xl border border-[#E6DFD6] bg-white px-3 text-[13px] font-medium text-[#292524] focus:border-[#D9581A] focus:outline-none"
            >
              <option value="all">All Status</option>
              <option value="Loyal">Loyal (Green)</option>
              <option value="Opposition">Opposition (Red)</option>
              <option value="Neutral">Neutral (Yellow)</option>
              <option value="Others">Others (White)</option>
              <option value="Deceased">Deceased (Dead on Roll)</option>
            </select>

            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-[#F0CEB3] bg-[#FDF4EC] px-4 text-xs font-bold whitespace-nowrap text-[#C85014] transition-colors hover:bg-[#FDE4CF]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Filters</span>
            </button>
          </div>
        </div>

        {/* Table */}
        <div className="mt-4 overflow-hidden rounded-xl border border-[#EAE4DC]">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[880px] text-left text-[13px]">
              <thead className="border-b border-[#EAE4DC] bg-[#FAF8F5] text-xs font-bold whitespace-nowrap text-[#57534E]">
                <tr>
                  <th className="px-4 py-3">Sr. No.</th>
                  <th className="px-4 py-3">EPIC No.</th>
                  <th className="px-4 py-3">Elector Name</th>
                  <th className="px-4 py-3">Ward</th>
                  <th className="px-4 py-3">Polling Booth</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2ECE5] bg-white">
                {paginatedVoters.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-4 py-8 text-center text-sm text-[#78716C]"
                    >
                      No matching voter records in the active filter.
                    </td>
                  </tr>
                ) : (
                  paginatedVoters.map((voter, idx) => {
                    const srNo = (safePage - 1) * PAGE_SIZE + idx + 1;
                    const cat =
                      CATEGORY_STYLE[voter.voterCategory] ??
                      CATEGORY_STYLE.Neutral;

                    return (
                      <tr
                        key={voter.id}
                        className={cn(
                          "transition-colors hover:bg-[#FAF8F5]",
                          voter.isDeceased && "bg-[#FFF8F8]"
                        )}
                      >
                        <td className="px-4 py-3 align-middle font-medium whitespace-nowrap text-[#57534E] tabular-nums">
                          {srNo}
                        </td>
                        <td className="px-4 py-3 align-middle font-mono text-xs font-bold whitespace-nowrap text-[#C85014]">
                          {voter.epicNo}
                        </td>
                        <td className="px-4 py-3 align-middle whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <p className="font-semibold text-[#1C1917]">
                              {voter.fullName}
                            </p>
                            {voter.isDeceased && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-[#FCE8EA] px-2 py-0.5 text-[10.5px] font-bold text-[#BE123C]">
                                <AlertTriangle className="h-3 w-3" />
                                Deceased
                              </span>
                            )}
                          </div>
                          <p className="text-[11.5px] text-[#78716C]">
                            C/O {voter.relativeName} &bull; {voter.age} yrs (
                            {voter.gender})
                          </p>
                        </td>
                        <td className="px-4 py-3 align-middle whitespace-nowrap text-[#44403C]">
                          W-{String(voter.wardId).padStart(2, "0")} &bull;{" "}
                          {voter.wardName}
                        </td>
                        <td className="px-4 py-3 align-middle whitespace-nowrap">
                          <p className="font-semibold text-[#1C1917]">
                            {voter.boothNo}
                          </p>
                          <p className="text-[11.5px] text-[#78716C]">
                            {voter.boothName}
                          </p>
                        </td>
                        <td className="px-4 py-3 align-middle whitespace-nowrap">
                          {voter.isDeceased ? (
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FCE8EA] px-2.5 py-0.5 text-[11.5px] font-semibold text-[#BE123C]">
                              <span className="h-2 w-2 rounded-full bg-[#BE123C]" />
                              Deceased (Dead)
                            </span>
                          ) : (
                            <span
                              className={cn(
                                "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold",
                                cat.bg,
                                cat.text
                              )}
                            >
                              <span
                                className={cn("h-2 w-2 rounded-full", cat.dot)}
                              />
                              {cat.short}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right align-middle whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => setActiveVoterId(voter.id)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#F0CEB3] bg-[#FDF4EC] px-3 py-1 text-xs font-semibold whitespace-nowrap text-[#C85014] transition-colors hover:bg-[#FDE4CF]"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            <span>Check Data</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Pagination */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-[#78716C]">
          <p>
            Showing{" "}
            <span className="font-semibold text-[#1C1917]">
              {filteredVoters.length === 0
                ? 0
                : (safePage - 1) * PAGE_SIZE + 1}{" "}
              – {Math.min(safePage * PAGE_SIZE, filteredVoters.length)}
            </span>{" "}
            of{" "}
            <span className="font-semibold text-[#1C1917]">
              {filteredVoters.length}
            </span>{" "}
            Registry Records ({formatIndianNumber(scopeElectors)} in selected
            scope)
          </p>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              aria-label="Previous voters page"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E6DFD6] bg-white text-[#57534E] hover:bg-[#FAF8F5] disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map(
              (pageNum) => (
                <button
                  key={pageNum}
                  type="button"
                  onClick={() => setPage(pageNum)}
                  className={cn(
                    "inline-flex h-8 min-w-8 items-center justify-center rounded-lg px-2 text-xs font-bold transition-colors",
                    safePage === pageNum
                      ? "bg-[#EC6608] text-white"
                      : "border border-[#E6DFD6] bg-white text-[#57534E] hover:bg-[#FAF8F5]"
                  )}
                >
                  {pageNum}
                </button>
              )
            )}
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              aria-label="Next voters page"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E6DFD6] bg-white text-[#57534E] hover:bg-[#FAF8F5] disabled:opacity-40"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </Card>

      <VoterDetailsModal
        voter={activeVoter}
        onToggleDeceased={toggleVoterDeceased}
        onClose={() => setActiveVoterId(null)}
      />
    </div>
  );
}
