"use client";

import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { Clock, MapPin, RotateCcw, Search } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { BarChartSkeleton, ErrorBanner } from "@/components/ui/Skeleton";
import {
  getAdminDashboardWards,
  parseDashboardWardsError,
} from "@/lib/api/dashboard";
import { formatIndianNumber } from "@/lib/utils/format";
import { useDashboard } from "@/lib/context/DashboardContext";
import type { WardRecord, WardZone } from "@/lib/types/electoral";
import { cn } from "@/lib/utils/cn";

const ZONES: Array<"All" | WardZone> = [
  "All",
  "Zone A",
  "Zone B",
  "Zone C",
  "Zone D",
];

function formatAxisOrBarValue(value: number): string {
  if (value >= 1000) {
    const k = value / 1000;
    const rounded = Math.round(k * 10) / 10;
    return Number.isInteger(rounded) ? `${rounded}K` : `${rounded.toFixed(1)}K`;
  }
  return formatIndianNumber(Math.round(value));
}

function computeNiceAxisMax(maxValue: number): number {
  if (maxValue <= 4) return 4;
  if (maxValue <= 20) return Math.ceil(maxValue / 4) * 4;
  const magnitude = Math.pow(10, Math.floor(Math.log10(maxValue)));
  const normalized = maxValue / magnitude;
  let niceFactor = 10;
  if (normalized <= 1.2) niceFactor = 1.2;
  else if (normalized <= 2) niceFactor = 2;
  else if (normalized <= 2.5) niceFactor = 2.5;
  else if (normalized <= 4) niceFactor = 4;
  else if (normalized <= 5) niceFactor = 5;
  else if (normalized <= 8) niceFactor = 8;
  return Math.max(4, Math.ceil((niceFactor * magnitude) / 4) * 4);
}

