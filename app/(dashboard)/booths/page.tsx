"use client";

import { useMemo, useState } from "react";
import { Archive, Building2, Eye, Search } from "lucide-react";
import { BoothVotersModal } from "@/components/modals/BoothVotersModal";
import { Card } from "@/components/ui/Card";
import { PCMC_WARDS, SAMPLE_BOOTHS } from "@/lib/data/pcmc-data";
import { useDashboard } from "@/lib/context/DashboardContext";
import type { PollingBooth } from "@/lib/types/electoral";

export default function BoothsPage() {
  const { voters } = useDashboard();
  const [search, setSearch] = useState("");
  const [selectedWardId, setSelectedWardId] = useState<number | "all">("all");
  const [selectedBooth, setSelectedBooth] = useState<PollingBooth | null>(
    null
  );

  const filteredBooths = useMemo(() => {
    const query = search.trim().toLowerCase();
    return SAMPLE_BOOTHS.filter(
      (booth) => {
        if (selectedWardId !== "all" && booth.wardId !== selectedWardId) {
          return false;
        }
        if (!query) return true;
        return (
          booth.boothNo.toLowerCase().includes(query) ||
          booth.name.toLowerCase().includes(query) ||
          booth.wardName.toLowerCase().includes(query) ||
          String(booth.wardId).includes(query)
        );
      }
    );
  }, [search, selectedWardId]);

  return (
    <div className="space-y-5">
      <Card className="p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#FDF0E6] text-[#EC6608]">
              <Archive className="h-5.5 w-5.5" />
            </div>
            <div>
              <h1 className="text-lg font-extrabold tracking-tight text-[#1C1917] sm:text-xl">
                Booth Management
              </h1>
              <p className="mt-0.5 text-[13px] text-[#78716C]">
                Browse polling stations and view their assigned voters
              </p>
            </div>
          </div>
          <div className="rounded-xl border border-[#F6DFCE] bg-[#FDF4EC] px-4 py-2 text-xs font-bold text-[#C85014]">
            {SAMPLE_BOOTHS.length} Booth Records
          </div>
        </div>
      </Card>

      <Card className="p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FDF0E6] text-[#EC6608]">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-[15.5px] font-extrabold text-[#1C1917]">
                Polling Booth Directory
              </h2>
              <p className="text-xs text-[#78716C]">
                Select a booth to view its voter list
              </p>
            </div>
          </div>

          <div className="grid w-full gap-2 sm:flex sm:w-auto sm:items-center">
            <select
              aria-label="Filter polling booths by ward"
              value={selectedWardId}
              onChange={(event) =>
                setSelectedWardId(
                  event.target.value === "all"
                    ? "all"
                    : Number(event.target.value)
                )
              }
              className="h-9.5 w-full rounded-xl border border-[#E6DFD6] bg-white px-3 text-[12.5px] font-medium text-[#292524] focus:border-[#EC6608] focus:outline-none sm:w-auto"
            >
              <option value="all">All Wards</option>
              {PCMC_WARDS.map((ward) => (
                <option key={ward.id} value={ward.id}>
                  Ward {ward.id} - {ward.name}
                </option>
              ))}
            </select>

            <div className="relative w-full sm:max-w-xs">
              <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[#9CA3AF]" />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                aria-label="Search polling booths"
                placeholder="Search booth or station..."
                className="h-9.5 w-full rounded-xl border border-[#E6DFD6] bg-white pr-3 pl-9 text-[12.5px] text-[#1C1917] placeholder-[#8C837A] focus:border-[#EC6608] focus:outline-none"
              />
            </div>
          </div>
        </div>

        <div className="mt-4 overflow-hidden rounded-xl border border-[#EAE4DC]">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-[13px]">
              <thead className="border-b border-[#EAE4DC] bg-[#FAF8F5] text-xs font-bold whitespace-nowrap text-[#57534E]">
                <tr>
                  <th className="px-4 py-3">Booth Number</th>
                  <th className="px-4 py-3">Polling Station</th>
                  <th className="px-4 py-3">Ward</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2ECE5] bg-white">
                {filteredBooths.length === 0 ? (
                  <tr>
                    <td
                      colSpan={4}
                      className="px-4 py-8 text-center text-sm text-[#78716C]"
                    >
                      No booth records match the selected ward and search.
                    </td>
                  </tr>
                ) : (
                  filteredBooths.map((booth) => (
                    <tr
                      key={booth.id}
                      className="transition-colors hover:bg-[#FAF8F5]"
                    >
                      <td className="px-4 py-3 font-mono text-xs font-bold whitespace-nowrap text-[#C85014]">
                        {booth.boothNo}
                      </td>
                      <td className="px-4 py-3 font-medium text-[#292524]">
                        {booth.name}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-[#44403C]">
                        Ward {booth.wardId} · {booth.wardName}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setSelectedBooth(booth)}
                          aria-label={`View voters for booth ${booth.boothNo}`}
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

        <p className="mt-4 text-xs text-[#78716C]">
          Showing{" "}
          <span className="font-semibold text-[#1C1917]">
            {filteredBooths.length}
          </span>{" "}
          of{" "}
          <span className="font-semibold text-[#1C1917]">
            {SAMPLE_BOOTHS.length}
          </span>{" "}
          booth records
        </p>
      </Card>

      <BoothVotersModal
        booth={selectedBooth}
        voters={voters}
        onClose={() => setSelectedBooth(null)}
      />
    </div>
  );
}
