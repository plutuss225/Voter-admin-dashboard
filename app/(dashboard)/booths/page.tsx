"use client";

import { useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import {
  Archive,
  Building2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Eye,
  Landmark,
  Search,
  Trash2,
  User,
  UserPlus,
  Users,
} from "lucide-react";
import { Card } from "@/components/ui/Card";
import { AssignClipboardGraphic } from "@/components/ui/AssignClipboardGraphic";
import {
  FIELD_OPERATORS,
  INITIAL_BOOTH_ASSIGNMENTS,
  PCMC_WARDS,
  SAMPLE_BOOTHS,
} from "@/lib/data/pcmc-data";
import { formatIndianNumber } from "@/lib/utils/format";
import { useDashboard } from "@/lib/context/DashboardContext";
import type { BoothAssignment } from "@/lib/types/electoral";
import { cn } from "@/lib/utils/cn";

const ITEMS_PER_PAGE = 4;

export default function BoothsPage() {
  const router = useRouter();
  const { setSelectedWardId, showToast } = useDashboard();
  const assignSectionRef = useRef<HTMLDivElement>(null);
  const tableSectionRef = useRef<HTMLDivElement>(null);

  const [activeTab, setActiveTab] = useState<"assign" | "manage">("assign");
  const [assignments, setAssignments] = useState<BoothAssignment[]>(
    INITIAL_BOOTH_ASSIGNMENTS
  );
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  // Assign Booth form state
  const [selectedUserIdx, setSelectedUserIdx] = useState(0);
  const [selectedWardIdForm, setSelectedWardIdForm] = useState(11);
  const [selectedBoothId, setSelectedBoothId] = useState(SAMPLE_BOOTHS[0].id);

  const totals = useMemo(() => {
    const booths = PCMC_WARDS.reduce((s, w) => s + w.boothsCount, 0);
    const amfBooths = PCMC_WARDS.reduce((s, w) => s + w.amfCompliantBooths, 0);
    return {
      booths,
      wards: PCMC_WARDS.length,
      activeUsers: assignments.length,
      amfPct: ((amfBooths / booths) * 100).toFixed(1),
    };
  }, [assignments.length]);

  const handleAssignNow = (e: React.FormEvent) => {
    e.preventDefault();
    const operator = FIELD_OPERATORS[selectedUserIdx] ?? FIELD_OPERATORS[0];
    const booth =
      SAMPLE_BOOTHS.find((b) => b.id === selectedBoothId) ?? SAMPLE_BOOTHS[0];
    const ward =
      PCMC_WARDS.find((w) => w.id === selectedWardIdForm) ?? PCMC_WARDS[0];

    const newAssignment: BoothAssignment = {
      id: `ba-${Date.now()}`,
      userName: operator.name,
      userRole: operator.role,
      boothNo: booth.boothNo,
      stationName: booth.name,
      wardLabel: `${ward.id} – ${ward.name.split("–")[0].trim()}`,
      assignedOn: "Today, 11:55 AM",
      status: booth.amfCompliant ? "Active" : "Inspection Due",
    };

    setAssignments((prev) => [newAssignment, ...prev]);
    setPage(1);
    showToast(`Assigned Booth ${booth.boothNo} to ${operator.name}.`);
  };

  const handleRemoveAssignment = (item: BoothAssignment) => {
    setAssignments((prev) => prev.filter((a) => a.id !== item.id));
    showToast(`Removed Booth ${item.boothNo} assignment from ${item.userName}.`);
  };

  const filteredAssignments = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return assignments;
    return assignments.filter(
      (a) =>
        a.userName.toLowerCase().includes(q) ||
        a.boothNo.toLowerCase().includes(q) ||
        a.stationName.toLowerCase().includes(q) ||
        a.wardLabel.toLowerCase().includes(q)
    );
  }, [assignments, search]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredAssignments.length / ITEMS_PER_PAGE)
  );
  const safePage = Math.min(page, totalPages);
  const paginatedAssignments = filteredAssignments.slice(
    (safePage - 1) * ITEMS_PER_PAGE,
    safePage * ITEMS_PER_PAGE
  );

  return (
    <div className="space-y-5">
      {/* CARD 1: Header + 4 KPI Stat Tiles */}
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
                Assign polling booths and AMF inspection tasks to field
                operators
              </p>
            </div>
          </div>

          <div className="inline-flex w-full rounded-xl border border-[#EAE4DC] bg-[#FAF8F5] p-1 sm:w-auto">
            <button
              type="button"
              onClick={() => {
                setActiveTab("assign");
                assignSectionRef.current?.scrollIntoView({
                  behavior: "smooth",
                  block: "nearest",
                });
              }}
              className={cn(
                "inline-flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2 text-xs font-bold whitespace-nowrap transition-colors sm:flex-initial",
                activeTab === "assign"
                  ? "bg-[#EC6608] text-white shadow-xs"
                  : "text-[#57534E] hover:text-[#1C1917]"
              )}
            >
              <Users className="h-3.5 w-3.5" />
              <span>Assign User</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab("manage");
                tableSectionRef.current?.scrollIntoView({
                  behavior: "smooth",
                  block: "nearest",
                });
              }}
              className={cn(
                "inline-flex flex-1 items-center justify-center rounded-lg px-4 py-2 text-xs font-bold whitespace-nowrap transition-colors sm:flex-initial",
                activeTab === "manage"
                  ? "bg-[#EC6608] text-white shadow-xs"
                  : "text-[#57534E] hover:text-[#1C1917]"
              )}
            >
              Manage Assignments
            </button>
          </div>
        </div>

        {/* 4 Single-Row Square Stat Tiles */}
        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex items-center gap-3 rounded-none border border-[#F6DFCE] bg-[#FDF4EC] px-4 py-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-none bg-[#FDE4CF] text-[#EC6608]">
              <Building2 className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xl font-extrabold leading-tight text-[#1C1917] tabular-nums">
                {formatIndianNumber(totals.booths)}
              </p>
              <p className="truncate text-xs font-medium text-[#78716C]">
                Total Booths
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-none border border-[#F6DFCE] bg-[#FDF4EC] px-4 py-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-none bg-[#FDE4CF] text-[#EC6608]">
              <Landmark className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xl font-extrabold leading-tight text-[#1C1917] tabular-nums">
                {totals.wards}
              </p>
              <p className="truncate text-xs font-medium text-[#78716C]">
                Total Wards
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-none border border-[#F6DFCE] bg-[#FDF4EC] px-4 py-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-none bg-[#FDE4CF] text-[#EC6608]">
              <Users className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xl font-extrabold leading-tight text-[#1C1917] tabular-nums">
                {totals.activeUsers}
              </p>
              <p className="truncate text-xs font-medium text-[#78716C]">
                Assigned Booths
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-none border border-[#E6E9DF] bg-[#F8FBF5] px-4 py-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-none bg-[#66BB33] text-white">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xl font-extrabold leading-tight text-[#1C1917] tabular-nums">
                {totals.amfPct}%
              </p>
              <p className="truncate text-xs font-medium text-[#78716C]">
                AMF Compliant
              </p>
            </div>
          </div>
        </div>
      </Card>

      {/* CARD 2: Assign Booth to User */}
      <div ref={assignSectionRef}>
        <Card className="p-5 sm:p-6">
          <div className="flex items-center justify-between gap-6">
            <div className="flex-1">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#EC6608] text-white shadow-xs">
                  <UserPlus className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-[15.5px] font-extrabold text-[#1C1917]">
                    Assign Booth to User
                  </h2>
                  <p className="text-xs text-[#78716C]">
                    Select a user and assign polling station booth
                  </p>
                </div>
              </div>

              <form
                onSubmit={handleAssignNow}
                className="mt-5 grid grid-cols-1 items-end gap-3.5 sm:grid-cols-2 lg:grid-cols-4"
              >
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-[#292524]">
                    Select User <span className="text-[#EC6608]">*</span>
                  </label>
                  <div className="relative flex items-center">
                    <User className="pointer-events-none absolute left-3 h-4 w-4 text-[#EC6608]" />
                    <select
                      aria-label="Select User"
                      value={selectedUserIdx}
                      onChange={(e) =>
                        setSelectedUserIdx(Number(e.target.value))
                      }
                      className="h-11 w-full rounded-xl border border-[#E6DFD6] bg-white pr-3 pl-9.5 text-[13px] font-semibold text-[#1C1917] focus:border-[#EC6608] focus:outline-none"
                    >
                      {FIELD_OPERATORS.map((op, i) => (
                        <option key={op.name} value={i}>
                          {op.name} ({op.role})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-[#292524]">
                    Select Ward <span className="text-[#EC6608]">*</span>
                  </label>
                  <div className="relative flex items-center">
                    <Landmark className="pointer-events-none absolute left-3 h-4 w-4 text-[#EC6608]" />
                    <select
                      aria-label="Select Ward"
                      value={selectedWardIdForm}
                      onChange={(e) =>
                        setSelectedWardIdForm(Number(e.target.value))
                      }
                      className="h-11 w-full rounded-xl border border-[#E6DFD6] bg-white pr-3 pl-9.5 text-[13px] font-semibold text-[#1C1917] focus:border-[#EC6608] focus:outline-none"
                    >
                      {PCMC_WARDS.map((ward) => (
                        <option key={ward.id} value={ward.id}>
                          Ward {ward.id} – {ward.name.split("–")[0].trim()}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-[#292524]">
                    Select Polling Booth{" "}
                    <span className="text-[#EC6608]">*</span>
                  </label>
                  <div className="relative flex items-center">
                    <Building2 className="pointer-events-none absolute left-3 h-4 w-4 text-[#EC6608]" />
                    <select
                      aria-label="Select Polling Booth"
                      value={selectedBoothId}
                      onChange={(e) => setSelectedBoothId(e.target.value)}
                      className="h-11 w-full truncate rounded-xl border border-[#E6DFD6] bg-white pr-3 pl-9.5 text-[13px] font-semibold text-[#1C1917] focus:border-[#EC6608] focus:outline-none"
                    >
                      {SAMPLE_BOOTHS.map((booth) => (
                        <option key={booth.id} value={booth.id}>
                          {booth.boothNo} – {booth.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <button
                  type="submit"
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#EC6608] px-5 text-[13.5px] font-bold text-white shadow-xs transition-colors hover:bg-[#D45516]"
                >
                  <UserPlus className="h-4 w-4" />
                  <span>Assign Now</span>
                </button>
              </form>
            </div>

            <AssignClipboardGraphic />
          </div>
        </Card>
      </div>

      {/* CARD 3: Current Booth Assignments Table */}
      <div ref={tableSectionRef}>
        <Card className="p-5 sm:p-6">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FDF0E6] text-[#EC6608]">
                <ClipboardList className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-[15.5px] font-extrabold text-[#1C1917]">
                  Current Booth Assignments
                </h2>
                <p className="text-xs text-[#78716C]">
                  View and manage existing polling booth assignments
                </p>
              </div>
            </div>

            <div className="relative w-full sm:max-w-xs">
              <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[#9CA3AF]" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search by user, booth, or ward..."
                className="h-9.5 w-full rounded-xl border border-[#E6DFD6] bg-white pr-3 pl-9 text-[12.5px] text-[#1C1917] placeholder-[#8C837A] focus:border-[#EC6608] focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-4 overflow-hidden rounded-xl border border-[#EAE4DC]">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-left text-[13px]">
                <thead className="border-b border-[#EAE4DC] bg-[#FAF8F5] text-xs font-bold whitespace-nowrap text-[#57534E]">
                  <tr>
                    <th className="px-4 py-3">Sr. No.</th>
                    <th className="px-4 py-3">User Name</th>
                    <th className="px-4 py-3">Booth Number</th>
                    <th className="px-4 py-3">Polling Station</th>
                    <th className="px-4 py-3">Ward</th>
                    <th className="px-4 py-3">Assigned On</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F2ECE5] bg-white">
                  {paginatedAssignments.length === 0 ? (
                    <tr>
                      <td
                        colSpan={8}
                        className="px-4 py-8 text-center text-sm text-[#78716C]"
                      >
                        No booth assignments match your search.
                      </td>
                    </tr>
                  ) : (
                    paginatedAssignments.map((item, idx) => {
                      const srNo = (safePage - 1) * ITEMS_PER_PAGE + idx + 1;
                      const isActive = item.status === "Active";
                      const wardNum = Number(item.wardLabel.split("–")[0].trim());
                      return (
                        <tr
                          key={item.id}
                          className="transition-colors hover:bg-[#FAF8F5]"
                        >
                          <td className="px-4 py-3 align-middle font-medium whitespace-nowrap text-[#57534E] tabular-nums">
                            {srNo}
                          </td>
                          <td className="px-4 py-3 align-middle font-semibold whitespace-nowrap text-[#1C1917]">
                            {item.userName}
                          </td>
                          <td className="px-4 py-3 align-middle font-mono text-xs font-bold whitespace-nowrap text-[#C85014]">
                            {item.boothNo}
                          </td>
                          <td className="px-4 py-3 align-middle font-medium whitespace-nowrap text-[#292524]">
                            {item.stationName}
                          </td>
                          <td className="px-4 py-3 align-middle whitespace-nowrap text-[#44403C]">
                            {item.wardLabel}
                          </td>
                          <td className="px-4 py-3 align-middle whitespace-nowrap text-[#57534E]">
                            {item.assignedOn}
                          </td>
                          <td className="px-4 py-3 align-middle whitespace-nowrap">
                            <span
                              className={cn(
                                "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold",
                                isActive
                                  ? "bg-[#E6F7ED] text-[#15803D]"
                                  : "bg-[#FEF3DC] text-[#B45309]"
                              )}
                            >
                              <span
                                className={cn(
                                  "h-1.5 w-1.5 rounded-full",
                                  isActive ? "bg-[#16A34A]" : "bg-[#D97706]"
                                )}
                              />
                              {item.status}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right align-middle whitespace-nowrap">
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  if (!Number.isNaN(wardNum)) {
                                    setSelectedWardId(wardNum);
                                  }
                                  router.push("/voters");
                                }}
                                className="inline-flex items-center gap-1 rounded-lg border border-[#F0CEB3] bg-[#FDF4EC] px-2.5 py-1 text-xs font-semibold text-[#C85014] transition-colors hover:bg-[#FDE4CF]"
                              >
                                <Eye className="h-3.5 w-3.5" />
                                <span>View</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRemoveAssignment(item)}
                                className="inline-flex items-center gap-1 rounded-lg border border-[#F9CBD1] bg-[#FFF5F6] px-2.5 py-1 text-xs font-semibold text-[#DC2626] transition-colors hover:bg-[#FCE8EA]"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                <span>Remove</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Pagination Footer */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-[#78716C]">
            <p>
              Showing{" "}
              <span className="font-semibold text-[#1C1917]">
                {filteredAssignments.length === 0
                  ? 0
                  : (safePage - 1) * ITEMS_PER_PAGE + 1}{" "}
                –{" "}
                {Math.min(
                  safePage * ITEMS_PER_PAGE,
                  filteredAssignments.length
                )}
              </span>{" "}
              of{" "}
              <span className="font-semibold text-[#1C1917]">
                {filteredAssignments.length}
              </span>{" "}
              Booth Assignments
            </p>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                aria-label="Previous booth assignments page"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E6DFD6] bg-white text-[#57534E] hover:bg-[#FAF8F5] disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                (pageNum) => (
                  <button
                    key={pageNum}
                    type="button"
                    onClick={() => setPage(pageNum)}
                    className={cn(
                      "inline-flex h-8 min-w-8 items-center justify-center rounded-lg px-2 text-xs font-bold transition-colors",
                      safePage === pageNum
                        ? "bg-[#EC6608] text-white"
                        : "border border-[#E6DFD6] bg-white text-[#57534E] hover:bg-[#FAF8F5]"
                    )}
                  >
                    {pageNum}
                  </button>
                )
              )}
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                aria-label="Next booth assignments page"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E6DFD6] bg-white text-[#57534E] hover:bg-[#FAF8F5] disabled:opacity-40"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
