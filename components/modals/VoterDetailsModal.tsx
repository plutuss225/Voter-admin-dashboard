"use client";

import { useEffect } from "react";
import {
  AlertTriangle,
  Building2,
  Calendar,
  CheckCircle2,
  FileWarning,
  MapPin,
  ShieldAlert,
  User,
  X,
} from "lucide-react";
import type { VoterCategory, VoterRecord } from "@/lib/types/electoral";
import { cn } from "@/lib/utils/cn";

interface VoterDetailsModalProps {
  voter: VoterRecord | null;
  onToggleDeceased: (voterId: string) => void;
  onClose: () => void;
}

const CATEGORY_BADGE_MAP: Record<
  VoterCategory,
  { bg: string; text: string; dot: string; label: string }
> = {
  Loyal: {
    bg: "bg-[#E6F7ED]",
    text: "text-[#15803D]",
    dot: "bg-[#16A34A]",
    label: "Loyal (Green)",
  },
  Opposition: {
    bg: "bg-[#FCE8EA]",
    text: "text-[#DC2626]",
    dot: "bg-[#E63928]",
    label: "Opposition (Red)",
  },
  Neutral: {
    bg: "bg-[#FEF3DC]",
    text: "text-[#B45309]",
    dot: "bg-[#F5C018]",
    label: "Neutral (Yellow)",
  },
  Others: {
    bg: "bg-[#F3F4F6] border border-[#D1D5DB]",
    text: "text-[#374151]",
    dot: "bg-white border border-[#9CA3AF]",
    label: "Others (White)",
  },
};

