"use client";

import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  RotateCcw,
  Search,
  UserCheck,
  UserPlus,
  Users,
} from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import {
  ErrorBanner,
  Skeleton,
  TableEmptyRow,
  TableRowsSkeleton,
} from "@/components/ui/Skeleton";
import { CreateExecutiveModal } from "@/components/modals/CreateExecutiveModal";
import { OperatorDetailsModal } from "@/components/modals/OperatorDetailsModal";
import {
  DEFAULT_STAFF_ROLE_OPTIONS,
  formatStaffRoleLabel,
  getFieldExecutives,
  parseFieldExecutivesError,
  type FieldExecutive,
  type StaffRole,
} from "@/lib/api/field-executives";
import type { WardsPagination } from "@/lib/api/wards";
import { useDashboard } from "@/lib/context/DashboardContext";
import { formatIndianNumber } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";

const PAGE_SIZE = 10;

const INITIAL_PAGINATION: WardsPagination = {
  page: 1,
  limit: PAGE_SIZE,
  total: 0,
  totalPages: 1,
  hasNextPage: false,
  hasPrevPage: false,
};

function formatDateTime(value: string | null | undefined): string {
  if (!value) return "Never";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export default function OperatorsPage() {
  const { logout } = useDashboard();

  const [executives, setExecutives] = useState<FieldExecutive[]>([]);
  const [pagination, setPagination] =
    useState<WardsPagination>(INITIAL_PAGINATION);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [isActiveFilter, setIsActiveFilter] = useState<"all" | "true" | "false">(
    "all"
  );
  const [roleFilter, setRoleFilter] = useState<StaffRole | "">("");
  const [page, setPage] = useState(1);
  const [refreshTick, setRefreshTick] = useState(0);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [selectedExecutive, setSelectedExecutive] =
    useState<FieldExecutive | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    const loadExecutives = async () => {
      await Promise.resolve();
      if (!active) return;

      setLoading(true);
      setError(null);

      try {
        const res = await getFieldExecutives(
          {
            search: debouncedSearch,
            isActive:
              isActiveFilter === "all" ? undefined : isActiveFilter === "true",
            role: roleFilter || undefined,
            page,
            limit: PAGE_SIZE,
          },
          controller.signal
        );

        if (!active) return;
        setExecutives(res.data);
        setPagination(res.pagination);
      } catch (err) {
        if (!active || axios.isCancel(err)) {
          return;
        }
        const { message, isUnauthorized } = parseFieldExecutivesError(err);
        setError(message);
        setExecutives([]);
        if (isUnauthorized) {
          logout();
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void loadExecutives();

    return () => {
      active = false;
      controller.abort();
    };
  }, [debouncedSearch, isActiveFilter, roleFilter, page, refreshTick, logout]);

  const totals = useMemo(() => {
    const activeCount = executives.filter((e) => e.isActive).length;
    const visitedVoters = executives.reduce(
      (sum, e) => sum + (e.visitedVotersCount || 0),
      0
    );
    const supportiveVoters = executives.reduce(
      (sum, e) => sum + (e.supportiveVotersCount || 0),
      0
    );

    return {
      total: pagination.total,
      activeCount,
      visitedVoters,
      supportiveVoters,
    };
  }, [executives, pagination.total]);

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
        {/* Header */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FDF0E6] text-[#D9581A]">
              <UserCheck className="h-5.5 w-5.5" />
            </div>
            <div>
              <h1 className="text-lg font-extrabold tracking-tight text-[#1C1917] sm:text-xl">
                Field Executive Management
              </h1>
              <p className="mt-0.5 text-[13px] text-[#78716C]">
                Monitor field executives, account status, visited voters, and
                supportive voter counts.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setCreateModalOpen(true)}
            className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#EC6608] px-4 text-xs font-bold text-white shadow-2xs transition-colors hover:bg-[#D9581A]"
          >
            <UserPlus className="h-4 w-4" />
            <span>Register Executive</span>
          </button>
        </div>

        {/* 4 Warm Peach Square KPI Tiles */}
        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex items-center gap-3 rounded-none border border-[#F6DFCE] bg-[#FDF4EC] px-3.5 py-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-none bg-[#FDE4CF] text-[#D9581A]">
              <UserCheck className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              {loading ? (
                <Skeleton tone="peach" className="mb-1 h-6 w-14" />
              ) : (
                <p className="text-lg font-extrabold leading-tight text-[#1C1917] tabular-nums xl:text-xl">
                  {formatIndianNumber(totals.total)}
                </p>
              )}
              <p className="truncate text-[11.5px] font-medium text-[#78716C]">
                Total Field Executives
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-none border border-[#F6DFCE] bg-[#FDF4EC] px-3.5 py-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-none bg-[#FDE4CF] text-[#D9581A]">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              {loading ? (
                <Skeleton tone="peach" className="mb-1 h-6 w-14" />
              ) : (
                <p className="text-lg font-extrabold leading-tight text-[#1C1917] tabular-nums xl:text-xl">
                  {formatIndianNumber(totals.activeCount)}
                </p>
              )}
              <p className="truncate text-[11.5px] font-medium text-[#78716C]">
                Active Executives
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-none border border-[#F6DFCE] bg-[#FDF4EC] px-3.5 py-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-none bg-[#FDE4CF] text-[#D9581A]">
              <Users className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              {loading ? (
                <Skeleton tone="peach" className="mb-1 h-6 w-14" />
              ) : (
                <p className="text-lg font-extrabold leading-tight text-[#1C1917] tabular-nums xl:text-xl">
                  {formatIndianNumber(totals.visitedVoters)}
                </p>
              )}
              <p className="truncate text-[11.5px] font-medium text-[#78716C]">
                Visited Voters
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-none border border-[#E6E9DF] bg-[#F8FBF5] px-3.5 py-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-none bg-[#66BB33] text-white">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              {loading ? (
                <Skeleton className="mb-1 h-6 w-14" />
              ) : (
                <p className="text-lg font-extrabold leading-tight text-[#1C1917] tabular-nums xl:text-xl">
                  {formatIndianNumber(totals.supportiveVoters)}
                </p>
              )}
              <p className="truncate text-[11.5px] font-medium text-[#78716C]">
                Supportive Voters
              </p>
            </div>
          </div>
        </div>

        {/* Search & Filters */}
        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-[#9CA3AF]" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search by executive name, email, phone, or party code..."
              className="h-10 w-full rounded-xl border border-[#E6DFD6] bg-white pr-3 pl-10 text-[13px] text-[#1C1917] placeholder-[#8C837A] focus:border-[#D9581A] focus:outline-none"
            />
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <select
              aria-label="Filter executives by role"
              value={roleFilter}
              onChange={(e) => {
                setRoleFilter(e.target.value as StaffRole | "");
                setPage(1);
              }}
              className="h-10 rounded-xl border border-[#E6DFD6] bg-white px-3 text-[13px] font-medium text-[#292524] focus:border-[#D9581A] focus:outline-none"
            >
              <option value="">Role: All</option>
              {DEFAULT_STAFF_ROLE_OPTIONS.map((option) => (
                <option key={option.role} value={option.role}>
                  {option.label}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter field executives by status"
              value={isActiveFilter}
              onChange={(e) => {
                setIsActiveFilter(e.target.value as "all" | "true" | "false");
                setPage(1);
              }}
              className="h-10 rounded-xl border border-[#E6DFD6] bg-white px-3 text-[13px] font-medium text-[#292524] focus:border-[#D9581A] focus:outline-none"
            >
              <option value="all">Status: All</option>
              <option value="true">Active Only</option>
              <option value="false">Inactive Only</option>
            </select>

            <button
              type="button"
              onClick={() => {
                setSearch("");
                setDebouncedSearch("");
                setRoleFilter("");
                setIsActiveFilter("all");
                setPage(1);
              }}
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

        {/* Executives Table */}
        <div className="mt-4 overflow-hidden rounded-xl border border-[#EAE4DC]">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[940px] text-left text-[13px]">
              <thead className="border-b border-[#EAE4DC] bg-[#FAF8F5] text-xs font-bold whitespace-nowrap text-[#57534E]">
                <tr>
                  <th className="px-4 py-3">Executive</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Party</th>
                  <th className="px-4 py-3">Contact</th>
                  <th className="px-4 py-3 text-right">Visited Voters</th>
                  <th className="px-4 py-3 text-right">Supportive Voters</th>
                  <th className="px-4 py-3">Last Login</th>
                  <th className="px-4 py-3 text-center">Status</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2ECE5] bg-white">
                {loading ? (
                  <TableRowsSkeleton rows={6} columns={9} />
                ) : executives.length === 0 ? (
                  <TableEmptyRow
                    colSpan={9}
                    icon={<UserCheck className="h-5 w-5" />}
                    title={
                      error
                        ? "Unable to display field executives"
                        : "No field executives found"
                    }
                    description={
                      error
                        ? "Try refreshing to reload field executives."
                        : "No field executives match your search or status filter."
                    }
                    actionLabel={error ? "Retry" : "Reset Filters"}
                    onAction={
                      error
                        ? () => setRefreshTick((t) => t + 1)
                        : () => {
                            setSearch("");
                            setDebouncedSearch("");
                            setRoleFilter("");
                            setIsActiveFilter("all");
                            setPage(1);
                          }
                    }
                  />
                ) : (
                  executives.map((exec) => (
                    <tr
                      key={exec.id}
                      className="transition-colors hover:bg-[#FAF8F5]"
                    >
                      <td className="px-4 py-3.5 align-middle font-bold whitespace-nowrap text-[#1C1917]">
                        <div>{exec.name}</div>
                        <p className="text-[11px] font-normal text-[#78716C]">
                          ID #{exec.id}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 align-middle whitespace-nowrap">
                        <Badge tone="neutral">
                          {formatStaffRoleLabel(exec.role)}
                        </Badge>
                      </td>
                      <td className="px-4 py-3.5 align-middle whitespace-nowrap">
                        <Badge tone="orange">{exec.partyCode}</Badge>
                        <p className="mt-0.5 text-[11px] text-[#78716C]">
                          {exec.partyName}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 align-middle whitespace-nowrap text-[#44403C]">
                        <p className="font-medium text-[#1C1917]">
                          {exec.email}
                        </p>
                        <p className="text-[11.5px] text-[#78716C]">
                          {exec.phone}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-right align-middle font-semibold whitespace-nowrap text-[#1C1917] tabular-nums">
                        {formatIndianNumber(exec.visitedVotersCount)}
                      </td>
                      <td className="px-4 py-3.5 text-right align-middle font-semibold whitespace-nowrap text-[#15803D] tabular-nums">
                        {formatIndianNumber(exec.supportiveVotersCount)}
                      </td>
                      <td className="px-4 py-3.5 align-middle text-xs whitespace-nowrap text-[#57534E]">
                        {formatDateTime(exec.lastLoginAt)}
                      </td>
                      <td className="px-4 py-3.5 text-center align-middle whitespace-nowrap">
                        <span
                          className={cn(
                            "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold",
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
                      </td>
                      <td className="px-4 py-3.5 text-right align-middle whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setSelectedExecutive(exec)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#F0CEB3] bg-[#FDF4EC] px-3 py-1 text-xs font-semibold whitespace-nowrap text-[#C85014] transition-colors hover:bg-[#FDE4CF]"
                        >
                          <Eye className="h-3.5 w-3.5 shrink-0" />
                          <span>View Details</span>
                        </button>
                      </td>
                    </tr>
                  ))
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
            Field Executives
          </p>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={loading || !pagination.hasPrevPage}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              aria-label="Previous field executives page"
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
              aria-label="Next field executives page"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E6DFD6] bg-white text-[#57534E] hover:bg-[#FAF8F5] disabled:opacity-40"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </Card>

      <OperatorDetailsModal
        key={selectedExecutive?.id ?? "executive-closed"}
        operator={selectedExecutive}
        onClose={() => setSelectedExecutive(null)}
      />

      <CreateExecutiveModal
        open={createModalOpen}
        onCreated={() => {
          setPage(1);
          setRefreshTick((t) => t + 1);
        }}
        onClose={() => setCreateModalOpen(false)}
      />
    </div>
  );
}
