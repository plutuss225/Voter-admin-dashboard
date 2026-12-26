"use client";

import { useEffect, useState } from "react";
import axios from "axios";
import {
  Archive,
  Building2,
  ChevronLeft,
  ChevronRight,
  Eye,
  Loader2,
  Pencil,
  Search,
  Trash2,
} from "lucide-react";
import { BoothVotersModal } from "@/components/modals/BoothVotersModal";
import { CreateBoothModal } from "@/components/modals/CreateBoothModal";
import { Card } from "@/components/ui/Card";
import {
  ErrorBanner,
  Skeleton,
  TableEmptyRow,
  TableRowsSkeleton,
} from "@/components/ui/Skeleton";
import {
  deleteBooth,
  getBooths,
  parseBoothsError,
  patchBooth,
  type ApiBooth,
} from "@/lib/api/booths";
import {
  getWards,
  type ApiWard,
  type WardsPagination,
} from "@/lib/api/wards";
import { useDashboard } from "@/lib/context/DashboardContext";
import { formatIndianNumber } from "@/lib/utils/format";
import {
  getAdminAssemblies,
  type AdminAssembly,
} from "@/lib/api/dashboard";

const BOOTH_ITEMS_PER_PAGE = 10;

const INITIAL_PAGINATION: WardsPagination = {
  page: 1,
  limit: BOOTH_ITEMS_PER_PAGE,
  total: 0,
  totalPages: 1,
  hasNextPage: false,
  hasPrevPage: false,
};

