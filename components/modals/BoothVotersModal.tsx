"use client";

import { useEffect } from "react";
import { Users, X } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import type { PollingBooth, VoterRecord } from "@/lib/types/electoral";

interface BoothVotersModalProps {
  booth: PollingBooth | null;
  voters: VoterRecord[];
  onClose: () => void;
}

export function BoothVotersModal({
  booth,
  voters,
  onClose,
}: BoothVotersModalProps) {
  useEffect(() => {
    if (!booth) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [booth, onClose]);

  if (!booth) return null;

  const boothVoters = voters.filter((voter) => voter.boothNo === booth.boothNo);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/45 p-3 backdrop-blur-[2px] sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="booth-voters-title"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-[#EAE4DC] bg-white shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-[#EFEAE3] bg-gradient-to-r from-[#FFFDFB] via-[#FEF7F0] to-[#FCEFE4] px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#D9581A] text-white">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="booth-voters-title"
                className="text-base font-extrabold text-[#1C1917]"
              >
                Voters at {booth.boothNo}
              </h2>
              <p className="text-xs text-[#78716C]">
                {booth.name} · Ward {booth.wardId} — {booth.wardName}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close voter list"
            className="rounded-lg p-1.5 text-[#78716C] hover:bg-white/70 hover:text-[#1C1917]"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        <div className="p-5">
          <div className="mb-4 flex items-center justify-between gap-2">
            <p className="text-sm font-bold text-[#1C1917]">Voter list</p>
            <p className="text-xs text-[#78716C]">
              {boothVoters.length} voter records
            </p>
          </div>

          {boothVoters.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#E6DFD6] bg-[#FAF8F5] px-4 py-8 text-center">
              <Users className="mx-auto h-8 w-8 text-[#C8B8A8]" />
              <p className="mt-2 text-sm font-semibold text-[#57534E]">
                No voter records are available for this polling station.
              </p>
            </div>
          ) : (
            <div className="overflow-hidden rounded-xl border border-[#EAE4DC]">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-left text-[13px]">
                  <thead className="border-b border-[#EAE4DC] bg-[#FAF8F5] text-xs font-bold whitespace-nowrap text-[#57534E]">
                    <tr>
                      <th className="px-4 py-3">EPIC No.</th>
                      <th className="px-4 py-3">Voter Name</th>
                      <th className="px-4 py-3">Age / Gender</th>
                      <th className="px-4 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F2ECE5] bg-white">
                    {boothVoters.map((voter) => (
                      <tr key={voter.id}>
                        <td className="px-4 py-3 font-mono text-xs font-semibold whitespace-nowrap text-[#C85014]">
                          {voter.epicNo}
                        </td>
                        <td className="px-4 py-3 font-semibold text-[#1C1917]">
                          {voter.fullName}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-[#57534E]">
                          {voter.age} / {voter.gender}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <Badge
                            tone={
                              voter.isDeceased
                                ? "rose"
                                : voter.status === "Verified"
                                  ? "green"
                                  : voter.status === "Form-8 Revision"
                                    ? "orange"
                                    : "amber"
                            }
                          >
                            {voter.isDeceased
                              ? "Deceased"
                              : voter.status}
                          </Badge>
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
