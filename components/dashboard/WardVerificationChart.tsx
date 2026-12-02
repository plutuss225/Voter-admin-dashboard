"use client";

import { useMemo, useState } from "react";
import { Clock } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { PCMC_WARDS } from "@/lib/data/pcmc-data";
import { formatIndianNumber } from "@/lib/utils/format";
import { useDashboard } from "@/lib/context/DashboardContext";
import type { WardZone } from "@/lib/types/electoral";
import { cn } from "@/lib/utils/cn";

const ZONES: Array<"All" | WardZone> = [
  "All",
  "Zone A",
  "Zone B",
  "Zone C",
  "Zone D",
];

function formatCompactK(value: number): string {
  const k = value / 1000;
  const rounded = Math.round(k * 10) / 10;
  return Number.isInteger(rounded) ? `${rounded}K` : `${rounded.toFixed(1)}K`;
}

export function WardVerificationChart() {
  const { selectedWardId, setSelectedWardId } = useDashboard();
  const [zoneFilter, setZoneFilter] = useState<"All" | WardZone>("All");
  const [hoveredId, setHoveredId] = useState<number | null>(null);

  const displayedWards = useMemo(() => {
    return zoneFilter === "All"
      ? PCMC_WARDS.slice(0, 12)
      : PCMC_WARDS.filter((w) => w.zone === zoneFilter);
  }, [zoneFilter]);

  const highlightedWardId =
    hoveredId ??
    (selectedWardId !== "all" &&
    displayedWards.some((w) => w.id === selectedWardId)
      ? selectedWardId
      : null);

  const activeWard =
    displayedWards.find((w) => w.id === highlightedWardId) ?? null;

  const maxY = 80000;
  const chartPlotHeightPx = 216;
  const yTicks = [80000, 60000, 40000, 20000, 0];

  return (
    <Card className="flex flex-col justify-between p-5 sm:p-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
        <div>
          <h2 className="text-[15.5px] font-bold tracking-tight text-[#1C1917]">
            Ward-wise Roll &amp; Verification Status
          </h2>
          <p className="mt-0.5 text-xs text-[#78716C]">
            Verified electoral roll vs pending Form-6/8 field verifications
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-[#57534E]">
          <span className="inline-flex items-center gap-1.5">
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: "#DE5B18" }}
            />
            Verified Roll
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: "#F7C5A5" }}
            />
            Pending BLO Audit
          </span>
        </div>
      </div>

      {/* Zone Quick Filter Tabs & Active Ward Summary Pill */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex max-w-full flex-wrap items-center gap-1 rounded-xl bg-[#F5F1EC] p-1">
          {ZONES.map((zone) => (
            <button
              key={zone}
              type="button"
              onClick={() => setZoneFilter(zone)}
              className={cn(
                "rounded-lg px-3 py-1.5 text-[11.5px] font-bold transition-colors",
                zoneFilter === zone
                  ? "bg-[#EC6608] text-white shadow-2xs"
                  : "text-[#57534E] hover:text-[#1C1917]"
              )}
            >
              {zone === "All" ? "Top 12 Wards" : zone}
            </button>
          ))}
        </div>

        {activeWard ? (
          <div className="inline-flex items-center gap-1.5 rounded-full border border-[#F0D3BD] bg-[#FDF4EC] px-3 py-1 text-[11.5px] font-medium text-[#44403C]">
            <Clock className="h-3.5 w-3.5 text-[#D9581A]" />
            <span className="font-bold text-[#1C1917]">
              {activeWard.code} ({activeWard.name}):
            </span>
            <span>
              {formatIndianNumber(activeWard.verifiedRoll)} verified &bull;{" "}
              {formatIndianNumber(activeWard.pendingBloAudit)} pending
            </span>
          </div>
        ) : (
          <span className="text-[11px] text-[#8C837A]">
            Hover or click any ward bar to inspect &amp; filter
          </span>
        )}
      </div>

      {/* Grouped Side-by-Side Rounded Bar Chart */}
      <div className="mt-4 overflow-x-auto pb-1">
        <div className="relative min-w-[700px] pt-16 lg:min-w-0">
          {/* Plot Area with Explicit Height */}
          <div
            className="relative"
            style={{ height: `${chartPlotHeightPx}px` }}
          >
            {/* Horizontal Y-Axis Gridlines */}
            <div className="pointer-events-none absolute inset-0 flex flex-col justify-between">
              {yTicks.map((val) => (
                <div key={val} className="flex items-center gap-2.5">
                  <span className="w-8 text-right text-[11px] font-medium text-[#8C837A] tabular-nums">
                    {val === 0 ? "0" : `${val / 1000}K`}
                  </span>
                  <div
                    className="h-px flex-1"
                    style={{ backgroundColor: "#EFEAE3" }}
                  />
                </div>
              ))}
            </div>

            {/* Ward Columns */}
            <div className="relative z-10 flex h-full items-end gap-1.5 pl-11 sm:gap-2">
              {displayedWards.map((ward) => {
                const verifiedBarPx = Math.max(
                  28,
                  Math.round(
                    (ward.verifiedRoll / maxY) * (chartPlotHeightPx - 24)
                  )
                );
                const pendingBarPx = Math.max(
                  12,
                  Math.min(34, Math.round((ward.pendingBloAudit / 230) * 30))
                );
                const isHighlighted = highlightedWardId === ward.id;
                const isSelected = selectedWardId === ward.id;

                return (
                  <button
                    key={ward.id}
                    type="button"
                    onClick={() =>
                      setSelectedWardId(isSelected ? "all" : ward.id)
                    }
                    onMouseEnter={() => setHoveredId(ward.id)}
                    onMouseLeave={() => setHoveredId(null)}
                    className="group relative flex h-full flex-1 flex-col items-center justify-end rounded-2xl px-1 transition-colors focus:outline-none"
                    style={{
                      backgroundColor: isHighlighted
                        ? "rgba(253, 240, 228, 0.9)"
                        : "transparent",
                    }}
                  >
                    {/* Floating Callout Card above highlighted ward */}
                    {isHighlighted && (
                      <div className="pointer-events-none absolute -top-14 left-1/2 z-20 -translate-x-1/2 whitespace-nowrap">
                        <div className="rounded-xl border border-[#F0D3BD] bg-white px-3 py-2 text-left shadow-[0_6px_20px_rgba(28,25,23,0.08)]">
                          <p className="text-[11px] font-bold text-[#1C1917]">
                            {ward.code} ({ward.name})
                          </p>
                          <div className="mt-1 flex items-center gap-3 text-[11px] font-bold tabular-nums">
                            <span className="inline-flex items-center gap-1 text-[#1C1917]">
                              <span
                                className="h-2.5 w-2.5 rounded-full"
                                style={{ backgroundColor: "#DE5B18" }}
                              />
                              {formatCompactK(ward.verifiedRoll)}
                            </span>
                            <span className="inline-flex items-center gap-1 text-[#57534E]">
                              <span
                                className="h-2.5 w-2.5 rounded-full"
                                style={{ backgroundColor: "#F7C5A5" }}
                              />
                              {ward.pendingBloAudit}
                            </span>
                          </div>
                        </div>
                        <div className="mx-auto -mt-1 h-2 w-2 rotate-45 border-r border-b border-[#F0D3BD] bg-white" />
                      </div>
                    )}

                    {/* Side-by-Side Bars */}
                    <div className="flex w-full items-end justify-center gap-1 pb-[7px]">
                      {/* Left Bar: Verified Roll */}
                      <div className="flex flex-col items-center justify-end">
                        <span
                          className="mb-1 text-[10px] font-bold whitespace-nowrap tabular-nums"
                          style={{
                            color: isHighlighted ? "#C85014" : "#44403C",
                          }}
                        >
                          {formatCompactK(ward.verifiedRoll)}
                        </span>
                        <div
                          className={cn(
                            "w-[22px] rounded-t-md transition-all duration-200 sm:w-[24px]",
                            isSelected && "ring-2 ring-[#C85014] ring-offset-1"
                          )}
                          style={{
                            height: `${verifiedBarPx}px`,
                            background:
                              "linear-gradient(to top, #C84A0E, #E8661D)",
                          }}
                        />
                      </div>

                      {/* Right Bar: Pending BLO Audit */}
                      <div className="flex flex-col items-center justify-end">
                        <span className="mb-1 text-[10px] font-semibold text-[#78716C] tabular-nums">
                          {ward.pendingBloAudit}
                        </span>
                        <div
                          className="w-[14px] rounded-t-md transition-opacity group-hover:opacity-90 sm:w-[16px]"
                          style={{
                            height: `${pendingBarPx}px`,
                            backgroundColor: "#F7C5A5",
                          }}
                        />
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* X-Axis Ward Code Labels */}
          <div className="mt-2 flex items-center gap-1.5 pl-11 sm:gap-2">
            {displayedWards.map((ward) => {
              const isHighlighted = highlightedWardId === ward.id;
              return (
                <div key={ward.id} className="flex-1 text-center">
                  <span
                    className="inline-block rounded-md px-1.5 py-0.5 text-[11px] font-bold tabular-nums transition-colors"
                    style={{
                      backgroundColor: isHighlighted
                        ? "#FDF0E4"
                        : "transparent",
                      color: isHighlighted ? "#C85014" : "#57534E",
                    }}
                  >
                    {ward.code}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </Card>
  );
}
