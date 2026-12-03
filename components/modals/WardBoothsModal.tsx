"use client";

import { useEffect, useState } from "react";
import axios from "axios";
import {
  Building2,
  CheckCircle2,
  Home,
  Loader2,
  MapPin,
  Search,
  Users,
  X,
} from "lucide-react";
import {
  formatColorOptionLabel,
  formatStatusOptionLabel,
  getVoterStatusDisplay,
  parseVotersError,
  updateVoterStatus,
  updateVoterVoteStatus,
} from "@/lib/api/voters";
import {
  getWardByNo,
  getWardFamilies,
  getWardVoters,
  parseWardsError,
  type ApiWard,
  type ApiWardDetail,
  type WardFamily,
  type WardVoter,
} from "@/lib/api/wards";
import { useDashboard } from "@/lib/context/DashboardContext";
import { formatIndianNumber } from "@/lib/utils/format";
import { ErrorBanner, TableCardSkeleton } from "@/components/ui/Skeleton";

interface WardBoothsModalProps {
  ward: ApiWard | null;
  onClose: () => void;
}

export function WardBoothsModal({ ward, onClose }: WardBoothsModalProps) {
  const { logout, showToast, voterStatusColors, statusColorsLoading } =
    useDashboard();
  const [wardDetail, setWardDetail] = useState<ApiWardDetail | null>(null);
  const [votersList, setVotersList] = useState<WardVoter[] | null>(null);
  const [votersLoading, setVotersLoading] = useState(false);
  const [votersError, setVotersError] = useState<string | null>(null);
  const [updatingVoterId, setUpdatingVoterId] = useState<number | null>(null);
  const [updatingStatusVoterId, setUpdatingStatusVoterId] = useState<
    number | null
  >(null);
  const [votersRefreshTick, setVotersRefreshTick] = useState(0);
  const [familiesList, setFamiliesList] = useState<WardFamily[] | null>(null);
  const [familiesLoading, setFamiliesLoading] = useState(false);
  const [familiesError, setFamiliesError] = useState<string | null>(null);
  const [familiesRefreshTick, setFamiliesRefreshTick] = useState(0);
  const [activeTab, setActiveTab] = useState<"voters" | "families">("voters");

  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [colorCodeFilter, setColorCodeFilter] = useState("");
  const [hasVotedFilter, setHasVotedFilter] = useState<"all" | "true" | "false">(
    "all"
  );

  useEffect(() => {
    if (!ward) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [ward, onClose]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    if (!ward?.wardNo) return;

    const controller = new AbortController();
    let active = true;

    const loadWardDetails = async () => {
      try {
        const detail = await getWardByNo(
          ward.wardNo,
          {},
          controller.signal
        );

        if (!active) return;
        setWardDetail(detail);
      } catch (err) {
        if (!active || axios.isCancel(err)) {
          return;
        }
        const { isUnauthorized } = parseWardsError(err);
        if (isUnauthorized) {
          logout();
          onClose();
        }
      }
    };

    void loadWardDetails();

    return () => {
      active = false;
      controller.abort();
    };
  }, [ward?.wardNo, logout, onClose]);

  useEffect(() => {
    if (!ward?.wardNo || activeTab !== "voters") return;

    const controller = new AbortController();
    let active = true;

    const loadVoters = async () => {
      await Promise.resolve();
      if (!active) return;

      setVotersLoading(true);
      setVotersError(null);

      try {
        const list = await getWardVoters(
          ward.wardNo,
          {
            search: debouncedSearch,
            status: statusFilter,
            colorCode: colorCodeFilter,
            hasVoted:
              hasVotedFilter === "all" ? undefined : hasVotedFilter === "true",
          },
          controller.signal
        );

        if (!active) return;
        setVotersList(list);
      } catch (err) {
        if (!active || axios.isCancel(err)) {
          return;
        }
        const { message, isUnauthorized } = parseWardsError(err);
        setVotersError(message);
        if (isUnauthorized) {
          logout();
          onClose();
        }
      } finally {
        if (active) {
          setVotersLoading(false);
        }
      }
    };

    void loadVoters();

    return () => {
      active = false;
      controller.abort();
    };
  }, [
    ward?.wardNo,
    activeTab,
    debouncedSearch,
    statusFilter,
    colorCodeFilter,
    hasVotedFilter,
    votersRefreshTick,
    logout,
    onClose,
  ]);

  useEffect(() => {
    if (!ward?.wardNo || activeTab !== "families") return;

    const controller = new AbortController();
    let active = true;

    const loadFamilies = async () => {
      await Promise.resolve();
      if (!active) return;

      setFamiliesLoading(true);
      setFamiliesError(null);

      try {
        const list = await getWardFamilies(
          ward.wardNo,
          undefined,
          controller.signal
        );
        if (!active) return;
        setFamiliesList(list);
      } catch (err) {
        if (!active || axios.isCancel(err)) {
          return;
        }
        const { message, isUnauthorized } = parseWardsError(err);
        setFamiliesError(message);
        if (isUnauthorized) {
          logout();
          onClose();
        }
      } finally {
        if (active) {
          setFamiliesLoading(false);
        }
      }
    };

    void loadFamilies();

    return () => {
      active = false;
      controller.abort();
    };
  }, [ward?.wardNo, activeTab, familiesRefreshTick, logout, onClose]);

  if (!ward) return null;

  const displayWard = wardDetail ?? ward;
  const rawFamilies = familiesList ?? wardDetail?.families ?? [];
  const searchTerm = debouncedSearch.trim().toLowerCase();
  const families = searchTerm
    ? rawFamilies.filter((f) =>
        [
          f.familyCode,
          f.headName,
          f.houseNo,
          f.addressLine,
          f.pollingBooth,
          f.city,
        ]
          .filter(Boolean)
          .some((field) => field.toLowerCase().includes(searchTerm))
      )
    : rawFamilies;
  const voters = votersList ?? wardDetail?.voters ?? [];

  const turnoutPct =
    displayWard.voterCount > 0
      ? Math.round((displayWard.votedCount / displayWard.voterCount) * 100)
      : 0;

  const hasActiveFilters = Boolean(
    searchInput.trim() ||
      statusFilter ||
      colorCodeFilter ||
      hasVotedFilter !== "all"
  );

  const handleClearFilters = () => {
    setSearchInput("");
    setDebouncedSearch("");
    setStatusFilter("");
    setColorCodeFilter("");
    setHasVotedFilter("all");
  };

  const handleToggleVoterVoteStatus = async (targetVoter: WardVoter) => {
    setVotersError(null);
    setUpdatingVoterId(targetVoter.id);

    try {
      const updated = await updateVoterVoteStatus(
        targetVoter.id,
        !targetVoter.hasVoted
      );
      setVotersList((prev) =>
        prev
          ? prev.map((item) => (item.id === updated.id ? updated : item))
          : prev
      );
      setWardDetail((prev) => {
        if (!prev) return prev;
        const delta =
          updated.hasVoted === targetVoter.hasVoted
            ? 0
            : updated.hasVoted
              ? 1
              : -1;
        return {
          ...prev,
          votedCount: Math.max(0, prev.votedCount + delta),
          voters: prev.voters.map((item) =>
            item.id === updated.id ? updated : item
          ),
        };
      });
      showToast(
        `${updated.fullName} marked as ${updated.hasVoted ? "Voted" : "Not Voted"}.`
      );
    } catch (err) {
      const { message, isUnauthorized } = parseVotersError(err);
      setVotersError(message);
      if (isUnauthorized) {
        logout();
        onClose();
      }
    } finally {
      setUpdatingVoterId(null);
    }
  };

  const handleVoterStatusChange = async (
    targetVoter: WardVoter,
    selectedColorCode: string
  ) => {
    const matched = voterStatusColors.find(
      (item) => item.colorCode === selectedColorCode
    );
    const payload = matched
      ? { colorCode: matched.colorCode, status: matched.status }
      : { colorCode: selectedColorCode };

    setVotersError(null);
    setUpdatingStatusVoterId(targetVoter.id);

    try {
      const updated = await updateVoterStatus(targetVoter.id, payload);
      setVotersList((prev) =>
        prev
          ? prev.map((item) => (item.id === updated.id ? updated : item))
          : prev
      );
      setWardDetail((prev) =>
        prev
          ? {
              ...prev,
              voters: prev.voters.map((item) =>
                item.id === updated.id ? updated : item
              ),
            }
          : prev
      );
      const nextDisplay = getVoterStatusDisplay(
        updated.status,
        updated.colorCode,
        voterStatusColors
      );
      showToast(`${updated.fullName} status updated to ${nextDisplay.label}.`);
    } catch (err) {
      const { message, isUnauthorized } = parseVotersError(err);
      setVotersError(message);
      if (isUnauthorized) {
        logout();
        onClose();
      }
    } finally {
      setUpdatingStatusVoterId(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/45 p-3 backdrop-blur-[2px] sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ward-booths-title"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-[#EAE4DC] bg-white shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-[#EFEAE3] bg-gradient-to-r from-[#FFFDFB] via-[#FEF7F0] to-[#FCEFE4] px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#D9581A] text-white">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="ward-booths-title"
                className="text-base font-extrabold text-[#1C1917]"
              >
                Ward {displayWard.wardNo} — {displayWard.wardName}
              </h2>
              <p className="text-xs text-[#78716C]">
                {displayWard.partyName} ({displayWard.partyCode}) ·{" "}
                {displayWard.constituency}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close ward details"
            className="rounded-lg p-1.5 text-[#78716C] hover:bg-white/70 hover:text-[#1C1917]"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          {/* Summary Stats */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="flex items-center gap-3 rounded-xl border border-[#F6DFCE] bg-[#FDF4EC] px-4 py-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#FDE4CF] text-[#D9581A]">
                <Home className="h-4.5 w-4.5" />
              </div>
              <div>
                <p className="text-base font-extrabold text-[#1C1917] tabular-nums">
                  {formatIndianNumber(displayWard.familyCount)}
                </p>
                <p className="text-xs font-medium text-[#78716C]">Families</p>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-xl border border-[#F6DFCE] bg-[#FDF4EC] px-4 py-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#FDE4CF] text-[#D9581A]">
                <Users className="h-4.5 w-4.5" />
              </div>
              <div>
                <p className="text-base font-extrabold text-[#1C1917] tabular-nums">
                  {formatIndianNumber(displayWard.voterCount)}
                </p>
                <p className="text-xs font-medium text-[#78716C]">
                  Total Voters
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-xl border border-[#E6E9DF] bg-[#F8FBF5] px-4 py-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#66BB33] text-white">
                <CheckCircle2 className="h-4.5 w-4.5" />
              </div>
              <div>
                <p className="text-base font-extrabold text-[#1C1917] tabular-nums">
                  {formatIndianNumber(displayWard.votedCount)} ({turnoutPct}%)
                </p>
                <p className="text-xs font-medium text-[#78716C]">Voted</p>
              </div>
            </div>
          </div>

          {/* Polling Booth & Location */}
          <div className="overflow-hidden rounded-xl border border-[#EAE4DC]">
            <div className="border-b border-[#EAE4DC] bg-[#FAF8F5] px-4 py-2.5 text-xs font-bold text-[#57534E]">
              Polling Booth &amp; Location Details
            </div>
            <div className="divide-y divide-[#F2ECE5] bg-white text-[13px]">
              <div className="flex items-start justify-between gap-4 px-4 py-2.5">
                <span className="text-[#78716C]">Polling Booth</span>
                <span className="text-right font-semibold text-[#1C1917]">
                  {displayWard.pollingBooth || "—"}
                </span>
              </div>
              <div className="flex items-start justify-between gap-4 px-4 py-2.5">
                <span className="flex items-center gap-1.5 text-[#78716C]">
                  <MapPin className="h-3.5 w-3.5 text-[#D9581A]" />
                  <span>Location</span>
                </span>
                <span className="text-right font-semibold text-[#1C1917]">
                  {[displayWard.constituency, displayWard.city, displayWard.state]
                    .filter(Boolean)
                    .join(", ") || "—"}
                  {displayWard.pincode ? ` - ${displayWard.pincode}` : ""}
                </span>
              </div>
            </div>
          </div>

          {/* Filters & Tabs */}
          <div className="flex flex-col gap-3 rounded-xl border border-[#EAE4DC] bg-[#FAF8F5] p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex rounded-xl border border-[#E6DFD6] bg-white p-1">
                <button
                  type="button"
                  onClick={() => setActiveTab("voters")}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                    activeTab === "voters"
                      ? "bg-[#EC6608] text-white"
                      : "text-[#57534E] hover:bg-[#FAF8F5]"
                  }`}
                >
                  People ({voters.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("families")}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                    activeTab === "families"
                      ? "bg-[#EC6608] text-white"
                      : "text-[#57534E] hover:bg-[#FAF8F5]"
                  }`}
                >
                  Families ({families.length})
                </button>
              </div>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleClearFilters}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#E6DFD6] bg-white px-2.5 py-1 text-xs font-semibold text-[#57534E] hover:bg-[#F2ECE5]"
                >
                  <X className="h-3.5 w-3.5" />
                  <span>Clear filters</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
              <div className="relative">
                <Search className="pointer-events-none absolute top-2.5 left-3 h-3.5 w-3.5 text-[#9CA3AF]" />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  aria-label="Search families or people in ward"
                  placeholder="Search name, EPIC, family..."
                  className="h-8.5 w-full rounded-lg border border-[#E6DFD6] bg-white pr-2.5 pl-8 text-xs text-[#1C1917] placeholder-[#8C837A] focus:border-[#EC6608] focus:outline-none"
                />
              </div>

              <select
                aria-label="Filter ward voters by status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="h-8.5 rounded-lg border border-[#E6DFD6] bg-white px-2.5 text-xs font-medium text-[#1C1917] focus:border-[#EC6608] focus:outline-none"
              >
                <option value="">
                  {statusColorsLoading
                    ? "Loading statuses..."
                    : "All Statuses"}
                </option>
                {voterStatusColors.map((item) => (
                  <option key={item.status} value={item.status}>
                    Status: {formatStatusOptionLabel(item)}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter ward voters by color code"
                value={colorCodeFilter}
                onChange={(e) => setColorCodeFilter(e.target.value)}
                className="h-8.5 rounded-lg border border-[#E6DFD6] bg-white px-2.5 text-xs font-medium text-[#1C1917] focus:border-[#EC6608] focus:outline-none"
              >
                <option value="">
                  {statusColorsLoading
                    ? "Loading colors..."
                    : "All Color Codes"}
                </option>
                {voterStatusColors.map((item) => (
                  <option key={item.colorCode} value={item.colorCode}>
                    Color: {formatColorOptionLabel(item)}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter ward voters by voted status"
                value={hasVotedFilter}
                onChange={(e) =>
                  setHasVotedFilter(
                    e.target.value as "all" | "true" | "false"
                  )
                }
                className="h-8.5 rounded-lg border border-[#E6DFD6] bg-white px-2.5 text-xs font-medium text-[#1C1917] focus:border-[#EC6608] focus:outline-none"
              >
                <option value="all">Voted: All</option>
                <option value="true">Has Voted</option>
                <option value="false">Not Voted</option>
              </select>
            </div>
          </div>

          {activeTab === "voters" && votersError && (
            <ErrorBanner
              message={votersError}
              onRetry={() => setVotersRefreshTick((t) => t + 1)}
            />
          )}

          {activeTab === "families" && familiesError && (
            <ErrorBanner
              message={familiesError}
              onRetry={() => setFamiliesRefreshTick((t) => t + 1)}
            />
          )}

          {/* Families / People Table */}
          {activeTab === "voters" ? (
            votersLoading ? (
              <TableCardSkeleton
                rows={4}
                columns={6}
                minWidthClassName="min-w-[700px]"
              />
            ) : voters.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#E6DFD6] bg-[#FAF8F5] px-4 py-8 text-center">
                <Users className="mx-auto h-8 w-8 text-[#C8B8A8]" />
                <p className="mt-2 text-sm font-semibold text-[#57534E]">
                  No people found under this ward.
                </p>
              </div>
            ) : (
              <div className="overflow-hidden rounded-xl border border-[#EAE4DC]">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[700px] text-left text-[12.5px]">
                    <thead className="border-b border-[#EAE4DC] bg-[#FAF8F5] text-xs font-bold whitespace-nowrap text-[#57534E]">
                      <tr>
                        <th className="px-3.5 py-2.5">EPIC / Serial</th>
                        <th className="px-3.5 py-2.5">Full Name</th>
                        <th className="px-3.5 py-2.5">Family / House</th>
                        <th className="px-3.5 py-2.5">Age / Gender</th>
                        <th className="px-3.5 py-2.5">Status / Color</th>
                        <th className="px-3.5 py-2.5 text-right">Voted</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F2ECE5] bg-white">
                      {voters.map((voter) => {
                        const { label: statusLabel, badgeClass } =
                          getVoterStatusDisplay(
                            voter.status,
                            voter.colorCode,
                            voterStatusColors
                          );

                        return (
                          <tr key={voter.id} className="hover:bg-[#FAF8F5]">
                            <td className="px-3.5 py-2.5 whitespace-nowrap">
                              <p className="font-bold text-[#1C1917]">
                                {voter.epicNumber}
                              </p>
                              <p className="text-[11px] text-[#78716C]">
                                Part {voter.partNumber} · #{voter.serialNumber}
                              </p>
                            </td>
                            <td className="px-3.5 py-2.5">
                              <p className="font-semibold text-[#1C1917]">
                                {voter.fullName}
                              </p>
                              <p className="text-[11px] text-[#78716C]">
                                {voter.relationType}: {voter.relativeName}
                                {voter.relationshipToHead
                                  ? ` (${voter.relationshipToHead})`
                                  : ""}
                              </p>
                            </td>
                            <td className="px-3.5 py-2.5">
                              <p className="font-medium text-[#292524]">
                                {voter.family?.familyCode ||
                                  `Family #${voter.familyId}`}
                              </p>
                              <p className="text-[11px] text-[#78716C]">
                                {voter.family?.houseNo
                                  ? `House ${voter.family.houseNo}`
                                  : voter.mobile || "—"}
                              </p>
                            </td>
                            <td className="px-3.5 py-2.5 whitespace-nowrap text-[#57534E]">
                              {voter.age} yrs · {voter.gender}
                            </td>
                            <td className="px-3.5 py-2.5 whitespace-nowrap">
                              {voterStatusColors.length > 0 ? (
                                <div className="inline-flex items-center gap-1.5">
                                  <select
                                    aria-label={`Update status for ${voter.fullName}`}
                                    disabled={updatingStatusVoterId === voter.id}
                                    value={voter.colorCode || ""}
                                    onChange={(e) =>
                                      void handleVoterStatusChange(
                                        voter,
                                        e.target.value
                                      )
                                    }
                                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold focus:outline-none disabled:opacity-60 ${badgeClass}`}
                                  >
                                    {voterStatusColors.map((item) => (
                                      <option
                                        key={item.colorCode}
                                        value={item.colorCode}
                                        className="bg-white text-[#1C1917]"
                                      >
                                        {formatStatusOptionLabel(item)}
                                      </option>
                                    ))}
                                  </select>
                                  {updatingStatusVoterId === voter.id && (
                                    <Loader2 className="h-3 w-3 animate-spin text-[#EC6608]" />
                                  )}
                                </div>
                              ) : (
                                <span
                                  className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${badgeClass}`}
                                >
                                  {statusLabel}
                                </span>
                              )}
                            </td>
                            <td className="px-3.5 py-2.5 text-right whitespace-nowrap">
                              <button
                                type="button"
                                disabled={updatingVoterId === voter.id}
                                onClick={() =>
                                  void handleToggleVoterVoteStatus(voter)
                                }
                                title={
                                  voter.hasVoted
                                    ? "Click to mark as Not Voted"
                                    : "Click to mark as Voted"
                                }
                                className={
                                  voter.hasVoted
                                    ? "inline-flex items-center gap-1 rounded-full bg-[#E6F7ED] px-2.5 py-0.5 text-[11px] font-bold text-[#15803D] transition-colors hover:bg-[#D4F3DF] disabled:opacity-60"
                                    : "inline-flex items-center gap-1 rounded-full bg-[#F5F5F4] px-2.5 py-0.5 text-[11px] font-semibold text-[#78716C] transition-colors hover:bg-[#EAE4DC] disabled:opacity-60"
                                }
                              >
                                {updatingVoterId === voter.id && (
                                  <Loader2 className="h-3 w-3 animate-spin" />
                                )}
                                <span>
                                  {voter.hasVoted ? "Voted" : "Pending"}
                                </span>
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )
          ) : familiesLoading ? (
            <TableCardSkeleton
              rows={4}
              columns={5}
              minWidthClassName="min-w-[700px]"
            />
          ) : families.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#E6DFD6] bg-[#FAF8F5] px-4 py-8 text-center">
              <Home className="mx-auto h-8 w-8 text-[#C8B8A8]" />
              <p className="mt-2 text-sm font-semibold text-[#57534E]">
                No families found under this ward.
              </p>
            </div>
          ) : (
            <div className="overflow-hidden rounded-xl border border-[#EAE4DC]">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[700px] text-left text-[12.5px]">
                  <thead className="border-b border-[#EAE4DC] bg-[#FAF8F5] text-xs font-bold whitespace-nowrap text-[#57534E]">
                    <tr>
                      <th className="px-3.5 py-2.5">Family Code</th>
                      <th className="px-3.5 py-2.5">Head of Family</th>
                      <th className="px-3.5 py-2.5">House &amp; Address</th>
                      <th className="px-3.5 py-2.5">Polling Booth</th>
                      <th className="px-3.5 py-2.5 text-right">Members</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F2ECE5] bg-white">
                    {families.map((family) => (
                      <tr key={family.id} className="hover:bg-[#FAF8F5]">
                        <td className="px-3.5 py-2.5 font-bold whitespace-nowrap text-[#1C1917]">
                          {family.familyCode}
                        </td>
                        <td className="px-3.5 py-2.5 font-semibold text-[#292524]">
                          {family.headName}
                        </td>
                        <td className="px-3.5 py-2.5 text-[#57534E]">
                          <span className="font-medium text-[#1C1917]">
                            {family.houseNo}
                          </span>
                          {family.addressLine ? `, ${family.addressLine}` : ""}
                        </td>
                        <td className="px-3.5 py-2.5 text-xs text-[#57534E]">
                          {family.pollingBooth || "—"}
                        </td>
                        <td className="px-3.5 py-2.5 text-right font-bold whitespace-nowrap text-[#1C1917] tabular-nums">
                          {formatIndianNumber(family.memberCount ?? 0)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        <div className="flex justify-end border-t border-[#EFEAE3] px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-[#E59A64] bg-white px-4 py-2 text-xs font-bold text-[#C85014] hover:bg-[#FDF1E8]"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
