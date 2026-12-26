"use client";

import { useEffect, useMemo, useState } from "react";
import {
  getAdminAssemblies,
  type AdminAssembly,
} from "@/lib/api/dashboard";
import axios from "axios";
import {
  Building2,
  CalendarCheck,
  ChevronLeft,
  ChevronRight,
  Eye,
  Phone,
  RotateCcw,
  Search,
  Users,
} from "lucide-react";
import { Card } from "@/components/ui/Card";
import {
  ErrorBanner,
  TableEmptyRow,
  TableRowsSkeleton,
} from "@/components/ui/Skeleton";
import { VoterDetailsModal } from "@/components/modals/VoterDetailsModal";
import {
  formatColorOptionLabel,
  formatStatusOptionLabel,
  getAdminEventNameMap,
  getEventVisitVoters,
  getPrOfficeVisitVoters,
  getVoters,
  getVoterStatusDisplay,
  parseVotersError,
} from "@/lib/api/voters";
import {
  getWards,
  type ApiWard,
  type WardsPagination,
  type WardVoter,
} from "@/lib/api/wards";
import { useDashboard } from "@/lib/context/DashboardContext";
import { cn } from "@/lib/utils/cn";
import { formatIndianNumber } from "@/lib/utils/format";

const PAGE_SIZE = 10;

type VotersTab = "all" | "event-visits" | "pr-office-visits";

const VOTERS_TABS: Array<{
  id: VotersTab;
  label: string;
  description: string;
}> = [
  {
    id: "all",
    label: "All Voters",
    description:
      "Search EPIC records, family assignments, and voter status across your constituency.",
  },
  {
    id: "event-visits",
    label: "Event Visiting List",
    description:
      "Voters who have attended one or more party events, ranked by event visit count.",
  },
  {
    id: "pr-office-visits",
    label: "PR Office Visiting List",
    description:
      "Voters who have visited the PR office, along with visit counts and recorded reasons.",
  },
];

const INITIAL_PAGINATION: WardsPagination = {
  page: 1,
  limit: PAGE_SIZE,
  total: 0,
  totalPages: 1,
  hasNextPage: false,
  hasPrevPage: false,
};

