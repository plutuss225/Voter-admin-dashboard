
"use client";

import { useCallback, useEffect, useState } from "react";
import {
  getAdminAssemblies,
  type AdminAssembly,
} from "@/lib/api/dashboard";
import {
  Building2,
  ChevronLeft,
  ChevronRight,
  Eye,
  Landmark,
  Search,
  Users,
  X,
} from "lucide-react";
import axios from "axios";
import { Card } from "@/components/ui/Card";
import {
  ErrorBanner,
  Skeleton,
  TableEmptyRow,
  TableRowsSkeleton,
} from "@/components/ui/Skeleton";
import { WardBoothsModal } from "@/components/modals/WardBoothsModal";
import {
  formatColorOptionLabel,
  formatStatusOptionLabel,
} from "@/lib/api/voters";
import {
  getWards,
  getWardStats,
  parseWardsError,
  type ApiWard,
  type WardsPagination,
  type WardStatsResponse,
} from "@/lib/api/wards";
import { useDashboard } from "@/lib/context/DashboardContext";
import { formatIndianNumber } from "@/lib/utils/format";

const WARD_ITEMS_PER_PAGE = 10;

const INITIAL_PAGINATION: WardsPagination = {
  page: 1,
  limit: WARD_ITEMS_PER_PAGE,
  total: 0,
  totalPages: 1,
  hasNextPage: false,
  hasPrevPage: false,
};

const INITIAL_STATS: WardStatsResponse = {
  totalWards: 0,
  totalPollingBooths: 0,
  listedVotersCount: 0,
};

