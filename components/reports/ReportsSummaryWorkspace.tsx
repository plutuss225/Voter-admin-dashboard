"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";
import {
  Building2,
  ChevronDown,
  ClipboardCheck,
  Clock,
  RotateCcw,
  Users,
} from "lucide-react";
import {
  BarChartSkeleton,
  ErrorBanner,
  Skeleton,
  TableEmptyRow,
  TableRowsSkeleton,
} from "@/components/ui/Skeleton";
import {
  getAdminReportStats,
  getStatusColorsReport,
  parseReportsError,
  type AdminReportStatsResponse,
  type StatusColorsReportResponse,
} from "@/lib/api/reports";
import { getWards, type ApiWard } from "@/lib/api/wards";
import { useDashboard } from "@/lib/context/DashboardContext";
import { formatIndianNumber } from "@/lib/utils/format";

const COLOR_BAR_META: Array<{
  key: string;
  label: string;
  hex: string;
  border?: string;
}> = [
    { key: "green", label: "Green", hex: "#16A34A" },
    { key: "red", label: "Red", hex: "#DC2626" },
    { key: "yellow", label: "Yellow", hex: "#EAB308" },
    { key: "white", label: "White", hex: "#F3F4F6", border: "#D1D5DB" },
    { key: "chocolate", label: "Chocolate", hex: "#7C4A32" },
    { key: "orange", label: "Orange", hex: "#F97316" },
    { key: "blue", label: "Blue", hex: "#3B82F6" },
    { key: "violet", label: "Violet", hex: "#8B5CF6" },
    { key: "pink", label: "Pink", hex: "#EC4899" },
    { key: "pending", label: "Pending", hex: "#9CA3AF" },
  ];

const INITIAL_REPORT: StatusColorsReportResponse = {
  partyCode: "",
  totalVoters: 0,
  visitedVoters: 0,
  pendingVoters: 0,
  votedCount: 0,
  counts: {},
  statusColors: [],
  byWard: [],
};

const INITIAL_STATS: AdminReportStatsResponse = {
  partyCode: "",
  totalVoters: 0,
  visitedVoters: 0,
  pendingVoters: 0,
  totalBooths: 0,
};

function computeAxisMax(maxValue: number): number {
  if (maxValue <= 4) return 4;
  const magnitude = Math.pow(10, Math.floor(Math.log10(maxValue)));
  const normalized = maxValue / magnitude;
  const step = normalized <= 2 ? 2 : normalized <= 5 ? 5 : 10;
  return Math.max(
    4,
    Math.ceil((maxValue / (step * magnitude)) * 4) * ((step * magnitude) / 4)
  );
}

type DateFilterMode = "all" | "single" | "range";

