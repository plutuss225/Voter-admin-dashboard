"use client";

import { useEffect } from "react";
import { Building2, CheckCircle2, Clock, MapPin, Users, X } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { VOTER_DISTRIBUTION_SEGMENTS } from "@/lib/data/pcmc-data";
import type { WardRecord } from "@/lib/types/electoral";
import { formatIndianNumber } from "@/lib/utils/format";

interface WardDetailsModalProps {
  ward: WardRecord | null;
  isScoped: boolean;
  onToggleScope: (wardId: number) => void;
  onClose: () => void;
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

export function WardDetailsModal({
  ward,
  isScoped,
  onToggleScope,
  onClose,
}: WardDetailsModalProps) {
  useEffect(() => {
    if (!ward) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [ward, onClose]);

  if (!ward) return null;

  const distribution = computeWardDistribution(ward.totalElectors);

  const amfPct = ((ward.amfCompliantBooths / ward.boothsCount) * 100).toFixed(1);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/45 p-3 backdrop-blur-[2px] sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ward-detail-title"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[#EAE4DC] bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-[#EFEAE3] bg-gradient-to-r from-[#FFFDFB] via-[#FEF7F0] to-[#FCEFE4] px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#D9581A] text-sm font-extrabold text-white">
              {ward.code}
            </div>
            <div>
              <h2
                id="ward-detail-title"
                className="text-base font-extrabold text-[#1C1917]"
              >
                {ward.name}
              </h2>
              <p className="text-xs text-[#78716C]">
                {ward.zone} &bull; ERO: {ward.eroOfficer} &bull; SLA{" "}
                {ward.slaCompliance.toFixed(1)}%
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
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-[#EFEAE3] bg-[#FAF8F5] p-3">
              <p className="flex items-center gap-1 text-[10.5px] font-bold text-[#78716C] uppercase">
                <Users className="h-3.5 w-3.5 text-[#C85014]" />
                Electors
              </p>
              <p className="mt-1 text-base font-extrabold text-[#1C1917] tabular-nums">
                {formatIndianNumber(ward.totalElectors)}
              </p>
            </div>
            <div className="rounded-xl border border-[#EFEAE3] bg-[#FAF8F5] p-3">
              <p className="flex items-center gap-1 text-[10.5px] font-bold text-[#78716C] uppercase">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#16A34A]" />
                Verified
              </p>
              <p className="mt-1 text-base font-extrabold text-[#15803D] tabular-nums">
                {formatIndianNumber(ward.verifiedRoll)}
              </p>
            </div>
            <div className="rounded-xl border border-[#EFEAE3] bg-[#FAF8F5] p-3">
              <p className="flex items-center gap-1 text-[10.5px] font-bold text-[#78716C] uppercase">
                <Clock className="h-3.5 w-3.5 text-[#C85014]" />
                Pending BLO
              </p>
              <p className="mt-1 text-base font-extrabold text-[#C85014] tabular-nums">
                {formatIndianNumber(ward.pendingBloAudit)}
              </p>
            </div>
            <div className="rounded-xl border border-[#EFEAE3] bg-[#FAF8F5] p-3">
              <p className="flex items-center gap-1 text-[10.5px] font-bold text-[#78716C] uppercase">
                <Building2 className="h-3.5 w-3.5 text-[#C85014]" />
                Booths
              </p>
              <p className="mt-1 text-base font-extrabold text-[#1C1917] tabular-nums">
                {ward.boothsCount}{" "}
                <span className="text-xs font-semibold text-[#78716C]">
                  ({amfPct}% AMF)
                </span>
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-[#EAE4DC] p-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold text-[#1C1917]">
                Ward Voter Distribution
              </p>
              <Badge tone="green">100% GIS Mapped</Badge>
            </div>
            <div className="mt-3 flex h-2.5 overflow-hidden rounded-full bg-[#EFECE8]">
              {distribution.map((seg) => (
                <div
                  key={seg.id}
                  style={{
                    width: `${seg.percentage}%`,
                    backgroundColor: seg.color,
                  }}
                />
              ))}
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {distribution.map((seg) => (
                <div
                  key={seg.id}
                  className="rounded-lg bg-[#FAF8F5] px-2.5 py-2 text-xs"
                >
                  <div className="flex items-center gap-1.5 text-[#57534E]">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: seg.color }}
                    />
                    <span>{seg.label}</span>
                  </div>
                  <p className="mt-0.5 font-bold text-[#1C1917] tabular-nums">
                    {formatIndianNumber(seg.count)} ({seg.percentage}%)
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#EFEAE3] px-5 py-3.5">
          <button
            type="button"
            onClick={() => onToggleScope(ward.id)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#C85014] px-4 py-2 text-xs font-semibold text-white hover:bg-[#AE430E]"
          >
            <MapPin className="h-3.5 w-3.5" />
            <span>
              {isScoped ? "Clear Active Ward Scope" : "Set Active Ward Scope"}
            </span>
          </button>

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
