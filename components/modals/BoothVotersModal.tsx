"use client";

import { useEffect, useState } from "react";
import axios from "axios";
import { Home, Loader2, MapPin, Users, X } from "lucide-react";
import {
  getBoothById,
  parseBoothsError,
  type ApiBooth,
} from "@/lib/api/booths";
import { getVoterStatusDisplay, parseVotersError } from "@/lib/api/voters";
import { getWardVoters, type WardVoter } from "@/lib/api/wards";
import { useDashboard } from "@/lib/context/DashboardContext";
import { cn } from "@/lib/utils/cn";
import { formatIndianNumber } from "@/lib/utils/format";
import {
  ErrorBanner,
  Skeleton,
  TableCardSkeleton,
} from "@/components/ui/Skeleton";

interface BoothVotersModalProps {
  booth: ApiBooth | null;
  onClose: () => void;
}

export function BoothVotersModal({ booth, onClose }: BoothVotersModalProps) {
  const { voterStatusColors, logout } = useDashboard();
  const [boothDetail, setBoothDetail] = useState<ApiBooth | null>(null);
  const [boothLoading, setBoothLoading] = useState(false);
  const [boothVoters, setBoothVoters] = useState<WardVoter[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  useEffect(() => {
    if (!booth) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [booth, onClose]);

  useEffect(() => {
    if (!booth?.id) return;

    const controller = new AbortController();
    let active = true;

    const loadBoothAndVoters = async () => {
      await Promise.resolve();
      if (!active) return;

      setBoothLoading(true);
      setLoading(true);
      setError(null);

      try {
        const freshBooth = await getBoothById(booth.id, controller.signal);
        if (!active) return;
        setBoothDetail(freshBooth);
        setBoothLoading(false);

        const wardVoters = await getWardVoters(
          freshBooth.wardNo,
          {},
          controller.signal
        );
        if (!active) return;

        const targetBoothName = freshBooth.name.trim().toLowerCase();
        const matched = wardVoters.filter((voter) => {
          const familyBooth = voter.family?.pollingBooth?.trim().toLowerCase();
          return familyBooth === targetBoothName;
        });

        setBoothVoters(matched);
      } catch (err) {
        if (!active || axios.isCancel(err)) {
          return;
        }
        const boothErr = parseBoothsError(err);
        const voterErr = parseVotersError(err);
        const message = boothErr.message || voterErr.message;
        const isUnauthorized =
          boothErr.isUnauthorized || voterErr.isUnauthorized;
        setError(message);
        if (isUnauthorized) {
          logout();
          onClose();
        }
      } finally {
        if (active) {
          setBoothLoading(false);
          setLoading(false);
        }
      }
    };

    void loadBoothAndVoters();

    return () => {
      active = false;
      controller.abort();
    };
  }, [booth?.id, refreshTick, logout, onClose]);

  if (!booth) return null;

  const displayBooth = boothDetail ?? booth;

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
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#D9581A] text-white">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2
                  id="booth-voters-title"
                  className="text-base font-extrabold text-[#1C1917]"
                >
                  Voters at {displayBooth.boothCode} (Booth{" "}
                  {displayBooth.boothNumber})
                </h2>
                {boothLoading && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#78716C]">
                    <Loader2 className="h-3 w-3 animate-spin text-[#EC6608]" />
                    <span>Syncing...</span>
                  </span>
                )}
              </div>
              <p className="text-xs text-[#78716C]">
                {displayBooth.name} · Ward {displayBooth.wardNo} —{" "}
                {displayBooth.wardName}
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

        <div className="space-y-4 p-5">
          {/* Booth Metadata */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="flex items-center gap-3 rounded-xl border border-[#F6DFCE] bg-[#FDF4EC] px-4 py-3">
              <Home className="h-4.5 w-4.5 text-[#D9581A]" />
              <div>
                <p className="text-base font-extrabold text-[#1C1917] tabular-nums">
                  {formatIndianNumber(displayBooth.familyCount)}
                </p>
                <p className="text-xs font-medium text-[#78716C]">Families</p>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-xl border border-[#F6DFCE] bg-[#FDF4EC] px-4 py-3">
              <Users className="h-4.5 w-4.5 text-[#D9581A]" />
              <div>
                <p className="text-base font-extrabold text-[#1C1917] tabular-nums">
                  {formatIndianNumber(displayBooth.voterCount)}
                </p>
                <p className="text-xs font-medium text-[#78716C]">
                  Assigned Voters
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-xl border border-[#EAE4DC] bg-[#FAF8F5] px-4 py-3">
              <MapPin className="h-4.5 w-4.5 shrink-0 text-[#D9581A]" />
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-[#1C1917]">
                  {displayBooth.address || "—"}
                </p>
                <p className="truncate text-[11px] text-[#78716C]">
                  {[displayBooth.city, displayBooth.state]
                    .filter(Boolean)
                    .join(", ")}
                  {displayBooth.pincode ? ` - ${displayBooth.pincode}` : ""}
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-bold text-[#1C1917]">Voter list</p>
            <div className="text-xs text-[#78716C]">
              {loading ? (
                <Skeleton className="h-3.5 w-24" />
              ) : (
                `${boothVoters.length} voter records`
              )}
            </div>
          </div>

          {error && (
            <ErrorBanner
              message={error}
              onRetry={() => setRefreshTick((t) => t + 1)}
            />
          )}

          {loading ? (
            <TableCardSkeleton
              rows={4}
              columns={5}
              minWidthClassName="min-w-[640px]"
            />
          ) : boothVoters.length === 0 ? (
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
                      <th className="px-4 py-3 text-right">Voted</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F2ECE5] bg-white">
                    {boothVoters.map((voter) => {
                      const { label, badgeClass, dotClass } =
                        getVoterStatusDisplay(
                          voter.status,
                          voter.colorCode,
                          voterStatusColors
                        );

                      return (
                        <tr key={voter.id}>
                          <td className="px-4 py-3 font-mono text-xs font-semibold whitespace-nowrap text-[#C85014]">
                            {voter.epicNumber}
                          </td>
                          <td className="px-4 py-3 font-semibold text-[#1C1917]">
                            <div>{voter.fullName}</div>
                            {voter.family?.familyCode && (
                              <p className="text-[11px] font-normal text-[#78716C]">
                                {voter.family.familyCode} · House{" "}
                                {voter.family.houseNo}
                              </p>
                            )}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap text-[#57534E]">
                            {voter.age} / {voter.gender}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <span
                              className={cn(
                                "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11.5px] font-semibold",
                                badgeClass
                              )}
                            >
                              <span
                                className={cn("h-2 w-2 rounded-full", dotClass)}
                              />
                              {label}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right whitespace-nowrap">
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