export function WardVerificationChart() {
  const {
    selectedWardId,
    setSelectedWardId,
    dashboardWards,
    dashboardWardsLoading,
    dashboardWardsError,
    refreshDashboardWards,
    logout,
  } = useDashboard();

  const [zoneFilter, setZoneFilter] = useState<"All" | WardZone>("All");
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [hoveredId, setHoveredId] = useState<number | null>(null);

  const [filteredWards, setFilteredWards] = useState<WardRecord[]>([]);
  const [filteredLoading, setFilteredLoading] = useState(false);
  const [filteredError, setFilteredError] = useState<string | null>(null);
  const [filteredTick, setFilteredTick] = useState(0);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const next = searchInput.trim();
      if (next !== debouncedSearch && (next !== "" || zoneFilter !== "All")) {
        setFilteredLoading(true);
      }
      setDebouncedSearch(next);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput, debouncedSearch, zoneFilter]);

  const hasApiQueryFilter = zoneFilter !== "All" || debouncedSearch !== "";

  useEffect(() => {
    if (!hasApiQueryFilter) {
      return;
    }

    const controller = new AbortController();
    let active = true;

    const loadFilteredWards = async () => {
      await Promise.resolve();
      if (!active) return;

      setFilteredLoading(true);
      setFilteredError(null);

      try {
        const list = await getAdminDashboardWards(
          {
            zone: zoneFilter === "All" ? undefined : zoneFilter,
            search: debouncedSearch || undefined,
          },
          controller.signal
        );
        if (!active) return;
        setFilteredWards(list);
      } catch (err) {
        if (!active || axios.isCancel(err)) {
          return;
        }
        const { message, isUnauthorized } = parseDashboardWardsError(err);
        setFilteredError(message);
        setFilteredWards([]);
        if (isUnauthorized) {
          logout();
        }
      } finally {
        if (active) {
          setFilteredLoading(false);
        }
      }
    };

    void loadFilteredWards();

    return () => {
      active = false;
      controller.abort();
    };
  }, [hasApiQueryFilter, zoneFilter, debouncedSearch, filteredTick, logout]);

  const activeSourceWards = hasApiQueryFilter ? filteredWards : dashboardWards;
  const loading = hasApiQueryFilter ? filteredLoading : dashboardWardsLoading;
  const error = hasApiQueryFilter ? filteredError : dashboardWardsError;

  const displayedWards = useMemo(
    () =>
      hasApiQueryFilter
        ? activeSourceWards
        : activeSourceWards.slice(0, 12),
    [hasApiQueryFilter, activeSourceWards]
  );

  const highlightedWardId =
    hoveredId ??
    (selectedWardId !== "all" &&
      displayedWards.some((w) => w.id === selectedWardId)
      ? selectedWardId
      : null);

  const activeWard =
    displayedWards.find((w) => w.id === highlightedWardId) ?? null;

  const rawMaxValue = Math.max(
    ...displayedWards.map((w) => Math.max(w.verifiedRoll, w.pendingBloAudit)),
    1
  );
  const maxY = computeNiceAxisMax(rawMaxValue);
  const chartPlotHeightPx = 216;
  const yTicks = [4, 3, 2, 1, 0].map((step) => (maxY / 4) * step);

  const handleRetry = () => {
    if (hasApiQueryFilter) {
      setFilteredTick((t) => t + 1);
    } else {
      refreshDashboardWards();
    }
  };

  const handleResetFilters = () => {
    setZoneFilter("All");
    setSearchInput("");
    setDebouncedSearch("");
  };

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

      {/* Zone Quick Filter Tabs, Search & Active Ward Summary Pill */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex max-w-full flex-wrap items-center gap-1 rounded-xl bg-[#F5F1EC] p-1">
            {ZONES.map((zone) => (
              <button
                key={zone}
                type="button"
                onClick={() => {
                  if (
                    zone !== zoneFilter &&
                    (zone !== "All" || debouncedSearch !== "")
                  ) {
                    setFilteredLoading(true);
                  }
                  setZoneFilter(zone);
                }}
                className={cn(
                  "rounded-lg px-3 py-1.5 text-[11.5px] font-bold transition-colors",
                  zoneFilter === zone
                    ? "bg-[#EC6608] text-white shadow-2xs"
                    : "text-[#57534E] hover:text-[#1C1917]"
                )}
              >
                {zone === "All" ? "All Wards" : zone}
              </button>
            ))}
          </div>

          <div className="relative">
            <Search className="pointer-events-none absolute top-2.5 left-2.5 h-3.5 w-3.5 text-[#9CA3AF]" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              aria-label="Search dashboard wards"
              placeholder="Search ward or ERO..."
              className="h-8.5 w-44 rounded-xl border border-[#E6DFD6] bg-white pr-2.5 pl-8 text-xs text-[#1C1917] placeholder-[#8C837A] focus:border-[#EC6608] focus:outline-none sm:w-48"
            />
          </div>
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

      {error && (
        <ErrorBanner
          message={error}
          onRetry={handleRetry}
          className="mt-4"
        />
      )}

      {/* Chart / Skeleton / Empty State */}
      <div className="mt-4">
        {loading ? (
          <BarChartSkeleton bars={8} heightClassName="h-[264px]" />
        ) : displayedWards.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#E6DFD6] bg-[#FAF8F5] px-4 py-12 text-center">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FDF4EC] text-[#C85014]">
              <MapPin className="h-5 w-5" />
            </div>
            <p className="mt-2.5 text-sm font-semibold text-[#292524]">
              {error
                ? "Unable to load ward verification data"
                : "No wards match the selected filter"}
            </p>
            <p className="mt-1 text-xs text-[#78716C]">
              {error
                ? "Retry loading ward definitions from the server."
                : "Try switching zones or clearing your search query."}
            </p>
            {(hasApiQueryFilter || error) && (
              <button
                type="button"
                onClick={error ? handleRetry : handleResetFilters}
                className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-[#F0CEB3] bg-[#FDF4EC] px-3 py-1.5 text-xs font-bold text-[#C85014] transition-colors hover:bg-[#FDE4CF]"
              >
                <RotateCcw className="h-3 w-3" />
                <span>{error ? "Retry" : "Reset Filter"}</span>
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto pb-1">
            <div className="relative min-w-[480px] pt-16 lg:min-w-0">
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
                        {formatAxisOrBarValue(val)}
                      </span>
                      <div
                        className="h-px flex-1"
                        style={{ backgroundColor: "#EFEAE3" }}
                      />
                    </div>
                  ))}
                </div>

                {/* Ward Columns */}
                <div className="relative z-10 flex h-full items-end gap-2 pl-11 sm:gap-3">
                  {displayedWards.map((ward) => {
                    const maxPlotPx = chartPlotHeightPx - 28;
                    const verifiedBarPx = Math.max(
                      ward.verifiedRoll > 0 ? 14 : 4,
                      Math.round((ward.verifiedRoll / maxY) * maxPlotPx)
                    );
                    const pendingBarPx = Math.max(
                      ward.pendingBloAudit > 0 ? 10 : 4,
                      Math.round((ward.pendingBloAudit / maxY) * maxPlotPx)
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
                                  {formatAxisOrBarValue(ward.verifiedRoll)}
                                </span>
                                <span className="inline-flex items-center gap-1 text-[#57534E]">
                                  <span
                                    className="h-2.5 w-2.5 rounded-full"
                                    style={{ backgroundColor: "#F7C5A5" }}
                                  />
                                  {formatIndianNumber(ward.pendingBloAudit)}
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
                              {formatAxisOrBarValue(ward.verifiedRoll)}
                            </span>
                            <div
                              className={cn(
                                "w-[22px] rounded-t-md transition-all duration-200 sm:w-[24px]",
                                isSelected &&
                                "ring-2 ring-[#C85014] ring-offset-1"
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
                              {formatIndianNumber(ward.pendingBloAudit)}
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
              <div className="mt-2 flex items-center gap-2 pl-11 sm:gap-3">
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
        )}
      </div>
    </Card>
  );
}