function formatVisitDateTime(value: string | null | undefined): string | null {
  if (!value) return null;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function VotersPage() {
  const {
    searchQuery,
    setSearchQuery,
    voterStatusColors,
    statusColorsLoading,
    logout,
  } = useDashboard();

  const [activeTab, setActiveTab] = useState<VotersTab>("all");
  const [voters, setVoters] = useState<WardVoter[]>([]);
  const [pagination, setPagination] =
    useState<WardsPagination>(INITIAL_PAGINATION);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [eventNameMap, setEventNameMap] = useState<Record<number, string>>({});

  const [wardOptions, setWardOptions] = useState<ApiWard[]>([]);
  const [assemblies, setAssemblies] = useState<AdminAssembly[]>([]);
  const [selectedAssemblyId, setSelectedAssemblyId] = useState<string>("");
  const [debouncedSearch, setDebouncedSearch] = useState(searchQuery);
  const [wardNoFilter, setWardNoFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [colorCodeFilter, setColorCodeFilter] = useState("");
  const [hasVotedFilter, setHasVotedFilter] = useState<"all" | "true" | "false">(
    "all"
  );
  const [genderFilter, setGenderFilter] = useState("all");
  const [ageFilter, setAgeFilter] = useState("all");
  const [sortBy, setSortBy] = useState<
    "default" | "name-asc" | "name-desc" | "age-asc" | "age-desc"
  >("default");
  const [page, setPage] = useState(1);
  const [refreshTick, setRefreshTick] = useState(0);
  const [activeVoter, setActiveVoter] = useState<WardVoter | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    const loadWardOptions = async () => {
      try {
        const res = await getWards({ limit: 100 }, controller.signal);
        if (!active) return;
        setWardOptions(res.data);
      } catch {
        // Ignore ward dropdown errors if cancelled or handled elsewhere.
      }
    };

    void loadWardOptions();

    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  useEffect(() => {
    if (activeTab !== "event-visits") return;

    const controller = new AbortController();
    let active = true;

    const loadEventNames = async () => {
      try {
        const map = await getAdminEventNameMap(controller.signal);
        if (!active) return;
        setEventNameMap(map);
      } catch {
        // Fallback to showing Event #ID chips if event lookup fails.
      }
    };

    void loadEventNames();

    return () => {
      active = false;
      controller.abort();
    };
  }, [activeTab, refreshTick]);

  useEffect(() => {
    const controller = new AbortController();
    getAdminAssemblies(controller.signal)
      .then((list) => setAssemblies(list))
      .catch(() => {});
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    const loadVoters = async () => {
      await Promise.resolve();
      if (!active) return;

      setLoading(true);
      setError(null);

      try {
        const res =
          activeTab === "event-visits"
            ? await getEventVisitVoters(
                {
                  search: debouncedSearch,
                  wards: wardNoFilter,
                  page,
                  limit: PAGE_SIZE,
                },
                controller.signal
              )
            : activeTab === "pr-office-visits"
              ? await getPrOfficeVisitVoters(
                  {
                    search: debouncedSearch,
                    wards: wardNoFilter,
                    page,
                    limit: PAGE_SIZE,
                  },
                  controller.signal
                )
              : await getVoters(
                  {
                    search: debouncedSearch,
                    wardNo: wardNoFilter,
                    status: statusFilter,
                    colorCode: colorCodeFilter,
                    hasVoted:
                      hasVotedFilter === "all"
                        ? undefined
                        : hasVotedFilter === "true",
                    page,
                    limit: PAGE_SIZE,
                  },
                  controller.signal
                );

        if (!active) return;
        setVoters(res.data);
        setPagination(res.pagination);
      } catch (err) {
        if (!active || axios.isCancel(err)) {
          return;
        }
        const { message, isUnauthorized } = parseVotersError(err);
        setError(message);
        setVoters([]);
        if (isUnauthorized) {
          logout();
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void loadVoters();

    return () => {
      active = false;
      controller.abort();
    };
  }, [
    activeTab,
    debouncedSearch,
    wardNoFilter,
    statusFilter,
    colorCodeFilter,
    hasVotedFilter,
    page,
    refreshTick,
    logout,
  ]);

  const handleTabChange = (nextTab: VotersTab) => {
    if (nextTab === activeTab) return;
    setActiveTab(nextTab);
    setPage(1);
    setError(null);
  };

  const resetFilters = () => {
    setSearchQuery("");
    setDebouncedSearch("");
    setWardNoFilter("");
    setStatusFilter("");
    setColorCodeFilter("");
    setHasVotedFilter("all");
    setGenderFilter("all");
    setAgeFilter("all");
    setSortBy("default");
    setPage(1);
  };

  const displayedVoters = useMemo(() => {
    if (activeTab !== "all") {
      return voters;
    }

    const filtered = voters.filter((voter) => {
      if (genderFilter !== "all") {
        const g = (voter.gender ?? "").trim().toLowerCase();
        if (g !== genderFilter.toLowerCase()) return false;
      }
      if (ageFilter !== "all") {
        const age = Number(voter.age ?? 0);
        if (ageFilter === "18-25" && (age < 18 || age > 25)) return false;
        if (ageFilter === "26-40" && (age < 26 || age > 40)) return false;
        if (ageFilter === "41-60" && (age < 41 || age > 60)) return false;
        if (ageFilter === "60+" && age <= 60) return false;
      }
      return true;
    });

    if (sortBy === "default") return filtered;

    return [...filtered].sort((a, b) => {
      if (sortBy === "name-asc") {
        return (a.fullName ?? "").localeCompare(b.fullName ?? "");
      }
      if (sortBy === "name-desc") {
        return (b.fullName ?? "").localeCompare(a.fullName ?? "");
      }
      if (sortBy === "age-asc") {
        return Number(a.age ?? 0) - Number(b.age ?? 0);
      }
      if (sortBy === "age-desc") {
        return Number(b.age ?? 0) - Number(a.age ?? 0);
      }
      return 0;
    });
  }, [activeTab, voters, genderFilter, ageFilter, sortBy]);

  const activeTabMeta =
    VOTERS_TABS.find((t) => t.id === activeTab) ?? VOTERS_TABS[0];
  const tableColSpan = activeTab === "pr-office-visits" ? 8 : 7;

  const totalPages = Math.max(1, pagination.totalPages);
  const rangeStart =
    pagination.total === 0
      ? 0
      : (pagination.page - 1) * pagination.limit + 1;
  const rangeEnd = Math.min(
    pagination.page * pagination.limit,
    pagination.total
  );

  return (
    <div className="space-y-6">
      <Card className="p-5 sm:p-6">
        {/* Header Row */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FDF0E6] text-[#D9581A]">
              {activeTab === "event-visits" ? (
                <CalendarCheck className="h-5.5 w-5.5" />
              ) : activeTab === "pr-office-visits" ? (
                <Building2 className="h-5.5 w-5.5" />
              ) : (
                <Users className="h-5.5 w-5.5" />
              )}
            </div>
            <div>
              <h1 className="text-lg font-extrabold tracking-tight text-[#1C1917] sm:text-xl">
                Voter Records Registry
              </h1>
              <p className="mt-0.5 text-[13px] text-[#78716C]">
                {activeTabMeta.description}
              </p>
            </div>
          </div>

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
        </div>

        {/* Tabs */}
        <div
          role="tablist"
          aria-label="Voter list views"
          className="mt-5 flex flex-wrap items-center gap-2 border-b border-[#EAE4DC] pb-3"
        >
          {VOTERS_TABS.map((tab) => {
            const isSelected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => handleTabChange(tab.id)}
                className={cn(
                  "inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-bold transition-colors",
                  isSelected
                    ? "border-[#E59A64] bg-[#FDF0E6] text-[#C85014]"
                    : "border-[#E6DFD6] bg-white text-[#57534E] hover:bg-[#FAF8F5] hover:text-[#1C1917]"
                )}
              >
                {tab.id === "all" && <Users className="h-3.5 w-3.5" />}
                {tab.id === "event-visits" && (
                  <CalendarCheck className="h-3.5 w-3.5" />
                )}
                {tab.id === "pr-office-visits" && (
                  <Building2 className="h-3.5 w-3.5" />
                )}
                <span>{tab.label}</span>
                {isSelected && !loading && !error && (
                  <span className="rounded-full bg-[#D9581A]/12 px-2 py-0.5 text-[11px] font-extrabold text-[#C85014] tabular-nums">
                    {formatIndianNumber(pagination.total)}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Search & Filters */}
        <div className="mt-4 flex flex-col gap-3">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-[#9CA3AF]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              placeholder={
                activeTab === "all"
                  ? "Search by EPIC No., Elector Name, Family, Ward, or Booth..."
                  : "Search by EPIC No., Elector Name, Mobile, Family, or Ward..."
              }
              className="h-10 w-full rounded-xl border border-[#E6DFD6] bg-white pr-3 pl-10 text-[13px] text-[#1C1917] placeholder-[#8C837A] focus:border-[#D9581A] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:flex lg:flex-wrap lg:items-center">
            <select
              aria-label="Filter voters by ward"
              value={wardNoFilter}
              onChange={(e) => {
                setWardNoFilter(e.target.value);
                setPage(1);
              }}
              className="h-10 rounded-xl border border-[#E6DFD6] bg-white px-3 text-[13px] font-medium text-[#292524] focus:border-[#D9581A] focus:outline-none"
            >
              <option value="">All Wards</option>
              {wardOptions.map((w) => (
                <option key={w.id} value={w.wardNo}>
                  Ward {w.wardNo} - {w.wardName}
                </option>
              ))}
            </select>

            {activeTab === "all" && (
              <>
                <select
                  aria-label="Filter voters by status"
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value);
                    setPage(1);
                  }}
                  className="h-10 rounded-xl border border-[#E6DFD6] bg-white px-3 text-[13px] font-medium text-[#292524] focus:border-[#D9581A] focus:outline-none"
                >
                  <option value="">
                    {statusColorsLoading ? "Loading statuses..." : "All Status"}
                  </option>
                  {voterStatusColors.map((item) => (
                    <option key={item.status} value={item.status}>
                      {formatStatusOptionLabel(item)}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filter voters by color code"
                  value={colorCodeFilter}
                  onChange={(e) => {
                    setColorCodeFilter(e.target.value);
                    setPage(1);
                  }}
                  className="h-10 rounded-xl border border-[#E6DFD6] bg-white px-3 text-[13px] font-medium text-[#292524] focus:border-[#D9581A] focus:outline-none"
                >
                  <option value="">
                    {statusColorsLoading ? "Loading colors..." : "All Colors"}
                  </option>
                  {voterStatusColors.map((item) => (
                    <option key={item.colorCode} value={item.colorCode}>
                      {formatColorOptionLabel(item)}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filter voters by gender"
                  value={genderFilter}
                  onChange={(e) => setGenderFilter(e.target.value)}
                  className="h-10 rounded-xl border border-[#E6DFD6] bg-white px-3 text-[13px] font-medium text-[#292524] focus:border-[#D9581A] focus:outline-none"
                >
                  <option value="all">Gender: All</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>

                <select
                  aria-label="Filter voters by age group"
                  value={ageFilter}
                  onChange={(e) => setAgeFilter(e.target.value)}
                  className="h-10 rounded-xl border border-[#E6DFD6] bg-white px-3 text-[13px] font-medium text-[#292524] focus:border-[#D9581A] focus:outline-none"
                >
                  <option value="all">Age: All</option>
                  <option value="18-25">18 - 25 yrs</option>
                  <option value="26-40">26 - 40 yrs</option>
                  <option value="41-60">41 - 60 yrs</option>
                  <option value="60+">60+ yrs</option>
                </select>

                <select
                  aria-label="Sort voters"
                  value={sortBy}
                  onChange={(e) =>
                    setSortBy(
                      e.target.value as
                        | "default"
                        | "name-asc"
                        | "name-desc"
                        | "age-asc"
                        | "age-desc"
                    )
                  }
                  className="h-10 rounded-xl border border-[#E6DFD6] bg-white px-3 text-[13px] font-medium text-[#292524] focus:border-[#D9581A] focus:outline-none"
                >
                  <option value="default">Sort: Default</option>
                  <option value="name-asc">Name: A - Z</option>
                  <option value="name-desc">Name: Z - A</option>
                  <option value="age-asc">Age: Low to High</option>
                  <option value="age-desc">Age: High to Low</option>
                </select>
              </>
            )}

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

        {error && (
          <ErrorBanner
            message={error}
            onRetry={() => setRefreshTick((t) => t + 1)}
            className="mt-4"
          />
        )}

        {/* Table */}
        <div className="mt-4 overflow-hidden rounded-xl border border-[#EAE4DC]">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[880px] text-left text-[13px]">
              <thead className="border-b border-[#EAE4DC] bg-[#FAF8F5] text-xs font-bold whitespace-nowrap text-[#57534E]">
                <tr>
                  <th className="px-4 py-3">Sr. No.</th>
                  <th className="px-4 py-3">EPIC No.</th>
                  <th className="px-4 py-3">Elector Name</th>
                  {activeTab === "all" ? (
                    <>
                      <th className="px-4 py-3">Ward</th>
                      <th className="px-4 py-3">Polling Booth</th>
                    </>
                  ) : (
                    <th className="px-4 py-3">Ward &amp; Booth</th>
                  )}
                  {activeTab === "event-visits" && (
                    <th className="px-4 py-3">Event Visits</th>
                  )}
                  {activeTab === "pr-office-visits" && (
                    <>
                      <th className="px-4 py-3">PR Visits</th>
                      <th className="px-4 py-3">Visit Reasons</th>
                    </>
                  )}
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2ECE5] bg-white">
                {loading ? (
                  <TableRowsSkeleton rows={6} columns={tableColSpan} />
                ) : voters.length === 0 ? (
                  <TableEmptyRow
                    colSpan={tableColSpan}
                    icon={
                      activeTab === "event-visits" ? (
                        <CalendarCheck className="h-5 w-5" />
                      ) : activeTab === "pr-office-visits" ? (
                        <Building2 className="h-5 w-5" />
                      ) : (
                        <Users className="h-5 w-5" />
                      )
                    }
                    title={
                      error
                        ? "Unable to display voters"
                        : activeTab === "event-visits"
                          ? "No event visiting records"
                          : activeTab === "pr-office-visits"
                            ? "No PR office visiting records"
                            : "No matching voter records"
                    }
                    description={
                      error
                        ? "Retry loading the voter list."
                        : activeTab === "all"
                          ? "No electors match the current search or filter criteria."
                          : "No visiting voters match the current search or ward filter."
                    }
                    actionLabel={error ? "Retry" : "Reset Filters"}
                    onAction={
                      error ? () => setRefreshTick((t) => t + 1) : resetFilters
                    }
                  />
                ) : displayedVoters.length === 0 ? (
                  <TableEmptyRow
                    colSpan={tableColSpan}
                    icon={<Users className="h-5 w-5" />}
                    title="No matching voter records"
                    description="No electors match the selected gender or age filter."
                    actionLabel="Reset Filters"
                    onAction={resetFilters}
                  />
                ) : (
                  displayedVoters.map((voter, idx) => {
                    const srNo =
                      (pagination.page - 1) * pagination.limit + idx + 1;
                    const { label, badgeClass, dotClass } =
                      getVoterStatusDisplay(
                        voter.status,
                        voter.colorCode,
                        voterStatusColors
                      );
                    const eventVisitCount = Number(
                      voter.event_visit_count ?? 0
                    );
                    const visitedEventIds = Array.isArray(
                      voter.visited_event_ids
                    )
                      ? voter.visited_event_ids
                      : [];
                    const prVisitCount = Number(
                      voter.total_pr_visit_count ?? 0
                    );
                    const prVisitReasons = Array.isArray(voter.pr_visit_reasons)
                      ? voter.pr_visit_reasons
                      : [];
                    const formattedVisitedAt = formatVisitDateTime(
                      voter.visitedAt
                    );

                    return (
                      <tr
                        key={voter.id}
                        className="transition-colors hover:bg-[#FAF8F5]"
                      >
                        <td className="px-4 py-3 align-middle font-medium whitespace-nowrap text-[#57534E] tabular-nums">
                          {srNo}
                        </td>
                        <td className="px-4 py-3 align-middle font-mono text-xs font-bold whitespace-nowrap text-[#C85014]">
                          <div>{voter.epicNumber}</div>
                          <p className="font-sans text-[11px] font-normal text-[#78716C]">
                            Part {voter.partNumber} &bull; #{voter.serialNumber}
                          </p>
                        </td>
                        <td className="px-4 py-3 align-middle whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <p className="font-semibold text-[#1C1917]">
                              {voter.fullName}
                            </p>
                            {voter.hasVoted && (
                              <span className="inline-flex items-center rounded-full bg-[#E6F7ED] px-2 py-0.5 text-[10.5px] font-bold text-[#15803D]">
                                Voted
                              </span>
                            )}
                            {voter.isVip && (
                              <span className="inline-flex items-center rounded-full bg-[#FEF3C7] px-2 py-0.5 text-[10.5px] font-bold text-[#B45309]">
                                VIP
                              </span>
                            )}
                          </div>
                          <p className="text-[11.5px] text-[#78716C]">
                            {voter.relationType}: {voter.relativeName} &bull;{" "}
                            {voter.age} yrs ({voter.gender})
                          </p>
                          {activeTab !== "all" && voter.mobile && (
                            <p className="mt-0.5 flex items-center gap-1 text-[11px] text-[#57534E]">
                              <Phone className="h-3 w-3 text-[#D9581A]" />
                              <span>{voter.mobile}</span>
                            </p>
                          )}
                        </td>

                        {activeTab === "all" ? (
                          <>
                            <td className="px-4 py-3 align-middle whitespace-nowrap text-[#44403C]">
                              <div>
                                Ward{" "}
                                {voter.wardNo || voter.family?.wardNo || "—"}
                              </div>
                              {voter.family?.constituency && (
                                <p className="text-[11.5px] text-[#78716C]">
                                  {voter.family.constituency}
                                </p>
                              )}
                            </td>
                            <td className="px-4 py-3 align-middle">
                              <p className="font-semibold text-[#1C1917]">
                                {voter.family?.familyCode ||
                                  `Family #${voter.familyId}`}
                                {voter.family?.houseNo
                                  ? ` • ${voter.family.houseNo}`
                                  : ""}
                              </p>
                              <p className="text-[11.5px] text-[#78716C]">
                                {voter.family?.pollingBooth || "—"}
                              </p>
                            </td>
                          </>
                        ) : (
                          <td className="px-4 py-3 align-middle">
                            <p className="font-semibold text-[#1C1917]">
                              Ward {voter.wardNo || voter.family?.wardNo || "—"}
                              {voter.wardName ? ` • ${voter.wardName}` : ""}
                            </p>
                            <p className="text-[11.5px] text-[#78716C]">
                              {voter.family?.pollingBooth || "—"}
                              {voter.area ? ` • ${voter.area}` : ""}
                            </p>
                          </td>
                        )}

                        {activeTab === "event-visits" && (
                          <td className="px-4 py-3 align-middle">
                            <div className="flex flex-col gap-1.5">
                              <span className="inline-flex w-fit items-center rounded-full border border-[#F0CEB3] bg-[#FDF0E6] px-2.5 py-0.5 text-xs font-bold text-[#C85014] tabular-nums">
                                {eventVisitCount}{" "}
                                {eventVisitCount === 1 ? "Event" : "Events"}
                              </span>
                              {visitedEventIds.length > 0 && (
                                <div className="flex flex-wrap gap-1">
                                  {visitedEventIds.slice(0, 3).map((evId) => (
                                    <span
                                      key={evId}
                                      className="inline-flex items-center rounded-md border border-[#EAE4DC] bg-[#FAF8F5] px-2 py-0.5 text-[11px] font-medium text-[#44403C]"
                                    >
                                      {eventNameMap[evId] ?? `Event #${evId}`}
                                    </span>
                                  ))}
                                  {visitedEventIds.length > 3 && (
                                    <span className="inline-flex items-center rounded-md bg-[#FAF8F5] px-1.5 py-0.5 text-[11px] font-semibold text-[#78716C]">
                                      +{visitedEventIds.length - 3} more
                                    </span>
                                  )}
                                </div>
                              )}
                            </div>
                          </td>
                        )}

                        {activeTab === "pr-office-visits" && (
                          <>
                            <td className="px-4 py-3 align-middle whitespace-nowrap">
                              <span className="inline-flex items-center rounded-full border border-[#F0CEB3] bg-[#FDF0E6] px-2.5 py-0.5 text-xs font-bold text-[#C85014] tabular-nums">
                                {prVisitCount}{" "}
                                {prVisitCount === 1 ? "Visit" : "Visits"}
                              </span>
                              {formattedVisitedAt && (
                                <p className="mt-1 text-[11px] text-[#78716C]">
                                  {formattedVisitedAt}
                                </p>
                              )}
                            </td>
                            <td className="px-4 py-3 align-middle">
                              {prVisitReasons.length > 0 ? (
                                <div className="flex max-w-xs flex-wrap gap-1">
                                  {prVisitReasons
                                    .slice(0, 3)
                                    .map((reason, reasonIdx) => (
                                      <span
                                        key={`${voter.id}-reason-${reasonIdx}`}
                                        className="inline-flex items-center rounded-md border border-[#EAE4DC] bg-[#FAF8F5] px-2 py-0.5 text-[11px] font-medium text-[#44403C]"
                                      >
                                        {reason}
                                      </span>
                                    ))}
                                  {prVisitReasons.length > 3 && (
                                    <span className="inline-flex items-center rounded-md bg-[#FAF8F5] px-1.5 py-0.5 text-[11px] font-semibold text-[#78716C]">
                                      +{prVisitReasons.length - 3} more
                                    </span>
                                  )}
                                </div>
                              ) : (
                                <span className="text-xs text-[#8C837A]">—</span>
                              )}
                            </td>
                          </>
                        )}

                        <td className="px-4 py-3 align-middle whitespace-nowrap">
                          <span
                            className={cn(
                              "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11.5px] font-semibold",
                              badgeClass
                            )}
                          >
                            <span
                              className={cn("h-2 w-2 rounded-full", dotClass)}
                            />
                            {label}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right align-middle whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => setActiveVoter(voter)}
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
              {rangeStart} – {rangeEnd}
            </span>{" "}
            of{" "}
            <span className="font-semibold text-[#1C1917]">
              {formatIndianNumber(pagination.total)}
            </span>{" "}
            {activeTab === "event-visits"
              ? "Event Visiting Voters"
              : activeTab === "pr-office-visits"
                ? "PR Office Visiting Voters"
                : "Registry Records"}
          </p>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={loading || !pagination.hasPrevPage}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              aria-label="Previous voters page"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E6DFD6] bg-white text-[#57534E] hover:bg-[#FAF8F5] disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="px-2 font-semibold text-[#1C1917]">
              {pagination.page} / {totalPages}
            </span>
            <button
              type="button"
              disabled={loading || !pagination.hasNextPage}
              onClick={() => setPage((p) => p + 1)}
              aria-label="Next voters page"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E6DFD6] bg-white text-[#57534E] hover:bg-[#FAF8F5] disabled:opacity-40"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </Card>

      <VoterDetailsModal
        key={activeVoter?.id ?? "closed"}
        voter={activeVoter}
        onVoterUpdated={(updated) => {
          setVoters((prev) =>
            prev.map((item) => (item.id === updated.id ? updated : item))
          );
          setActiveVoter(updated);
        }}
        onClose={() => setActiveVoter(null)}
      />
    </div>
  );
}
