"use client";

import { useEffect, useState } from "react";
import axios from "axios";
import {
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  Loader2,
  Mail,
  Phone,
  Users,
  X,
} from "lucide-react";
import {
  getFieldExecutiveById,
  parseFieldExecutivesError,
  type FieldExecutive,
  type FieldExecutiveDetail,
} from "@/lib/api/field-executives";
import {
  getVoterStatusDisplay,
  VOTER_COLOR_BADGES,
} from "@/lib/api/voters";
import { useDashboard } from "@/lib/context/DashboardContext";
import { formatIndianNumber } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";
import {
  ErrorBanner,
  Skeleton,
  TableCardSkeleton,
} from "@/components/ui/Skeleton";

interface OperatorDetailsModalProps {
  operator: FieldExecutive | null;
  onClose: () => void;
}

function getInitials(name: string): string {
  return (
    name
      .replace(/\./g, "")
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") || "FE"
  );
}

function formatDateTime(value: string | null | undefined): string {
  if (!value) return "Never";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function formatColorLabel(
  colorCode: string | null | undefined,
  meaning: string | null | undefined,
  status?: string | null
): string {
  const safeColor = colorCode?.trim() ?? "";
  const safeMeaning = meaning?.trim() || status?.trim() || "";
  const color = safeColor
    ? safeColor.charAt(0).toUpperCase() + safeColor.slice(1)
    : "";
  const label = safeMeaning
    ? safeMeaning.charAt(0).toUpperCase() + safeMeaning.slice(1)
    : "";

  if (label && color && label.toLowerCase() !== color.toLowerCase()) {
    return `${label} (${color})`;
  }
  return label || color || "Unknown";
}

export function OperatorDetailsModal({
  operator,
  onClose,
}: OperatorDetailsModalProps) {
  const { voterStatusColors, logout } = useDashboard();
  const [detail, setDetail] = useState<FieldExecutiveDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  useEffect(() => {
    if (!operator) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [operator, onClose]);

  useEffect(() => {
    if (!operator?.id) return;

    const controller = new AbortController();
    let active = true;

    const loadDetail = async () => {
      await Promise.resolve();
      if (!active) return;

      setLoading(true);
      setError(null);

      try {
        const res = await getFieldExecutiveById(operator.id, controller.signal);
        if (!active) return;
        setDetail(res);
      } catch (err) {
        if (!active || axios.isCancel(err)) {
          return;
        }
        const { message, isUnauthorized } = parseFieldExecutivesError(err);
        setError(message);
        if (isUnauthorized) {
          logout();
          onClose();
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void loadDetail();

    return () => {
      active = false;
      controller.abort();
    };
  }, [operator?.id, refreshTick, logout, onClose]);

  if (!operator) return null;

  const exec = detail ?? operator;
  const visitStats = detail?.visitStats;
  const visitedVoters = detail?.visitedVoters ?? [];
  const totalVisited = visitStats?.totalVisited ?? exec.visitedVotersCount;
  const supportiveRate =
    totalVisited > 0
      ? Math.round((exec.supportiveVotersCount / totalVisited) * 100)
      : 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/45 p-3 backdrop-blur-[2px] sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="operator-modal-title"
      onClick={onClose}
    >
      <div
        className="max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-[#EAE4DC] bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Officer Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[#EFEAE3] px-5 py-4 sm:px-7 sm:py-5">
          <div className="flex items-center gap-3.5 sm:gap-4">
            <div className="flex h-13 w-13 shrink-0 items-center justify-center rounded-full bg-[#FCE4D0] p-1 sm:h-14 sm:w-14">
              <div className="flex h-full w-full items-center justify-center rounded-full bg-[#E06222] text-base font-extrabold text-white">
                {getInitials(exec.name)}
              </div>
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2
                  id="operator-modal-title"
                  className="text-lg font-extrabold tracking-tight text-[#1C1917] sm:text-xl"
                >
                  {exec.name}
                </h2>
                {loading && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#78716C]">
                    <Loader2 className="h-3 w-3 animate-spin text-[#EC6608]" />
                    <span>Syncing...</span>
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-xs font-medium text-[#57534E] sm:text-[13px]">
                Field Executive &bull; {exec.partyName} ({exec.partyCode})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold",
                exec.isActive
                  ? "bg-[#E6F7ED] text-[#15803D]"
                  : "bg-[#FCE8EA] text-[#BE123C]"
              )}
            >
              <span
                className={cn(
                  "h-1.5 w-1.5 rounded-full",
                  exec.isActive ? "bg-[#16A34A]" : "bg-[#DC2626]"
                )}
              />
              {exec.isActive ? "Active" : "Inactive"}
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close executive details"
              className="rounded-lg p-1.5 text-[#78716C] hover:bg-[#FAF8F5] hover:text-[#1C1917]"
            >
              <X className="h-4.5 w-4.5" />
            </button>
          </div>
        </div>

        <div className="space-y-4 p-5 sm:p-6">
          {error && (
            <ErrorBanner
              message={error}
              onRetry={() => setRefreshTick((t) => t + 1)}
            />
          )}

          {/* Performance Stats */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="flex items-center gap-3 rounded-xl border border-[#F6DFCE] bg-[#FDF4EC] px-4 py-3.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#FDE4CF] text-[#D9581A]">
                <Users className="h-4.5 w-4.5" />
              </div>
              <div>
                <p className="text-lg font-extrabold text-[#1C1917] tabular-nums">
                  {formatIndianNumber(totalVisited)}
                  {visitStats?.partyTotalVoters
                    ? ` / ${formatIndianNumber(visitStats.partyTotalVoters)}`
                    : ""}
                </p>
                <p className="text-xs font-medium text-[#78716C]">
                  Visited Voters
                  {typeof visitStats?.visitPercentage === "number"
                    ? ` (${visitStats.visitPercentage}%)`
                    : ""}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-xl border border-[#E6E9DF] bg-[#F8FBF5] px-4 py-3.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#66BB33] text-white">
                <CheckCircle2 className="h-4.5 w-4.5" />
              </div>
              <div>
                <p className="text-lg font-extrabold text-[#1C1917] tabular-nums">
                  {formatIndianNumber(exec.supportiveVotersCount)}
                </p>
                <p className="text-xs font-medium text-[#78716C]">
                  Supportive Voters
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-xl border border-[#EFEAE3] bg-[#FAF8F5] px-4 py-3.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#FDECE0] text-[#D9581A]">
                <CheckCircle2 className="h-4.5 w-4.5" />
              </div>
              <div>
                <p className="text-lg font-extrabold text-[#1C1917] tabular-nums">
                  {supportiveRate}%
                </p>
                <p className="text-xs font-medium text-[#78716C]">
                  Support Rate
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-xl border border-[#EFEAE3] bg-[#FAF8F5] px-4 py-3.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#E6F7ED] text-[#15803D]">
                <CheckCircle2 className="h-4.5 w-4.5" />
              </div>
              <div>
                {loading && !detail ? (
                  <Skeleton className="mb-1 h-6 w-14" />
                ) : (
                  <p className="text-lg font-extrabold text-[#1C1917] tabular-nums">
                    {visitStats ? formatIndianNumber(visitStats.votedCount) : "—"}
                  </p>
                )}
                <p className="text-xs font-medium text-[#78716C]">
                  Voted Count
                </p>
              </div>
            </div>
          </div>

          {/* Contact & Account Details */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex items-center gap-3 rounded-xl border border-[#EFEAE3] bg-[#FCFBF9] px-4 py-3">
              <Mail className="h-4 w-4 shrink-0 text-[#D9581A]" />
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-[#78716C]">Email</p>
                <p className="truncate text-sm font-bold text-[#1C1917]">
                  {exec.email || "—"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-xl border border-[#EFEAE3] bg-[#FCFBF9] px-4 py-3">
              <Phone className="h-4 w-4 shrink-0 text-[#D9581A]" />
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-[#78716C]">Phone</p>
                <p className="truncate text-sm font-bold text-[#1C1917]">
                  {exec.phone || "—"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-xl border border-[#EFEAE3] bg-[#FCFBF9] px-4 py-3">
              <Building2 className="h-4 w-4 shrink-0 text-[#D9581A]" />
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-[#78716C]">Party</p>
                <p className="truncate text-sm font-bold text-[#1C1917]">
                  {exec.partyName} ({exec.partyCode})
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-xl border border-[#EFEAE3] bg-[#FCFBF9] px-4 py-3">
              <Clock className="h-4 w-4 shrink-0 text-[#D9581A]" />
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-[#78716C]">
                  Last Login
                </p>
                <p className="truncate text-sm font-bold text-[#1C1917]">
                  {formatDateTime(exec.lastLoginAt)}
                </p>
              </div>
            </div>
          </div>

          {/* Status Color Breakdown */}
          {loading && !detail ? (
            <div className="rounded-xl border border-[#EAE4DC] bg-[#FAF8F5] p-4">
              <Skeleton className="mb-2.5 h-3.5 w-44" />
              <div className="flex flex-wrap gap-2">
                {Array.from({ length: 5 }, (_, idx) => (
                  <Skeleton
                    key={idx}
                    rounded="full"
                    className="h-6 w-28"
                  />
                ))}
              </div>
            </div>
          ) : (
            visitStats &&
            visitStats.statusColors.length > 0 && (
              <div className="rounded-xl border border-[#EAE4DC] bg-[#FAF8F5] p-4">
                <p className="mb-2.5 text-xs font-bold text-[#1C1917]">
                  Status &amp; Color Code Breakdown
                </p>
                <div className="flex flex-wrap gap-2">
                  {visitStats.statusColors.map((item, idx) => {
                    const key =
                      (item.colorCode ?? item.status)?.toLowerCase() ?? "";
                    const styles = VOTER_COLOR_BADGES[key] ?? {
                      badge: "bg-white text-[#57534E] border-[#E6DFD6]",
                      dot: "bg-[#78716C]",
                    };
                    return (
                      <span
                        key={`${item.colorCode ?? item.status ?? "status"}-${idx}`}
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold",
                          styles.badge
                        )}
                      >
                        <span
                          className={cn("h-2 w-2 rounded-full", styles.dot)}
                        />
                        <span>
                          {formatColorLabel(
                            item.colorCode,
                            item.meaning,
                            item.status
                          )}
                          : {formatIndianNumber(item.count)} ({item.percentage}%)
                        </span>
                      </span>
                    );
                  })}
                </div>
              </div>
            )
          )}

          {/* Visited Voters List */}
          <div>
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <p className="text-sm font-bold text-[#1C1917]">
                Visited Voters
              </p>
              <div className="text-xs text-[#78716C]">
                {loading ? (
                  <Skeleton className="h-3.5 w-24" />
                ) : (
                  `${visitedVoters.length} voter records`
                )}
              </div>
            </div>

            {loading ? (
              <TableCardSkeleton
                rows={4}
                columns={5}
                minWidthClassName="min-w-[680px]"
              />
            ) : visitedVoters.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#E6DFD6] bg-[#FAF8F5] px-4 py-7 text-center text-xs font-medium text-[#78716C]">
                No visited voters recorded for this executive yet.
              </div>
            ) : (
              <div className="overflow-hidden rounded-xl border border-[#EAE4DC]">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[680px] text-left text-[12.5px]">
                    <thead className="border-b border-[#EAE4DC] bg-[#FAF8F5] text-xs font-bold whitespace-nowrap text-[#57534E]">
                      <tr>
                        <th className="px-3.5 py-2.5">EPIC / Serial</th>
                        <th className="px-3.5 py-2.5">Voter Name</th>
                        <th className="px-3.5 py-2.5">Family / Booth</th>
                        <th className="px-3.5 py-2.5">Status</th>
                        <th className="px-3.5 py-2.5 text-right">Voted</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F2ECE5] bg-white">
                      {visitedVoters.map((voter) => {
                        const { label, badgeClass, dotClass } =
                          getVoterStatusDisplay(
                            voter.status,
                            voter.colorCode,
                            voterStatusColors
                          );

                        return (
                          <tr key={voter.id} className="hover:bg-[#FAF8F5]">
                            <td className="px-3.5 py-2.5 whitespace-nowrap">
                              <p className="font-mono text-xs font-bold text-[#C85014]">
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
                                {voter.age} yrs · {voter.gender}
                                {voter.mobile ? ` · ${voter.mobile}` : ""}
                              </p>
                            </td>
                            <td className="px-3.5 py-2.5">
                              <p className="font-medium text-[#292524]">
                                {voter.family?.familyCode ||
                                  `Family #${voter.familyId}`}
                                {voter.family?.wardNo
                                  ? ` · ${voter.family.wardNo}`
                                  : ""}
                              </p>
                              <p className="text-[11px] text-[#78716C]">
                                {voter.family?.pollingBooth || "—"}
                              </p>
                            </td>
                            <td className="px-3.5 py-2.5 whitespace-nowrap">
                              <span
                                className={cn(
                                  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold",
                                  badgeClass
                                )}
                              >
                                <span
                                  className={cn(
                                    "h-1.5 w-1.5 rounded-full",
                                    dotClass
                                  )}
                                />
                                {label}
                              </span>
                            </td>
                            <td className="px-3.5 py-2.5 text-right whitespace-nowrap">
                              <span
                                className={
                                  voter.hasVoted
                                    ? "inline-flex items-center rounded-full bg-[#E6F7ED] px-2.5 py-0.5 text-[11px] font-bold text-[#15803D]"
                                    : "inline-flex items-center rounded-full bg-[#F5F5F4] px-2.5 py-0.5 text-[11px] font-semibold text-[#78716C]"
                                }
                              >
                                {voter.hasVoted ? "Voted" : "Pending"}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 text-xs text-[#78716C]">
            <Calendar className="h-3.5 w-3.5" />
            <span>
              Executive ID #{exec.id} &bull; Joined{" "}
              {formatDateTime(exec.createdAt)}
            </span>
          </div>
        </div>

        <div className="flex justify-end border-t border-[#EFEAE3] px-5 py-3.5 sm:px-6">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-[#E59A64] bg-white px-5 py-2 text-xs font-bold text-[#C85014] hover:bg-[#FDF1E8]"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
