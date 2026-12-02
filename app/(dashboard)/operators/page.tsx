"use client";

import { useMemo, useState } from "react";
import {
  CheckCircle2,
  Clock,
  Eye,
  MapPin,
  RotateCcw,
  Search,
  UserCheck,
} from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { OperatorDetailsModal } from "@/components/modals/OperatorDetailsModal";
import { OPERATORS, PCMC_WARDS } from "@/lib/data/pcmc-data";
import { formatIndianNumber } from "@/lib/utils/format";
import type { OperatorRecord, WardZone } from "@/lib/types/electoral";
import { cn } from "@/lib/utils/cn";

export default function OperatorsPage() {
  const [selectedOperator, setSelectedOperator] =
    useState<OperatorRecord | null>(null);
  const [search, setSearch] = useState("");
  const [zoneFilter, setZoneFilter] = useState<"all" | WardZone>("all");
  const [roleFilter, setRoleFilter] = useState<string>("all");

  const filteredOperators = useMemo(() => {
    const q = search.trim().toLowerCase();
    return OPERATORS.filter((op) => {
      if (zoneFilter !== "all" && op.zone !== zoneFilter) return false;
      if (roleFilter !== "all" && op.role !== roleFilter) return false;
      if (!q) return true;
      return (
        op.name.toLowerCase().includes(q) ||
        op.assignedWards.toLowerCase().includes(q) ||
        op.role.toLowerCase().includes(q)
      );
    });
  }, [search, zoneFilter, roleFilter]);

  const totalPendingQueue = OPERATORS.reduce((s, o) => s + o.pendingQueue, 0);
  const avgSla = (
    OPERATORS.reduce((s, o) => s + o.slaRate, 0) / OPERATORS.length
  ).toFixed(1);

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
                Operator &amp; ERO Management
              </h1>
              <p className="mt-0.5 text-[13px] text-[#78716C]">
                Electoral Registration Officers (EROs), AEROs, and BLO
                Supervisors assigned across PCMC Zones A–D.
              </p>
            </div>
          </div>
        </div>

        {/* 4 Warm Peach Square KPI Tiles */}
        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex items-center gap-3 rounded-none border border-[#F6DFCE] bg-[#FDF4EC] px-3.5 py-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-none bg-[#FDE4CF] text-[#D9581A]">
              <UserCheck className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-lg font-extrabold leading-tight text-[#1C1917] tabular-nums xl:text-xl">
                {OPERATORS.length}
              </p>
              <p className="truncate text-[11.5px] font-medium text-[#78716C]">
                Active Officers
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-none border border-[#F6DFCE] bg-[#FDF4EC] px-3.5 py-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-none bg-[#FDE4CF] text-[#D9581A]">
              <MapPin className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-lg font-extrabold leading-tight text-[#1C1917] tabular-nums xl:text-xl">
                {PCMC_WARDS.length}
              </p>
              <p className="truncate text-[11.5px] font-medium text-[#78716C]">
                Wards Supervised
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-none border border-[#F6DFCE] bg-[#FDF4EC] px-3.5 py-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-none bg-[#FDE4CF] text-[#D9581A]">
              <Clock className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-lg font-extrabold leading-tight text-[#1C1917] tabular-nums xl:text-xl">
                {formatIndianNumber(totalPendingQueue)}
              </p>
              <p className="truncate text-[11.5px] font-medium text-[#78716C]">
                Pending Queue
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-none border border-[#E6E9DF] bg-[#F8FBF5] px-3.5 py-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-none bg-[#66BB33] text-white">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-lg font-extrabold leading-tight text-[#1C1917] tabular-nums xl:text-xl">
                {avgSla}%
              </p>
              <p className="truncate text-[11.5px] font-medium text-[#78716C]">
                Average SLA Rate
              </p>
            </div>
          </div>
        </div>

        {/* Search & Filters */}
        <div className="mt-5 flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-[#9CA3AF]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by Officer Name, Role, or Assigned Ward..."
              className="h-10 w-full rounded-xl border border-[#E6DFD6] bg-white pr-3 pl-10 text-[13px] text-[#1C1917] placeholder-[#8C837A] focus:border-[#D9581A] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 lg:flex lg:items-center">
            <select
              aria-label="Filter operators by zone"
              value={zoneFilter}
              onChange={(e) => setZoneFilter(e.target.value as "all" | WardZone)}
              className="h-10 rounded-xl border border-[#E6DFD6] bg-white px-3 text-[13px] font-medium text-[#292524] focus:border-[#D9581A] focus:outline-none"
            >
              <option value="all">All Zones</option>
              <option value="Zone A">Zone A</option>
              <option value="Zone B">Zone B</option>
              <option value="Zone C">Zone C</option>
              <option value="Zone D">Zone D</option>
            </select>

            <select
              aria-label="Filter operators by role"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="h-10 rounded-xl border border-[#E6DFD6] bg-white px-3 text-[13px] font-medium text-[#292524] focus:border-[#D9581A] focus:outline-none"
            >
              <option value="all">All Roles</option>
              <option value="ERO">ERO</option>
              <option value="AERO">AERO</option>
              <option value="BLO Supervisor">BLO Supervisor</option>
            </select>

            <button
              type="button"
              onClick={() => {
                setSearch("");
                setZoneFilter("all");
                setRoleFilter("all");
              }}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-[#F0CEB3] bg-[#FDF4EC] px-4 text-xs font-bold whitespace-nowrap text-[#C85014] transition-colors hover:bg-[#FDE4CF]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Filters</span>
            </button>
          </div>
        </div>

        {/* Operators Table */}
        <div className="mt-4 overflow-hidden rounded-xl border border-[#EAE4DC]">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[940px] text-left text-[13px]">
              <thead className="border-b border-[#EAE4DC] bg-[#FAF8F5] text-xs font-bold whitespace-nowrap text-[#57534E]">
                <tr>
                  <th className="px-4 py-3">Officer</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Zone</th>
                  <th className="px-4 py-3">Assigned Wards</th>
                  <th className="px-4 py-3 text-right">Pending Queue</th>
                  <th className="px-4 py-3 text-right">SLA Rate</th>
                  <th className="px-4 py-3 text-center">Node Status</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2ECE5] bg-white">
                {filteredOperators.length === 0 ? (
                  <tr>
                    <td
                      colSpan={8}
                      className="px-4 py-8 text-center text-sm text-[#78716C]"
                    >
                      No operators match your active filters.
                    </td>
                  </tr>
                ) : (
                  filteredOperators.map((op) => (
                    <tr
                      key={op.id}
                      className="transition-colors hover:bg-[#FAF8F5]"
                    >
                      <td className="px-4 py-3.5 align-middle font-bold whitespace-nowrap text-[#1C1917]">
                        {op.name}
                      </td>
                      <td className="px-4 py-3.5 align-middle whitespace-nowrap">
                        <Badge tone="orange">{op.role}</Badge>
                      </td>
                      <td className="px-4 py-3.5 align-middle whitespace-nowrap text-[#44403C]">
                        {op.zone}
                      </td>
                      <td className="px-4 py-3.5 align-middle font-mono text-xs whitespace-nowrap text-[#57534E]">
                        {op.assignedWards}
                      </td>
                      <td className="px-4 py-3.5 text-right align-middle font-semibold whitespace-nowrap text-[#1C1917] tabular-nums">
                        {op.pendingQueue}
                      </td>
                      <td className="px-4 py-3.5 text-right align-middle font-semibold whitespace-nowrap text-[#15803D] tabular-nums">
                        {op.slaRate.toFixed(1)}%
                      </td>
                      <td className="px-4 py-3.5 text-center align-middle whitespace-nowrap">
                        <span
                          className={cn(
                            "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold",
                            op.nodeStatus === "Online"
                              ? "bg-[#E6F7ED] text-[#15803D]"
                              : "bg-[#FEF3DC] text-[#B45309]"
                          )}
                        >
                          <span
                            className={cn(
                              "h-1.5 w-1.5 rounded-full",
                              op.nodeStatus === "Online"
                                ? "bg-[#16A34A]"
                                : "bg-[#D97706]"
                            )}
                          />
                          {op.nodeStatus}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right align-middle whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setSelectedOperator(op)}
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

        <p className="mt-4 text-xs text-[#78716C]">
          Showing{" "}
          <span className="font-semibold text-[#1C1917]">
            {filteredOperators.length}
          </span>{" "}
          of{" "}
          <span className="font-semibold text-[#1C1917]">
            {OPERATORS.length}
          </span>{" "}
          Assigned Officers
        </p>
      </Card>

      <OperatorDetailsModal
        operator={selectedOperator}
        onClose={() => setSelectedOperator(null)}
      />
    </div>
  );
}