export function ReportsSummaryWorkspace() {
  const { logout } = useDashboard();

  const [report, setReport] =
    useState<StatusColorsReportResponse>(INITIAL_REPORT);
  const [reportStats, setReportStats] =
    useState<AdminReportStatsResponse>(INITIAL_STATS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [wardOptions, setWardOptions] = useState<ApiWard[]>([]);
  const [selectedWards, setSelectedWards] = useState<string[]>([]);
  const [wardDropdownOpen, setWardDropdownOpen] = useState(false);
  const wardDropdownRef = useRef<HTMLDivElement>(null);

  const [dateMode, setDateMode] = useState<DateFilterMode>("all");
  const [singleDate, setSingleDate] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [refreshTick, setRefreshTick] = useState(0);

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        wardDropdownRef.current &&
        !wardDropdownRef.current.contains(event.target as Node)
      ) {
        setWardDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    const loadWards = async () => {
      try {
        const res = await getWards({ limit: 100 }, controller.signal);
        if (!active) return;
        setWardOptions(res.data);
      } catch {
        // Ignore ward filter dropdown errors if cancelled.
      }
    };

    void loadWards();

    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  const invalidRange =
    dateMode === "range" &&
    Boolean(startDate && endDate && startDate > endDate);
  const incompleteRange =
    dateMode === "range" &&
    Boolean((startDate && !endDate) || (!startDate && endDate));

  useEffect(() => {
    if (invalidRange || incompleteRange) {
      return;
    }

    const controller = new AbortController();
    let active = true;

    const loadReport = async () => {
      await Promise.resolve();
      if (!active) return;

      setLoading(true);
      setError(null);

      const filterParams = {
        wards: selectedWards,
        date: dateMode === "single" ? singleDate : undefined,
        startDate:
          dateMode === "range" && startDate && endDate ? startDate : undefined,
        endDate:
          dateMode === "range" && startDate && endDate ? endDate : undefined,
      };

      const [statsResult, reportResult] = await Promise.allSettled([
        getAdminReportStats(filterParams, controller.signal),
        getStatusColorsReport(filterParams, controller.signal),
      ]);

      if (!active) return;

      const errors: string[] = [];
      let unauthorized = false;

      if (statsResult.status === "fulfilled") {
        setReportStats(statsResult.value);
      } else if (!axios.isCancel(statsResult.reason)) {
        const parsed = parseReportsError(statsResult.reason);
        errors.push(`Stats API: ${parsed.message}`);
        unauthorized = unauthorized || parsed.isUnauthorized;
        setReportStats(INITIAL_STATS);
      }

      if (reportResult.status === "fulfilled") {
        setReport(reportResult.value);
      } else if (!axios.isCancel(reportResult.reason)) {
        const parsed = parseReportsError(reportResult.reason);
        errors.push(`Status Colors API: ${parsed.message}`);
        unauthorized = unauthorized || parsed.isUnauthorized;
        setReport(INITIAL_REPORT);
      }

      if (errors.length > 0) {
        setError(errors.join(" | "));
      }
      if (unauthorized) {
        logout();
      }
      setLoading(false);
    };

    void loadReport();

    return () => {
      active = false;
      controller.abort();
    };
  }, [
    selectedWards,
    dateMode,
    singleDate,
    startDate,
    endDate,
    invalidRange,
    incompleteRange,
    refreshTick,
    logout,
  ]);

  const toggleWardSelection = (wardNo: string) => {
    setSelectedWards((prev) =>
      prev.includes(wardNo)
        ? prev.filter((item) => item !== wardNo)
        : [...prev, wardNo]
    );
  };

  const resetFilters = () => {
    setSelectedWards([]);
    setWardDropdownOpen(false);
    setDateMode("all");
    setSingleDate("");
    setStartDate("");
    setEndDate("");
  };

  const hasActiveFilters = Boolean(
    selectedWards.length > 0 ||
    (dateMode === "single" && singleDate) ||
    (dateMode === "range" && (startDate || endDate))
  );

  const wardsButtonLabel =
    selectedWards.length === 0
      ? "All Wards"
      : selectedWards.length === 1
        ? `Ward ${selectedWards[0]}`
        : `Wards: ${selectedWards.join(", ")}`;

  const distribution = useMemo(() => {
    return COLOR_BAR_META.map((meta) => {
      const statusItem = report.statusColors.find(
        (item) => item.colorCode?.toLowerCase() === meta.key
      );
      const count =
        typeof report.counts[meta.key] === "number"
          ? report.counts[meta.key]
          : (statusItem?.count ?? 0);
      const percentage =
        typeof statusItem?.percentage === "number"
          ? statusItem.percentage
          : report.totalVoters > 0
            ? Number(((count / report.totalVoters) * 100).toFixed(1))
            : 0;

      const label = statusItem?.meaning
        ? `${meta.label} (${statusItem.meaning})`
        : meta.label;

      return {
        ...meta,
        label,
        count,
        percentage,
      };
    });
  }, [report]);

  const maxCount = Math.max(...distribution.map((group) => group.count), 1);
  const axisMax = computeAxisMax(maxCount);
  const axisTicks = [4, 3, 2, 1, 0].map((step) => (axisMax / 4) * step);

  const stats = [
    {
      label: "Total Voters",
      value: reportStats.totalVoters,
      icon: Users,
    },
    {
      label: "Visited Voters",
      value: reportStats.visitedVoters,
      icon: ClipboardCheck,
    },
    {
      label: "Pending Voters",
      value: reportStats.pendingVoters,
      icon: Clock,
    },
    {
      label: "Total Booths",
      value: reportStats.totalBooths,
      icon: Building2,
    },
  ];

  return (
    <div className="space-y-5">
      {error && (
        <ErrorBanner
          message={error}
          onRetry={() => setRefreshTick((t) => t + 1)}
        />
      )}

      {invalidRange && (
        <div className="rounded-xl border border-[#F2D3BC] bg-[#FDF1E8] px-4 py-3 text-xs font-medium text-[#9A3B12]">
          Start date must be earlier than or equal to End date.
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <section
              key={stat.label}
              className="rounded-2xl border border-[#E7E1D8] bg-white p-5 shadow-[0_8px_24px_rgba(92,74,54,0.04)]"
            >
              <div className="flex items-center justify-between">
                <p className="text-[12px] font-semibold text-[#78716C]">
                  {stat.label}
                </p>
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FDF0E6] text-[#C85014]">
                  <Icon className="h-[18px] w-[18px]" strokeWidth={1.9} />
                </span>
              </div>
              {loading ? (
                <Skeleton className="mt-4 h-8 w-24" />
              ) : (
                <p className="mt-4 text-[27px] font-bold tracking-tight text-[#292524] tabular-nums">
                  {formatIndianNumber(stat.value)}
                </p>
              )}
            </section>
          );
        })}
      </div>

      <section className="rounded-2xl border border-[#E7E1D8] bg-white p-5 shadow-[0_8px_24px_rgba(92,74,54,0.04)] sm:p-6">
        <div className="mb-6 flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          <div>
            <h2 className="text-[15px] font-bold text-[#292524]">
              Elector Distribution by Color Code
            </h2>
            <p className="mt-1 text-[12px] text-[#78716C]">
              Number and share of voters assigned to each color group
              {report.partyCode ? ` · ${report.partyCode}` : ""}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Multi-ward Selector (wards query param) */}
            <div ref={wardDropdownRef} className="relative">
              <button
                type="button"
                onClick={() => setWardDropdownOpen((prev) => !prev)}
                aria-expanded={wardDropdownOpen}
                aria-label="Filter report by wards"
                className="inline-flex h-9 min-w-[165px] max-w-[240px] items-center justify-between gap-2 rounded-lg border border-[#DDD5CB] bg-white px-3 text-[12px] font-medium text-[#292524] hover:border-[#C85014]"
              >
                <span className="truncate">{wardsButtonLabel}</span>
                <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#78716C]" />
              </button>

              {wardDropdownOpen && (
                <div className="absolute right-0 z-30 mt-1.5 w-64 rounded-xl border border-[#E6DFD6] bg-white p-2 shadow-lg">
                  <div className="mb-1.5 flex items-center justify-between border-b border-[#F2ECE5] px-2 pb-1.5">
                    <span className="text-[11px] font-bold text-[#57534E]">
                      Select Ward(s)
                    </span>
                    {selectedWards.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setSelectedWards([])}
                        className="text-[11px] font-semibold text-[#C85014] hover:underline"
                      >
                        All Wards
                      </button>
                    )}
                  </div>
                  <div className="max-h-56 space-y-1 overflow-y-auto">
                    {wardOptions.length === 0 ? (
                      <p className="px-2 py-3 text-center text-xs text-[#78716C]">
                        No wards loaded.
                      </p>
                    ) : (
                      wardOptions.map((ward) => {
                        const checked = selectedWards.includes(ward.wardNo);
                        return (
                          <label
                            key={ward.id}
                            className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-xs text-[#292524] hover:bg-[#FAF8F5]"
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleWardSelection(ward.wardNo)}
                              className="h-3.5 w-3.5 rounded border-[#D1D5DB] accent-[#EC6608]"
                            />
                            <span className="truncate">
                              Ward {ward.wardNo} - {ward.wardName}
                            </span>
                          </label>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Date Mode Selector */}
            <select
              aria-label="Select date filter mode"
              value={dateMode}
              onChange={(event) => {
                const nextMode = event.target.value as DateFilterMode;
                setDateMode(nextMode);
                if (nextMode !== "single") setSingleDate("");
                if (nextMode !== "range") {
                  setStartDate("");
                  setEndDate("");
                }
              }}
              className="h-9 rounded-lg border border-[#DDD5CB] bg-white px-3 text-[12px] font-medium text-[#292524] outline-none focus:border-[#C85014]"
            >
              <option value="all">All Dates</option>
              <option value="single">Single Date</option>
              <option value="range">Date Range</option>
            </select>

            {dateMode === "single" && (
              <input
                type="date"
                aria-label="Filter by date"
                value={singleDate}
                onChange={(event) => setSingleDate(event.target.value)}
                className="h-9 rounded-lg border border-[#DDD5CB] bg-white px-3 text-[12px] font-medium text-[#292524] outline-none focus:border-[#C85014]"
              />
            )}

            {dateMode === "range" && (
              <>
                <input
                  type="date"
                  aria-label="Start date"
                  value={startDate}
                  onChange={(event) => setStartDate(event.target.value)}
                  className="h-9 rounded-lg border border-[#DDD5CB] bg-white px-3 text-[12px] font-medium text-[#292524] outline-none focus:border-[#C85014]"
                />
                <span className="text-xs font-medium text-[#78716C]">to</span>
                <input
                  type="date"
                  aria-label="End date"
                  value={endDate}
                  onChange={(event) => setEndDate(event.target.value)}
                  className="h-9 rounded-lg border border-[#DDD5CB] bg-white px-3 text-[12px] font-medium text-[#292524] outline-none focus:border-[#C85014]"
                />
              </>
            )}

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#F0CEB3] bg-[#FDF4EC] px-3 text-xs font-bold text-[#C85014] hover:bg-[#FDE4CF]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Clear</span>
              </button>
            )}
          </div>
        </div>

        {loading ? (
          <BarChartSkeleton bars={10} heightClassName="h-[320px]" />
        ) : (
          <>
            <div className="flex h-[320px]">
              <div className="flex w-[58px] flex-col justify-between pb-[44px] pr-2 text-right text-[10px] font-medium text-[#A8A29E]">
                {axisTicks.map((tick) => (
                  <span key={tick}>
                    {tick === 0 ? "0" : formatIndianNumber(Math.round(tick))}
                  </span>
                ))}
              </div>

              <div className="relative flex min-w-0 flex-1 items-end overflow-x-auto border-b border-l border-[#DDD5CB]">
                <div className="pointer-events-none absolute inset-0 bottom-[44px] flex flex-col justify-between">
                  {[0, 1, 2, 3, 4].map((line) => (
                    <div
                      key={line}
                      className="border-t border-dashed border-[#EEE8E1]"
                    />
                  ))}
                </div>

                <div className="relative z-10 flex h-[280px] min-w-[680px] w-full items-end gap-2 px-3 sm:gap-4 sm:px-6">
                  {distribution.map((group) => (
                    <div
                      key={group.key}
                      className="flex h-full min-w-0 flex-1 items-end justify-center"
                    >
                      <div className="flex h-full w-full max-w-[76px] flex-col justify-end">
                        <p className="mb-1.5 text-center text-[11px] font-bold text-[#57534E] tabular-nums">
                          {formatIndianNumber(group.count)}
                          <span className="block text-[9.5px] font-medium text-[#78716C]">
                            {group.percentage}%
                          </span>
                        </p>
                        <div
                          className="w-full rounded-t-lg transition-[height]"
                          style={{
                            height: `${Math.max(
                              (group.count / axisMax) * 210,
                              group.count > 0 ? 10 : 4
                            )}px`,
                            backgroundColor: group.hex,
                            border: group.border
                              ? `1px solid ${group.border}`
                              : undefined,
                          }}
                          title={`${group.label}: ${formatIndianNumber(group.count)} voters (${group.percentage}%)`}
                        />
                        <p className="mt-2.5 h-[44px] text-center text-[10.5px] leading-tight font-semibold text-[#57534E]">
                          {group.label}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <p className="-mt-1 text-center text-[11px] font-semibold text-[#78716C]">
              Voter Color Group
            </p>
          </>
        )}
      </section>

      {/* Ward-by-Ward Breakdown Table */}
      <section className="rounded-2xl border border-[#E7E1D8] bg-white p-5 shadow-[0_8px_24px_rgba(92,74,54,0.04)] sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-[15px] font-bold text-[#292524]">
              Ward-by-Ward Color Code Breakdown
            </h2>
            <p className="mt-0.5 text-[12px] text-[#78716C]">
              Visited, pending, and color-coded counts per ward
            </p>
          </div>
          <span className="text-xs font-semibold text-[#78716C]">
            {report.byWard.length} Wards
          </span>
        </div>

        <div className="overflow-hidden rounded-xl border border-[#EAE4DC]">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[920px] text-left text-[12.5px]">
              <thead className="border-b border-[#EAE4DC] bg-[#FAF8F5] text-xs font-bold whitespace-nowrap text-[#57534E]">
                <tr>
                  <th className="px-3.5 py-2.5">Ward</th>
                  <th className="px-3.5 py-2.5 text-right">Total</th>
                  <th className="px-3.5 py-2.5 text-right">Visited</th>
                  <th className="px-3.5 py-2.5 text-right">Pending</th>
                  {COLOR_BAR_META.filter((m) => m.key !== "pending").map(
                    (meta) => (
                      <th
                        key={meta.key}
                        className="px-2.5 py-2.5 text-right"
                      >
                        {meta.label}
                      </th>
                    )
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2ECE5] bg-white">
                {loading ? (
                  <TableRowsSkeleton rows={5} columns={13} />
                ) : report.byWard.length === 0 ? (
                  <TableEmptyRow
                    colSpan={13}
                    title={
                      error
                        ? "Unable to display ward breakdown"
                        : "No ward breakdown data available"
                    }
                    description={
                      hasActiveFilters
                        ? "Try clearing your ward or date filters."
                        : "No color breakdown rows matched the current query."
                    }
                    actionLabel={hasActiveFilters ? "Clear Filters" : undefined}
                    onAction={hasActiveFilters ? resetFilters : undefined}
                  />
                ) : (
                  report.byWard.map((ward) => (
                    <tr key={ward.wardNo} className="hover:bg-[#FAF8F5]">
                      <td className="px-3.5 py-2.5">
                        <p className="font-bold text-[#1C1917]">
                          Ward {ward.wardNo}
                        </p>
                        <p className="text-[11px] text-[#78716C]">
                          {ward.wardName}
                        </p>
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-bold text-[#1C1917] tabular-nums">
                        {formatIndianNumber(ward.totalVoters)}
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-semibold text-[#15803D] tabular-nums">
                        {formatIndianNumber(ward.visitedVoters)}
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-semibold text-[#C85014] tabular-nums">
                        {formatIndianNumber(ward.pendingVoters)}
                      </td>
                      {COLOR_BAR_META.filter((m) => m.key !== "pending").map(
                        (meta) => (
                          <td
                            key={meta.key}
                            className="px-2.5 py-2.5 text-right font-medium text-[#292524] tabular-nums"
                          >
                            {formatIndianNumber(ward.counts?.[meta.key] ?? 0)}
                          </td>
                        )
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}