export default function BoothsPage() {
  const { logout, showToast } = useDashboard();

  const [booths, setBooths] = useState<ApiBooth[]>([]);
  const [pagination, setPagination] =
    useState<WardsPagination>(INITIAL_PAGINATION);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [wardOptions, setWardOptions] = useState<ApiWard[]>([]);
  const [assemblies, setAssemblies] = useState<AdminAssembly[]>([]);
  const [selectedAssemblyId, setSelectedAssemblyId] = useState<string>("");

  useEffect(() => {
    const controller = new AbortController();
    getAdminAssemblies(controller.signal)
      .then((list) => setAssemblies(list))
      .catch(() => {});
    return () => controller.abort();
  }, []);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [wardNoFilter, setWardNoFilter] = useState("");
  const [isActiveFilter, setIsActiveFilter] = useState<"all" | "true" | "false">(
    "all"
  );
  const [page, setPage] = useState(1);
  const [refreshTick, setRefreshTick] = useState(0);
  const [selectedBooth, setSelectedBooth] = useState<ApiBooth | null>(null);
  const [editingBooth, setEditingBooth] = useState<ApiBooth | null>(null);
  const [togglingBoothId, setTogglingBoothId] = useState<number | null>(null);
  const [deletingBooth, setDeletingBooth] = useState<ApiBooth | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    const loadWardOptions = async () => {
      try {
        const res = await getWards({ limit: 100 }, controller.signal);
        if (!active) return;
        setWardOptions(res.data);
      } catch {
        // Ignore ward filter dropdown errors if cancelled or handled elsewhere.
      }
    };

    void loadWardOptions();

    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    const loadBooths = async () => {
      await Promise.resolve();
      if (!active) return;

      setLoading(true);
      setError(null);

      try {
        const res = await getBooths(
          {
            search: debouncedSearch,
            wardNo: wardNoFilter,
            isActive:
              isActiveFilter === "all" ? undefined : isActiveFilter === "true",
            page,
            limit: BOOTH_ITEMS_PER_PAGE,
          },
          controller.signal
        );

        if (!active) return;
        setBooths(res.data);
        setPagination(res.pagination);
      } catch (err) {
        if (!active || axios.isCancel(err)) {
          return;
        }
        const { message, isUnauthorized } = parseBoothsError(err);
        setError(message);
        setBooths([]);
        if (isUnauthorized) {
          logout();
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void loadBooths();

    return () => {
      active = false;
      controller.abort();
    };
  }, [debouncedSearch, wardNoFilter, isActiveFilter, page, refreshTick, logout]);

  const handleToggleBoothActive = async (target: ApiBooth) => {
    setError(null);
    setTogglingBoothId(target.id);

    try {
      const updated = await patchBooth(target.id, {
        isActive: !target.isActive,
      });
      setBooths((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item))
      );
      showToast(
        `${updated.boothCode} marked as ${updated.isActive ? "Active" : "Inactive"}.`
      );
    } catch (err) {
      const { message, isUnauthorized } = parseBoothsError(err);
      setError(message);
      if (isUnauthorized) {
        logout();
      }
    } finally {
      setTogglingBoothId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingBooth) return;
    setDeleteError(null);
    setDeleting(true);

    try {
      const res = await deleteBooth(deletingBooth.id);
      const removedId = deletingBooth.id;
      const remainingOnPage = booths.filter((b) => b.id !== removedId);

      if (selectedBooth?.id === removedId) {
        setSelectedBooth(null);
      }
      setBooths(remainingOnPage);
      setDeletingBooth(null);
      showToast(res.message?.trim() || "Booth deleted successfully.");

      if (remainingOnPage.length === 0 && page > 1) {
        setPage((p) => p - 1);
      } else {
        setRefreshTick((t) => t + 1);
      }
    } catch (err) {
      const { message, isUnauthorized } = parseBoothsError(err);
      setDeleteError(message);
      if (isUnauthorized) {
        setDeletingBooth(null);
        logout();
      }
    } finally {
      setDeleting(false);
    }
  };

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
            {loading ? (
              <Skeleton tone="peach" className="h-4 w-24" />
            ) : (
              `${formatIndianNumber(pagination.total)} Booth Records`
            )}
          </div>
          </div>
        </div>
      </Card>

      <Card className="p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-3 xl:flex-row xl:items-center">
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

          <div className="flex w-full flex-col gap-2 sm:flex-row sm:flex-nowrap sm:items-center xl:w-auto">
            <select
              aria-label="Filter polling booths by ward"
              value={wardNoFilter}
              onChange={(event) => {
                setWardNoFilter(event.target.value);
                setPage(1);
              }}
              className="h-9.5 w-full truncate rounded-xl border border-[#E6DFD6] bg-white px-3 text-[12.5px] font-medium text-[#292524] focus:border-[#EC6608] focus:outline-none sm:w-[180px] sm:shrink-0"
            >
              <option value="">All Wards</option>
              {wardOptions.map((ward) => (
                <option key={ward.id} value={ward.wardNo}>
                  Ward {ward.wardNo} - {ward.wardName}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter polling booths by active status"
              value={isActiveFilter}
              onChange={(event) => {
                setIsActiveFilter(
                  event.target.value as "all" | "true" | "false"
                );
                setPage(1);
              }}
              className="h-9.5 w-full rounded-xl border border-[#E6DFD6] bg-white px-3 text-[12.5px] font-medium text-[#292524] focus:border-[#EC6608] focus:outline-none sm:w-[140px] sm:shrink-0"
            >
              <option value="all">Status: All</option>
              <option value="true">Active Only</option>
              <option value="false">Inactive Only</option>
            </select>

            <div className="relative w-full sm:min-w-[220px] sm:flex-1 xl:w-[250px] xl:flex-initial">
              <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[#9CA3AF]" />
              <input
                type="search"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
                aria-label="Search polling booths"
                placeholder="Search booth code, name, address..."
                className="h-9.5 w-full rounded-xl border border-[#E6DFD6] bg-white pr-3 pl-9 text-[12.5px] text-[#1C1917] placeholder-[#8C837A] focus:border-[#EC6608] focus:outline-none"
              />
            </div>
          </div>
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
                {loading ? (
                  <TableRowsSkeleton rows={6} columns={4} />
                ) : booths.length === 0 ? (
                  <TableEmptyRow
                    colSpan={4}
                    icon={<Building2 className="h-5 w-5" />}
                    title={
                      error
                        ? "Unable to display polling booths"
                        : "No booth records found"
                    }
                    description={
                      error
                        ? "Try refreshing to reload booth records."
                        : "Try clearing or adjusting your ward, status, or search filters."
                    }
                    actionLabel={
                      error
                        ? "Retry"
                        : search || wardNoFilter || isActiveFilter !== "all"
                          ? "Clear Filters"
                          : undefined
                    }
                    onAction={
                      error
                        ? () => setRefreshTick((t) => t + 1)
                        : search || wardNoFilter || isActiveFilter !== "all"
                          ? () => {
                              setSearch("");
                              setDebouncedSearch("");
                              setWardNoFilter("");
                              setIsActiveFilter("all");
                              setPage(1);
                            }
                          : undefined
                    }
                  />
                ) : (
                  booths.map((booth) => (
                    <tr
                      key={booth.id}
                      className="transition-colors hover:bg-[#FAF8F5]"
                    >
                      <td className="px-4 py-3 font-mono text-xs font-bold whitespace-nowrap text-[#C85014]">
                        <div>{booth.boothCode}</div>
                        <p className="font-sans text-[11px] font-medium text-[#78716C]">
                          Booth #{booth.boothNumber}
                        </p>
                      </td>
                      <td className="px-4 py-3 font-medium text-[#292524]">
                        <div className="flex flex-wrap items-center gap-2">
                          <span>{booth.name}</span>
                          <button
                            type="button"
                            disabled={togglingBoothId === booth.id}
                            onClick={() => void handleToggleBoothActive(booth)}
                            title={
                              booth.isActive
                                ? "Click to mark booth inactive"
                                : "Click to mark booth active"
                            }
                            className={
                              booth.isActive
                                ? "inline-flex items-center gap-1 rounded-full bg-[#E6F7ED] px-2 py-0.5 text-[10.5px] font-bold text-[#15803D] transition-colors hover:bg-[#D4F3DF] disabled:opacity-60"
                                : "inline-flex items-center gap-1 rounded-full bg-[#FCE8EA] px-2 py-0.5 text-[10.5px] font-bold text-[#BE123C] transition-colors hover:bg-[#F9D5D9] disabled:opacity-60"
                            }
                          >
                            {togglingBoothId === booth.id && (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            )}
                            <span>
                              {booth.isActive ? "Active" : "Inactive"}
                            </span>
                          </button>
                        </div>
                        <p className="text-[11.5px] font-normal text-[#78716C]">
                          {[booth.address, booth.city, booth.state]
                            .filter(Boolean)
                            .join(", ")}{" "}
                          · {formatIndianNumber(booth.voterCount)} voters
                        </p>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-[#44403C]">
                        Ward {booth.wardNo} · {booth.wardName}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setEditingBooth(booth)}
                            aria-label={`Edit booth ${booth.boothCode}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#E6DFD6] bg-white px-2.5 py-1 text-xs font-semibold text-[#57534E] transition-colors hover:bg-[#FAF8F5]"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setSelectedBooth(booth)}
                            aria-label={`View voters for booth ${booth.boothCode}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#F0CEB3] bg-[#FDF4EC] px-2.5 py-1 text-xs font-semibold text-[#C85014] transition-colors hover:bg-[#FDE4CF]"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            <span>View</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setDeleteError(null);
                              setDeletingBooth(booth);
                            }}
                            aria-label={`Delete booth ${booth.boothCode}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#F9CBD1] bg-[#FCE8EA] px-2.5 py-1 text-xs font-semibold text-[#BE123C] transition-colors hover:bg-[#F9D5D9]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Delete</span>
                          </button>
                        </div>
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
              {formatIndianNumber(pagination.total)}
            </span>{" "}
            booth records
          </p>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={loading || !pagination.hasPrevPage}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              aria-label="Previous booths page"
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
              aria-label="Next booths page"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E6DFD6] bg-white text-[#57534E] hover:bg-[#FAF8F5] disabled:opacity-40"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </Card>

      <BoothVotersModal
        key={selectedBooth ? `booth-voters-${selectedBooth.id}` : "booth-voters-closed"}
        booth={selectedBooth}
        onClose={() => setSelectedBooth(null)}
      />

      <CreateBoothModal
        key={
          editingBooth
            ? `booth-form-edit-${editingBooth.id}`
            : "booth-form-closed"
        }
        open={Boolean(editingBooth)}
        booth={editingBooth}
        wards={wardOptions}
        defaultWardNo={wardNoFilter}
        onCreated={(saved) => {
          if (editingBooth) {
            setBooths((prev) =>
              prev.map((item) => (item.id === saved.id ? saved : item))
            );
          } else {
            setPage(1);
          }
          setRefreshTick((t) => t + 1);
        }}
        onClose={() => {
          setEditingBooth(null);
        }}
      />

      {deletingBooth && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/45 p-3 backdrop-blur-[2px] sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-booth-title"
          onClick={() => {
            if (!deleting) setDeletingBooth(null);
          }}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-[#EAE4DC] bg-white p-5 shadow-2xl sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FCE8EA] text-[#BE123C]">
                <Trash2 className="h-5 w-5" />
              </div>
              <div>
                <h2
                  id="delete-booth-title"
                  className="text-base font-extrabold text-[#1C1917]"
                >
                  Delete Polling Booth
                </h2>
                <p className="mt-1 text-xs text-[#57534E]">
                  Are you sure you want to delete{" "}
                  <span className="font-bold text-[#1C1917]">
                    {deletingBooth.boothCode}
                  </span>{" "}
                  ({deletingBooth.name})? This action cannot be undone.
                </p>
              </div>
            </div>

            {deleteError && (
              <p className="mt-4 rounded-xl border border-[#F9CBD1] bg-[#FCE8EA] px-3.5 py-2.5 text-xs font-medium text-[#BE123C]">
                {deleteError}
              </p>
            )}

            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeletingBooth(null)}
                className="rounded-xl border border-[#E6DFD6] bg-white px-4 py-2 text-xs font-bold text-[#57534E] hover:bg-[#FAF8F5] disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => void handleConfirmDelete()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#BE123C] px-4 py-2 text-xs font-bold text-white shadow-xs transition-colors hover:bg-[#9F1239] disabled:cursor-not-allowed disabled:opacity-65"
              >
                {deleting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>{deleting ? "Deleting..." : "Delete Booth"}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
