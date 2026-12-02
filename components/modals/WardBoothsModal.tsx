"use client";

import { useEffect } from "react";
import { Building2, CheckCircle2, Clock, Users, X } from "lucide-react";
import type { PollingBooth, WardRecord } from "@/lib/types/electoral";
import { formatIndianNumber } from "@/lib/utils/format";

interface WardBoothsModalProps {
  ward: WardRecord | null;
  booths: PollingBooth[];
  onClose: () => void;
}

export function WardBoothsModal({
  ward,
  booths,
  onClose,
}: WardBoothsModalProps) {
  useEffect(() => {
    if (!ward) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [ward, onClose]);

  if (!ward) return null;

  const wardBooths = booths.filter((booth) => booth.wardId === ward.id);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/45 p-3 backdrop-blur-[2px] sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ward-booths-title"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#EAE4DC] bg-white shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-[#EFEAE3] bg-gradient-to-r from-[#FFFDFB] via-[#FEF7F0] to-[#FCEFE4] px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#D9581A] text-white">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="ward-booths-title"
                className="text-base font-extrabold text-[#1C1917]"
              >
                Polling Booths — Ward {ward.id}
              </h2>
              <p className="text-xs text-[#78716C]">
                {ward.name} · {ward.code}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close polling booths"
            className="rounded-lg p-1.5 text-[#78716C] hover:bg-white/70 hover:text-[#1C1917]"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        <div className="p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-bold text-[#1C1917]">
              Booth list
            </p>
            <p className="text-xs text-[#78716C]">
              {wardBooths.length} records available · {ward.boothsCount} total
              booths
            </p>
          </div>

          {wardBooths.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#E6DFD6] bg-[#FAF8F5] px-4 py-8 text-center">
              <Building2 className="mx-auto h-8 w-8 text-[#C8B8A8]" />
              <p className="mt-2 text-sm font-semibold text-[#57534E]">
                No individual booth records are available for this ward yet.
              </p>
              <p className="mt-1 text-xs text-[#78716C]">
                This ward has {ward.boothsCount} polling booths in total.
              </p>
            </div>
          ) : (
            <div className="overflow-hidden rounded-xl border border-[#EAE4DC]">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[560px] text-left text-[13px]">
                  <thead className="border-b border-[#EAE4DC] bg-[#FAF8F5] text-xs font-bold whitespace-nowrap text-[#57534E]">
                    <tr>
                      <th className="px-4 py-3">Booth No.</th>
                      <th className="px-4 py-3">Polling Booth</th>
                      <th className="px-4 py-3">Electors</th>
                      <th className="px-4 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F2ECE5] bg-white">
                    {wardBooths.map((booth) => (
                      <tr key={booth.id}>
                        <td className="px-4 py-3 font-semibold whitespace-nowrap text-[#1C1917]">
                          {booth.boothNo}
                        </td>
                        <td className="px-4 py-3 font-medium text-[#292524]">
                          {booth.name}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-[#57534E] tabular-nums">
                          <span className="inline-flex items-center gap-1.5">
                            <Users className="h-3.5 w-3.5 text-[#9A6A45]" />
                            {formatIndianNumber(booth.electorCount)}
                          </span>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span
                            className={
                              booth.status === "Ready"
                                ? "inline-flex items-center gap-1.5 rounded-full bg-[#E6F7ED] px-2.5 py-0.5 text-[11.5px] font-semibold text-[#15803D]"
                                : "inline-flex items-center gap-1.5 rounded-full bg-[#FFF4E5] px-2.5 py-0.5 text-[11.5px] font-semibold text-[#B45309]"
                            }
                          >
                            {booth.status === "Ready" ? (
                              <CheckCircle2 className="h-3.5 w-3.5" />
                            ) : (
                              <Clock className="h-3.5 w-3.5" />
                            )}
                            {booth.status}
                          </span>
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
