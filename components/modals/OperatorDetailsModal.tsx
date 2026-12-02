"use client";

import { useEffect, useMemo, useState } from "react";
import {
  BarChart3,
  ChevronRight,
  Clock,
  MapPin,
  Server,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import { PCMC_WARDS, VOTER_DISTRIBUTION_SEGMENTS } from "@/lib/data/pcmc-data";
import type { OperatorRecord, WardRecord } from "@/lib/types/electoral";
import { formatIndianNumber } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";

interface OperatorDetailsModalProps {
  operator: OperatorRecord | null;
  onClose: () => void;
}

const ROLE_FULL_NAMES: Record<OperatorRecord["role"], string> = {
  ERO: "Electoral Registration Officer (ERO)",
  AERO: "Assistant Electoral Registration Officer (AERO)",
  "BLO Supervisor": "Booth Level Officer (BLO) Supervisor",
  "Data Operator": "Electoral Roll Data Operator",
};

const SEGMENT_CARD_STYLES: Record<
  "loyal" | "opposition" | "neutral" | "others",
  { card: string; pillBg: string; pillText: string }
> = {
  loyal: {
    card: "border-[#DDF3E4] bg-[#F1FAF4]",
    pillBg: "#D8F3E0",
    pillText: "#15803D",
  },
  opposition: {
    card: "border-[#FADADA] bg-[#FDF3F3]",
    pillBg: "#FCE0E2",
    pillText: "#DC2626",
  },
  neutral: {
    card: "border-[#FBECC8] bg-[#FEF9EC]",
    pillBg: "#FDF0CC",
    pillText: "#B45309",
  },
  others: {
    card: "border-[#E6E8F0] bg-[#F5F6FA]",
    pillBg: "#E8EBF3",
    pillText: "#475569",
  },
};

function getInitials(name: string): string {
  return name
    .replace(/\./g, "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function computeWardDistribution(totalElectors: number) {
  let remaining = totalElectors;
  return VOTER_DISTRIBUTION_SEGMENTS.map((seg, idx) => {
    const count =
      idx === VOTER_DISTRIBUTION_SEGMENTS.length - 1
        ? remaining
        : Math.round((totalElectors * seg.percentage) / 100);
    remaining -= count;
    return { ...seg, count };
  });
}

export function OperatorDetailsModal({
  operator,
  onClose,
}: OperatorDetailsModalProps) {
  const [expandedWardId, setExpandedWardId] = useState<number | null>(null);

  useEffect(() => {
    if (!operator) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [operator, onClose]);

  const assignedWardList: WardRecord[] = useMemo(() => {
    if (!operator) return [];
    const codes = operator.assignedWards
      .split(",")
      .map((c) => c.trim())
      .filter(Boolean);
    return PCMC_WARDS.filter((w) => codes.includes(w.code));
  }, [operator]);

  const totals = useMemo(() => {
    const electors = assignedWardList.reduce((s, w) => s + w.totalElectors, 0);
    const verified = assignedWardList.reduce((s, w) => s + w.verifiedRoll, 0);
    const pending = assignedWardList.reduce((s, w) => s + w.pendingBloAudit, 0);
    const maxWardElectors = Math.max(
      ...assignedWardList.map((w) => w.totalElectors),
      1
    );
    return { electors, verified, pending, maxWardElectors };
  }, [assignedWardList]);

  const aggregateDistribution = useMemo(
    () => computeWardDistribution(totals.electors),
    [totals.electors]
  );

  if (!operator) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/45 p-3 backdrop-blur-[2px] sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="operator-modal-title"
      onClick={onClose}
    >
      <div
        className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-[#EAE4DC] bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Officer Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[#EFEAE3] px-5 py-4 sm:px-7 sm:py-5">
          <div className="flex items-center gap-3.5 sm:gap-4">
            <div className="flex h-13 w-13 shrink-0 items-center justify-center rounded-full bg-[#FCE4D0] p-1 sm:h-14 sm:w-14">
              <div className="flex h-full w-full items-center justify-center rounded-full bg-[#E06222] text-base font-extrabold text-white">
                {getInitials(operator.name)}
              </div>
            </div>
            <div>
              <h2
                id="operator-modal-title"
                className="text-lg font-extrabold tracking-tight text-[#1C1917] sm:text-xl"
              >
                {operator.name}
              </h2>
              <p className="mt-0.5 text-xs font-medium text-[#57534E] sm:text-[13px]">
                {ROLE_FULL_NAMES[operator.role]} &bull; {operator.zone}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold",
                operator.nodeStatus === "Online"
                  ? "bg-[#E6F7ED] text-[#15803D]"
                  : "bg-[#FEF3DC] text-[#B45309]"
              )}
            >
              <span
                className={cn(
                  "h-2 w-2 rounded-full",
                  operator.nodeStatus === "Online"
                    ? "bg-[#16A34A]"
                    : "bg-[#D97706]"
                )}
              />
              {operator.nodeStatus}
            </span>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close operator details"
              className="rounded-lg p-1.5 text-[#78716C] transition-colors hover:bg-[#F5F1EC] hover:text-[#1C1917]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* 4-Column Divided KPI Strip */}
        <div className="grid grid-cols-2 divide-y divide-[#EFEAE3] border-b border-[#EFEAE3] sm:grid-cols-4 sm:divide-x sm:divide-y-0">
          <div className="flex flex-col items-center px-4 py-4 text-center">
            <MapPin className="h-5 w-5 text-[#E06222]" strokeWidth={1.85} />
            <span className="mt-1.5 text-xs font-medium text-[#57534E]">
              Assigned Wards
            </span>
            <span className="mt-0.5 text-lg font-extrabold text-[#1C1917] tabular-nums">
              {assignedWardList.length}
            </span>
          </div>

          <div className="flex flex-col items-center px-4 py-4 text-center">
            <Clock className="h-5 w-5 text-[#E06222]" strokeWidth={1.85} />
            <span className="mt-1.5 text-xs font-medium text-[#57534E]">
              Total Electors
            </span>
            <span className="mt-0.5 text-lg font-extrabold text-[#1C1917] tabular-nums">
              {formatIndianNumber(totals.electors)}
            </span>
          </div>

          <div className="flex flex-col items-center px-4 py-4 text-center">
            <ShieldCheck className="h-5 w-5 text-[#E06222]" strokeWidth={1.85} />
            <span className="mt-1.5 text-xs font-medium text-[#57534E]">
              Verified Roll
            </span>
            <span className="mt-0.5 text-lg font-extrabold text-[#16A34A] tabular-nums">
              {formatIndianNumber(totals.verified)}
            </span>
          </div>

          <div className="flex flex-col items-center px-4 py-4 text-center">
            <Server className="h-5 w-5 text-[#E06222]" strokeWidth={1.85} />
            <span className="mt-1.5 text-xs font-medium text-[#57534E]">
              Pending Audit
            </span>
            <span className="mt-0.5 text-lg font-extrabold text-[#E06222] tabular-nums">
              {formatIndianNumber(totals.pending)}
            </span>
          </div>
        </div>

        {/* Body Content */}
        <div className="space-y-6 px-5 py-5 sm:px-7">
          {/* Voter Distribution Section */}
          <div>
            <div className="flex items-start gap-2.5">
              <BarChart3 className="mt-0.5 h-5 w-5 shrink-0 text-[#E06222]" />
              <div>
                <h3 className="text-[14.5px] font-bold text-[#1C1917]">
                  Voter Distribution Across Assigned Wards
                </h3>
                <p className="text-xs text-[#78716C]">
                  Loyal, Opposition, Neutral &amp; Others voter segmentation
                </p>
              </div>
            </div>

            {/* Full-Width Segmented Bar */}
            <div className="mt-3.5 flex h-3.5 w-full overflow-hidden rounded-full bg-[#EFECE8]">
              {aggregateDistribution.map((seg) => (
                <div
                  key={seg.id}
                  style={{
                    width: `${seg.percentage}%`,
                    backgroundColor: seg.color,
                  }}
                  title={`${seg.label}: ${formatIndianNumber(seg.count)} (${seg.percentage}%)`}
                />
              ))}
            </div>

            {/* 4 Pastel Segment Cards */}
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {aggregateDistribution.map((seg) => {
                const style = SEGMENT_CARD_STYLES[seg.id];
                return (
                  <div
                    key={seg.id}
                    className={cn(
                      "flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5",
                      style.card
                    )}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: seg.color }}
                        />
                        <span className="text-xs font-semibold text-[#44403C]">
                          {seg.label}
                        </span>
                      </div>
                      <p className="mt-1 pl-4.5 text-[14.5px] font-extrabold text-[#1C1917] tabular-nums">
                        {formatIndianNumber(seg.count)}
                      </p>
                    </div>

                    <span
                      className="rounded-full px-2.5 py-1 text-[11px] font-bold tabular-nums"
                      style={{
                        backgroundColor: style.pillBg,
                        color: style.pillText,
                      }}
                    >
                      {seg.percentage}%
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Assigned Wards Table */}
          <div>
            <div className="mb-3 flex items-center gap-2.5">
              <Users className="h-5 w-5 text-[#E06222]" />
              <h3 className="text-[14.5px] font-bold text-[#1C1917]">
                Assigned Wards
              </h3>
            </div>

            <div className="overflow-hidden rounded-xl border border-[#E6E0D8]">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[600px] text-left text-[13px]">
                  <thead className="border-b border-[#EAE4DC] bg-[#FAF8F5] text-xs font-semibold whitespace-nowrap text-[#57534E]">
                    <tr>
                      <th className="px-4 py-2.5">Ward</th>
                      <th className="px-4 py-2.5 text-center">Total Booths</th>
                      <th className="px-4 py-2.5 text-center">Verified Roll</th>
                      <th className="px-4 py-2.5 text-center">Pending Audit</th>
                      <th className="px-4 py-2.5">Voter Distribution</th>
                      <th className="w-8 px-3 py-2.5" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFEAE3] bg-white">
                    {assignedWardList.map((ward) => {
                      const isExpanded = expandedWardId === ward.id;
                      const barScalePct = Math.max(
                        55,
                        Math.round(
                          (ward.totalElectors / totals.maxWardElectors) * 100
                        )
                      );
                      const wardSegs = computeWardDistribution(
                        ward.totalElectors
                      );

                      return (
                        <FragmentRow
                          key={ward.id}
                          ward={ward}
                          barScalePct={barScalePct}
                          wardSegs={wardSegs}
                          isExpanded={isExpanded}
                          onToggle={() =>
                            setExpandedWardId(isExpanded ? null : ward.id)
                          }
                        />
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end px-5 pt-1 pb-5 sm:px-7">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-[#E59A64] bg-white px-6 py-2 text-xs font-bold text-[#C85014] transition-colors hover:bg-[#FDF1E8]"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

interface FragmentRowProps {
  ward: WardRecord;
  barScalePct: number;
  wardSegs: ReturnType<typeof computeWardDistribution>;
  isExpanded: boolean;
  onToggle: () => void;
}

function FragmentRow({
  ward,
  barScalePct,
  wardSegs,
  isExpanded,
  onToggle,
}: FragmentRowProps) {
  return (
    <>
      <tr
        onClick={onToggle}
        className="cursor-pointer transition-colors hover:bg-[#FAF8F5]"
      >
        <td className="px-4 py-3 font-bold text-[#1C1917]">{ward.code}</td>
        <td className="px-4 py-3 text-center font-medium text-[#292524] tabular-nums">
          {ward.boothsCount}
        </td>
        <td className="px-4 py-3 text-center font-medium text-[#292524] tabular-nums">
          {formatIndianNumber(ward.verifiedRoll)}
        </td>
        <td className="px-4 py-3 text-center font-medium text-[#292524] tabular-nums">
          {formatIndianNumber(ward.pendingBloAudit)}
        </td>
        <td className="px-4 py-3">
          <div className="w-40 max-w-full">
            <div
              className="flex h-2.5 overflow-hidden rounded-full bg-[#EFECE8]"
              style={{ width: `${barScalePct}%` }}
            >
              {wardSegs.map((seg) => (
                <div
                  key={seg.id}
                  style={{
                    width: `${seg.percentage}%`,
                    backgroundColor: seg.color,
                  }}
                />
              ))}
            </div>
          </div>
        </td>
        <td className="px-3 py-3 text-right">
          <ChevronRight
            className={cn(
              "h-4 w-4 text-[#78716C] transition-transform duration-150",
              isExpanded && "rotate-90 text-[#C85014]"
            )}
          />
        </td>
      </tr>

      {isExpanded && (
        <tr className="bg-[#FAF8F5]">
          <td colSpan={6} className="px-4 py-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-[#1C1917]">
                {ward.code} &mdash; {ward.name}{" "}
                <span className="font-normal text-[#78716C]">
                  ({ward.amfCompliantBooths}/{ward.boothsCount} AMF Booths
                  &bull; SLA {ward.slaCompliance.toFixed(1)}%)
                </span>
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {wardSegs.map((seg) => (
                  <span
                    key={seg.id}
                    className="inline-flex items-center gap-1 rounded-full border border-[#EAE4DC] bg-white px-2 py-0.5 text-[11px]"
                  >
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: seg.color }}
                    />
                    <span className="text-[#57534E]">{seg.label}:</span>
                    <strong className="text-[#1C1917] tabular-nums">
                      {formatIndianNumber(seg.count)}
                    </strong>
                  </span>
                ))}
              </div>
            </div>
          </td>
        </tr>
      )}
    </>
  );
}