export default function WardsPage() {
  const { logout, voterStatusColors, statusColorsLoading } = useDashboard();

  const [wards, setWards] = useState<ApiWard[]>([]);
  const [pagination, setPagination] =
    useState<WardsPagination>(INITIAL_PAGINATION);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [stats, setStats] = useState<WardStatsResponse>(INITIAL_STATS);
  const [statsLoading, setStatsLoading] = useState(true);
  const [statsError, setStatsError] = useState<string | null>(null);

  const [wardSearch, setWardSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [assemblies, setAssemblies] = useState<AdminAssembly[]>([]);
  const [selectedAssemblyId, setSelectedAssemblyId] = useState<string>("");

  useEffect(() => {
    const controller = new AbortController();
    getAdminAssemblies(controller.signal)
      .then((list) => setAssemblies(list))
      .catch(() => {});
    return () => controller.abort();
  }, []);
  const [wardNoInput, setWardNoInput] = useState("");
  const [debouncedWardNo, setDebouncedWardNo] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [colorCodeFilter, setColorCodeFilter] = useState("");
  const [hasVotedFilter, setHasVotedFilter] = useState<"all" | "true" | "false">(
    "all"
  );
  const [wardPage, setWardPage] = useState(1);
  const [refreshTick, setRefreshTick] = useState(0);
  const [activeBoothsWard, setActiveBoothsWard] = useState<ApiWard | null>(
    null
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(wardSearch);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [wardSearch]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedWardNo(wardNoInput);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [wardNoInput]);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    const loadWards = async () => {
      await Promise.resolve();
      if (!active) return;

      setLoading(true);
      setError(null);

      try {
        const res = await getWards(
          {
            search: debouncedSearch,
            wardNo: debouncedWardNo,
            status: statusFilter,
            colorCode: colorCodeFilter,
            hasVoted:
              hasVotedFilter === "all" ? undefined : hasVotedFilter === "true",
            page: wardPage,
            limit: WARD_ITEMS_PER_PAGE,
          },
          controller.signal
        );

        if (!active) return;
        setWards(res.data);
        setPagination(res.pagination);
      } catch (err) {
        if (!active || axios.isCancel(err)) {
          return;
        }
        const { message, isUnauthorized } = parseWardsError(err);
        setError(message);
        setWards([]);
        if (isUnauthorized) {
          logout();
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void loadWards();

    return () => {
      active = false;
      controller.abort();
    };
  }, [
    debouncedSearch,
    debouncedWardNo,
    statusFilter,
    colorCodeFilter,
    hasVotedFilter,
    wardPage,
    refreshTick,
    logout,
  ]);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    const loadStats = async () => {
      await Promise.resolve();
      if (!active) return;

      setStatsLoading(true);
      setStatsError(null);

      try {
        const res = await getWardStats(
          {
            search: debouncedSearch,
            wardNo: debouncedWardNo,
            status: statusFilter,
            colorCode: colorCodeFilter,
            hasVoted:
              hasVotedFilter === "all" ? undefined : hasVotedFilter === "true",
          },
          controller.signal
        );

        if (!active) return;
        setStats(res);
      } catch (err) {
        if (!active || axios.isCancel(err)) {
          return;
        }
        const { message, isUnauthorized } = parseWardsError(err);
        setStatsError(message);
        setStats(INITIAL_STATS);
        if (isUnauthorized) {
          logout();
        }
      } finally {
        if (active) {
          setStatsLoading(false);
        }
      }
    };

    void loadStats();

    return () => {
      active = false;
      controller.abort();
    };
  }, [
    debouncedSearch,
    debouncedWardNo,
    statusFilter,
    colorCodeFilter,
    hasVotedFilter,
    refreshTick,
    logout,
  ]);

  const hasActiveFilters = Boolean(
    wardSearch.trim() ||
      wardNoInput.trim() ||
      statusFilter ||
      colorCodeFilter ||
      hasVotedFilter !== "all"
  );

  const handleClearFilters = useCallback(() => {
    setWardSearch("");
    setDebouncedSearch("");
    setWardNoInput("");
    setDebouncedWardNo("");
    setStatusFilter("");
    setColorCodeFilter("");
    setHasVotedFilter("all");
    setWardPage(1);
  }, []);

  const rangeStart =
    pagination.total === 0
      ? 0
      : (pagination.page - 1) * pagination.limit + 1;
  const rangeEnd = Math.min(
    pagination.page * pagination.limit,
    pagination.total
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

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              aria-label="Select Assembly Constituency"
              value={selectedAssemblyId}
              onChange={(e) => {
                setSelectedAssemblyId(e.target.value);
                setPage(1);
              }}
              className="h-9.5 w-full rounded-xl border border-[#E6DFD6] bg-white px-3 text-xs font-semibold text-[#1C1917] focus:border-[#EC6608] focus:outline-none sm:w-56"
            >
              <option value="">All Constituencies</option>
              {assemblies.map((a) => (
                <option key={a.id} value={String(a.id)}>
                  {a.assemblyNo ? `${a.assemblyNo} - ` : ""}
                  {a.name} ({a.assemblyCode})
                </option>
              ))}
            </select>

            <div className="rounded-xl border border-[#F6DFCE] bg-[#FDF4EC] px-4 py-2 text-xs font-bold text-[#C85014]">
            {statsLoading ? (
              <Skeleton tone="peach" className="h-4 w-20" />
            ) : (
              `${stats.totalWards} Wards`
            )}
          </div>
          </div>
        </div>

        {statsError && (
          <ErrorBanner
            message={statsError}
            onRetry={() => setRefreshTick((t) => t + 1)}
            className="mt-4"
          />
        )}

        {/* 3 Single-Row Square Stat Tiles */}
        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="flex items-center gap-3 rounded-none border border-[#F6DFCE] bg-[#FDF4EC] px-4 py-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-none bg-[#FDE4CF] text-[#EC6608]">
              <Users className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              {statsLoading ? (
                <Skeleton tone="peach" className="mb-1 h-6 w-16" />
              ) : (
                <p className="text-xl font-extrabold leading-tight text-[#1C1917] tabular-nums">
                  {formatIndianNumber(stats.totalWards)}
                </p>
              )}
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
              {statsLoading ? (
                <Skeleton tone="peach" className="mb-1 h-6 w-16" />
              ) : (
                <p className="text-xl font-extrabold leading-tight text-[#1C1917] tabular-nums">
                  {formatIndianNumber(stats.totalPollingBooths)}
                </p>
              )}
              <p className="truncate text-xs font-medium text-[#78716C]">
                Polling Booths
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-none border border-[#F6DFCE] bg-[#FDF4EC] px-4 py-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-none bg-[#FDE4CF] text-[#EC6608]">
              <Users className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              {statsLoading ? (
                <Skeleton tone="peach" className="mb-1 h-6 w-16" />
              ) : (
                <p className="text-xl font-extrabold leading-tight text-[#1C1917] tabular-nums">
                  {formatIndianNumber(stats.listedVotersCount)}
                </p>
              )}
              <p className="truncate text-xs font-medium text-[#78716C]">
                Listed Voters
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
              placeholder="Search ward, booth, constituency, city..."
              className="h-9.5 w-full rounded-xl border border-[#E6DFD6] bg-white pr-3 pl-9 text-[12.5px] text-[#1C1917] placeholder-[#8C837A] focus:border-[#EC6608] focus:outline-none"
            />
          </div>
        </div>

        {/* Ward & Voter Status Filters */}
        <div className="mt-3.5 flex flex-wrap items-center gap-2.5">
          <input
            type="text"
            value={wardNoInput}
            onChange={(e) => {
              setWardNoInput(e.target.value);
              setWardPage(1);
            }}
            aria-label="Filter by ward number"
            placeholder="Ward No. (e.g. 24)"
            className="h-9 w-full rounded-xl border border-[#E6DFD6] bg-white px-3 text-[12.5px] text-[#1C1917] placeholder-[#8C837A] focus:border-[#EC6608] focus:outline-none sm:w-40"
          />

          <select
            aria-label="Filter by voter status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setWardPage(1);
            }}
            className="h-9 rounded-xl border border-[#E6DFD6] bg-white px-3 text-[12.5px] font-medium text-[#1C1917] focus:border-[#EC6608] focus:outline-none"
          >
            <option value="">
              {statusColorsLoading
                ? "Loading statuses..."
                : "All Voter Statuses"}
            </option>
            {voterStatusColors.map((item) => (
              <option key={item.status} value={item.status}>
                Status: {formatStatusOptionLabel(item)}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by color code"
            value={colorCodeFilter}
            onChange={(e) => {
              setColorCodeFilter(e.target.value);
              setWardPage(1);
            }}
            className="h-9 rounded-xl border border-[#E6DFD6] bg-white px-3 text-[12.5px] font-medium text-[#1C1917] focus:border-[#EC6608] focus:outline-none"
          >
            <option value="">
              {statusColorsLoading ? "Loading colors..." : "All Color Codes"}
            </option>
            {voterStatusColors.map((item) => (
              <option key={item.colorCode} value={item.colorCode}>
                Color: {formatColorOptionLabel(item)}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by voted status"
            value={hasVotedFilter}
            onChange={(e) => {
              setHasVotedFilter(e.target.value as "all" | "true" | "false");
              setWardPage(1);
            }}
            className="h-9 rounded-xl border border-[#E6DFD6] bg-white px-3 text-[12.5px] font-medium text-[#1C1917] focus:border-[#EC6608] focus:outline-none"
          >
            <option value="all">Voted: All</option>
            <option value="true">Has Voted</option>
            <option value="false">Not Voted</option>
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleClearFilters}
              className="inline-flex h-9 items-center gap-1 rounded-xl border border-[#E6DFD6] bg-[#FAF8F5] px-3 text-xs font-semibold text-[#57534E] hover:bg-[#F2ECE5]"
            >
              <X className="h-3.5 w-3.5" />
              <span>Clear</span>
            </button>
          )}
        </div>

        {error && (
          <ErrorBanner
            message={error}
            onRetry={() => setRefreshTick((t) => t + 1)}
            className="mt-4"
          />
        )}

        <div className="mt-4 overflow-hidden rounded-xl border border-[#EAE4DC]">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-[13px]">
              <thead className="border-b border-[#EAE4DC] bg-[#FAF8F5] text-xs font-bold whitespace-nowrap text-[#57534E]">
                <tr>
                  <th className="px-4 py-3">Ward No.</th>
                  <th className="px-4 py-3">Party Code</th>
                  <th className="px-4 py-3">Ward Name</th>
                  <th className="px-4 py-3">No. of Voters</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2ECE5] bg-white">
                {loading ? (
                  <TableRowsSkeleton rows={6} columns={5} />
                ) : wards.length === 0 ? (
                  <TableEmptyRow
                    colSpan={5}
                    icon={<Landmark className="h-5 w-5" />}
                    title={
                      error
                        ? "Unable to display wards"
                        : "No wards match your filters"
                    }
                    description={
                      error
                        ? "Try refreshing to reload ward records."
                        : hasActiveFilters
                          ? "Try adjusting or clearing your active ward filters."
                          : "No ward records were returned."
                    }
                    actionLabel={
                      error
                        ? "Retry"
                        : hasActiveFilters
                          ? "Clear Filters"
                          : undefined
                    }
                    onAction={
                      error
                        ? () => setRefreshTick((t) => t + 1)
                        : hasActiveFilters
                          ? handleClearFilters
                          : undefined
                    }
                  />
                ) : (
                  wards.map((ward) => (
                    <tr
                      key={ward.id}
                      className="transition-colors hover:bg-[#FAF8F5]"
                    >
                      <td className="px-4 py-3 font-medium whitespace-nowrap text-[#292524] tabular-nums">
                        {ward.wardNo}
                      </td>
                      <td className="px-4 py-3 font-semibold whitespace-nowrap text-[#1C1917]">
                        {ward.partyCode}
                      </td>
                      <td className="px-4 py-3 font-medium text-[#292524]">
                        <div>{ward.wardName}</div>
                        <p className="text-[11.5px] font-normal text-[#78716C]">
                          {[ward.constituency, ward.city, ward.state]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                      </td>
                      <td className="px-4 py-3 font-semibold whitespace-nowrap text-[#292524] tabular-nums">
                        {formatIndianNumber(ward.voterCount)}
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
              {rangeStart} – {rangeEnd}
            </span>{" "}
            of{" "}
            <span className="font-semibold text-[#1C1917]">
              {pagination.total}
            </span>{" "}
            Wards
          </p>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={loading || !pagination.hasPrevPage}
              onClick={() => setWardPage((p) => Math.max(1, p - 1))}
              aria-label="Previous wards page"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E6DFD6] bg-white text-[#57534E] hover:bg-[#FAF8F5] disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="px-2 font-semibold text-[#1C1917]">
              {pagination.page} / {Math.max(1, pagination.totalPages)}
            </span>
            <button
              type="button"
              disabled={loading || !pagination.hasNextPage}
              onClick={() => setWardPage((p) => p + 1)}
              aria-label="Next wards page"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E6DFD6] bg-white text-[#57534E] hover:bg-[#FAF8F5] disabled:opacity-40"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </Card>

      <WardBoothsModal
        key={activeBoothsWard?.wardNo ?? "closed"}
        ward={activeBoothsWard}
        onClose={() => setActiveBoothsWard(null)}
      />
    </div>
  );
}