export function VoterDetailsModal({
  voter,
  onToggleDeceased,
  onClose,
}: VoterDetailsModalProps) {
  useEffect(() => {
    if (!voter) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [voter, onClose]);

  if (!voter) return null;

  const categoryStyle =
    CATEGORY_BADGE_MAP[voter.voterCategory] ?? CATEGORY_BADGE_MAP.Neutral;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/45 p-3 backdrop-blur-[2px] sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="voter-detail-title"
      onClick={onClose}
    >
      <div
        className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[#EAE4DC] bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[#EFEAE3] bg-gradient-to-r from-[#FFFDFB] via-[#FEF7F0] to-[#FCEFE4] px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#EC6608] text-white">
              <User className="h-5.5 w-5.5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2
                  id="voter-detail-title"
                  className="text-base font-extrabold text-[#1C1917] sm:text-lg"
                >
                  {voter.fullName}
                </h2>
                {voter.isDeceased && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#FCE8EA] px-2.5 py-0.5 text-[11px] font-bold text-[#BE123C]">
                    <AlertTriangle className="h-3 w-3" />
                    Deceased (On Roll)
                  </span>
                )}
              </div>
              <p className="mt-0.5 font-mono text-xs font-semibold text-[#C85014]">
                EPIC: {voter.epicNo}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close voter details"
            className="rounded-lg p-1.5 text-[#78716C] hover:bg-white/70 hover:text-[#1C1917]"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        <div className="space-y-4 p-5 sm:p-6">
          {/* Vital & Roll Status Alert */}
          {voter.isDeceased ? (
            <div className="rounded-xl border border-[#F5BFC6] bg-[#FFF2F3] p-4">
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#FCE0E4] text-[#BE123C]">
                  <FileWarning className="h-5 w-5" />
                </div>
                <div className="space-y-1.5">
                  <p className="text-sm font-extrabold text-[#9F1239]">
                    Deceased Elector &mdash; Name Still Listed in Roll
                  </p>
                  <p className="text-xs leading-relaxed text-[#881337]">
                    {voter.deceasedInfo?.remarks ??
                      "Flagged as deceased in field audit; pending Form-7 deletion from electoral roll."}
                  </p>
                  <div className="grid grid-cols-1 gap-2 pt-1 text-xs sm:grid-cols-3">
                    <div>
                      <span className="text-[#9F1239]/75">Reported Date:</span>{" "}
                      <strong className="text-[#881337]">
                        {voter.deceasedInfo?.reportedDate ?? "Verified"}
                      </strong>
                    </div>
                    <div>
                      <span className="text-[#9F1239]/75">Form-7 Ref:</span>{" "}
                      <strong className="font-mono text-[#881337]">
                        {voter.deceasedInfo?.form7Ref ?? "F7-PENDING"}
                      </strong>
                    </div>
                    <div>
                      <span className="text-[#9F1239]/75">BLO Verified:</span>{" "}
                      <strong className="text-[#881337]">
                        {voter.deceasedInfo?.verifiedByBlo ?? "Assigned BLO"}
                      </strong>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-3 rounded-xl border border-[#C6EED6] bg-[#F1FAF4] px-4 py-3">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="h-5 w-5 text-[#16A34A]" />
                <div>
                  <p className="text-xs font-bold text-[#15803D]">
                    Active Elector &mdash; Alive &amp; Listed on Roll
                  </p>
                  <p className="text-[11px] text-[#166534]">
                    Roll Status: {voter.status} &bull; Updated{" "}
                    {voter.lastUpdated}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Elector Info Grid */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-[#EFEAE3] bg-[#FAF8F5] p-3.5">
              <p className="text-[11px] font-bold text-[#78716C] uppercase">
                Relative / Guardian
              </p>
              <p className="mt-1 text-sm font-bold text-[#1C1917]">
                {voter.relativeName}
              </p>
              <p className="mt-0.5 text-xs text-[#78716C]">
                Age {voter.age} yrs &bull; Gender: {voter.gender}
              </p>
            </div>

            <div className="rounded-xl border border-[#EFEAE3] bg-[#FAF8F5] p-3.5">
              <p className="text-[11px] font-bold text-[#78716C] uppercase">
                Voter Category (Status)
              </p>
              <div className="mt-1.5">
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-bold",
                    categoryStyle.bg,
                    categoryStyle.text
                  )}
                >
                  <span
                    className={cn("h-2 w-2 rounded-full", categoryStyle.dot)}
                  />
                  {categoryStyle.label}
                </span>
              </div>
            </div>

            <div className="rounded-xl border border-[#EFEAE3] bg-[#FAF8F5] p-3.5">
              <p className="flex items-center gap-1 text-[11px] font-bold text-[#78716C] uppercase">
                <MapPin className="h-3.5 w-3.5 text-[#EC6608]" />
                Ward Assignment
              </p>
              <p className="mt-1 text-sm font-bold text-[#1C1917]">
                Ward {voter.wardId} &bull; {voter.wardName}
              </p>
            </div>

            <div className="rounded-xl border border-[#EFEAE3] bg-[#FAF8F5] p-3.5">
              <p className="flex items-center gap-1 text-[11px] font-bold text-[#78716C] uppercase">
                <Building2 className="h-3.5 w-3.5 text-[#EC6608]" />
                Polling Booth
              </p>
              <p className="mt-1 text-sm font-bold text-[#1C1917]">
                {voter.boothNo} &bull; {voter.boothName}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs text-[#78716C]">
            <Calendar className="h-3.5 w-3.5" />
            <span>Last roll verification update: {voter.lastUpdated}</span>
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#EFEAE3] px-5 py-3.5 sm:px-6">
          <button
            type="button"
            onClick={() => onToggleDeceased(voter.id)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition-colors",
              voter.isDeceased
                ? "border border-[#C6EED6] bg-[#E6F7ED] text-[#15803D] hover:bg-[#D4F3DF]"
                : "border border-[#F5BFC6] bg-[#FFF2F3] text-[#BE123C] hover:bg-[#FCE0E4]"
            )}
          >
            <ShieldAlert className="h-3.5 w-3.5" />
            <span>
              {voter.isDeceased
                ? "Restore as Active Voter"
                : "Flag as Deceased (Form-7)"}
            </span>
          </button>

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
