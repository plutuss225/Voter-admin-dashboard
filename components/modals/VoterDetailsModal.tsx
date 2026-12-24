"use client";

import { useEffect, useState } from "react";
import axios from "axios";
import {
  Building2,
  Calendar,
  CheckCircle2,
  Home,
  Loader2,
  MapPin,
  Phone,
  User,
  X,
} from "lucide-react";
import {
  formatStatusOptionLabel,
  getVoterById,
  getVoterStatusDisplay,
  parseVotersError,
  updateVoterStatus,
  updateVoterVoteStatus,
} from "@/lib/api/voters";
import type { WardVoter } from "@/lib/api/wards";
import { useDashboard } from "@/lib/context/DashboardContext";
import { cn } from "@/lib/utils/cn";
import { ErrorBanner } from "@/components/ui/Skeleton";
import {
  getVoterMismatchRecords,
  type VoterMismatchRecord,
} from "@/lib/api/events";

interface VoterDetailsModalProps {
  voter: WardVoter | null;
  onVoterUpdated?: (updated: WardVoter) => void;
  onClose: () => void;
}

function formatDate(value: string | undefined): string {
  if (!value) return "—";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleDateString(undefined, { dateStyle: "medium" });
}

export function VoterDetailsModal({
  voter,
  onVoterUpdated,
  onClose,
}: VoterDetailsModalProps) {
  const { voterStatusColors, showToast, logout } = useDashboard();
  const [voterDetail, setVoterDetail] = useState<WardVoter | null>(null);
  const [loading, setLoading] = useState(false);
  const [updatingVote, setUpdatingVote] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);
  const [activeTab, setActiveTab] = useState<"details" | "mismatch">("details");
  const [mismatchRecords, setMismatchRecords] = useState<VoterMismatchRecord[]>([]);
  const [mismatchLoading, setMismatchLoading] = useState(false);
  const [mismatchError, setMismatchError] = useState<string | null>(null);

  useEffect(() => {
    if (!voter) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [voter, onClose]);

  useEffect(() => {
    if (!voter?.id) return;

    const controller = new AbortController();
    let active = true;

    const loadVoter = async () => {
      await Promise.resolve();
      if (!active) return;

      setLoading(true);
      setError(null);

      try {
        const fresh = await getVoterById(voter.id, controller.signal);
        if (!active) return;
        setVoterDetail(fresh);
      } catch (err) {
        if (!active || axios.isCancel(err)) {
          return;
        }
        const { message, isUnauthorized } = parseVotersError(err);
        setError(message);
        if (isUnauthorized) {
          logout();
          onClose();
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void loadVoter();

    return () => {
      active = false;
      controller.abort();
    };
  }, [voter?.id, refreshTick, logout, onClose]);

  useEffect(() => {
    setActiveTab("details");
    setMismatchRecords([]);
    setMismatchError(null);
  }, [voter?.id]);

  useEffect(() => {
    if (!voter?.id || activeTab !== "mismatch") return;
    let active = true;
    setMismatchLoading(true);
    setMismatchError(null);
    getVoterMismatchRecords(voter.id)
      .then((records) => {
        if (active) setMismatchRecords(records);
      })
      .catch((err) => {
        if (active) {
          setMismatchError(
            err instanceof Error ? err.message : "Failed to load mismatch data"
          );
        }
      })
      .finally(() => {
        if (active) setMismatchLoading(false);
      });
    return () => {
      active = false;
    };
  }, [voter?.id, activeTab]);

  if (!voter) return null;

  const displayVoter = voterDetail ?? voter;

  const handleToggleVoteStatus = async () => {
    setError(null);
    setUpdatingVote(true);

    try {
      const updated = await updateVoterVoteStatus(
        displayVoter.id,
        !displayVoter.hasVoted
      );
      setVoterDetail(updated);
      onVoterUpdated?.(updated);
      showToast(
        `${updated.fullName} marked as ${updated.hasVoted ? "Voted" : "Not Voted"}.`
      );
    } catch (err) {
      const { message, isUnauthorized } = parseVotersError(err);
      setError(message);
      if (isUnauthorized) {
        logout();
        onClose();
      }
    } finally {
      setUpdatingVote(false);
    }
  };

  const handleStatusChange = async (selectedColorCode: string) => {
    const matched = voterStatusColors.find(
      (item) => item.colorCode === selectedColorCode
    );
    const payload = matched
      ? { colorCode: matched.colorCode, status: matched.status }
      : { colorCode: selectedColorCode };

    setError(null);
    setUpdatingStatus(true);

    try {
      const updated = await updateVoterStatus(displayVoter.id, payload);
      setVoterDetail(updated);
      onVoterUpdated?.(updated);
      const nextDisplay = getVoterStatusDisplay(
        updated.status,
        updated.colorCode,
        voterStatusColors
      );
      showToast(`${updated.fullName} status updated to ${nextDisplay.label}.`);
    } catch (err) {
      const { message, isUnauthorized } = parseVotersError(err);
      setError(message);
      if (isUnauthorized) {
        logout();
        onClose();
      }
    } finally {
      setUpdatingStatus(false);
    }
  };
  const { label, badgeClass, dotClass } = getVoterStatusDisplay(
    displayVoter.status,
    displayVoter.colorCode,
    voterStatusColors
  );
  const wardLabel =
    displayVoter.wardNo || displayVoter.family?.wardNo || "—";
  const locationParts = [
    displayVoter.family?.constituency,
    displayVoter.family?.city,
    displayVoter.family?.state,
  ].filter(Boolean);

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
                  {displayVoter.fullName}
                </h2>
                {loading && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#78716C]">
                    <Loader2 className="h-3 w-3 animate-spin text-[#EC6608]" />
                    <span>Syncing...</span>
                  </span>
                )}
              </div>
              <p className="mt-0.5 font-mono text-xs font-semibold text-[#C85014]">
                EPIC: {displayVoter.epicNumber} &bull; Part{" "}
                {displayVoter.partNumber} &bull; Serial #
                {displayVoter.serialNumber}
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

        <div className="flex border-b border-[#EFEAE3] bg-[#FAF7F2]/60 px-5 sm:px-6">
          <button
            type="button"
            onClick={() => setActiveTab("details")}
            className={cn(
              "border-b-2 px-3 py-2.5 text-xs font-bold transition-colors",
              activeTab === "details"
                ? "border-[#EC6608] text-[#EC6608]"
                : "border-transparent text-[#78716C] hover:text-[#1C1917]"
            )}
          >
            Details
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("mismatch")}
            className={cn(
              "border-b-2 px-3 py-2.5 text-xs font-bold transition-colors",
              activeTab === "mismatch"
                ? "border-[#EC6608] text-[#EC6608]"
                : "border-transparent text-[#78716C] hover:text-[#1C1917]"
            )}
          >
            Mismatch Data
          </button>
        </div>

        {activeTab === "mismatch" ? (
          <div className="space-y-3 p-5 sm:p-6">
            {mismatchLoading ? (
              <div className="flex items-center justify-center gap-2 py-8 text-xs text-[#78716C]">
                <Loader2 className="h-4 w-4 animate-spin text-[#EC6608]" />
                Loading mismatch records...
              </div>
            ) : mismatchError ? (
              <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
                {mismatchError}
              </div>
            ) : mismatchRecords.length === 0 ? (
              <div className="rounded-xl border border-[#EFEAE3] bg-[#FAF7F2]/60 px-4 py-8 text-center text-xs text-[#78716C]">
                No mismatch records found for this voter.
              </div>
            ) : (
              <div className="space-y-2.5">
                {mismatchRecords.map((rec) => (
                  <div
                    key={rec.id}
                    className="rounded-xl border border-[#EAE4DC] bg-[#FFFDFB] p-3.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[#1C1917]">
                        {rec.fieldName ?? "Field Mismatch"}
                      </span>
                      <span className="text-[11px] text-[#78716C]">
                        {rec.createdAt ? formatDate(String(rec.createdAt)) : "—"}
                      </span>
                    </div>
                    <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <div className="rounded-lg bg-[#FAF7F2] px-2.5 py-1.5">
                        <span className="block text-[10px] font-bold uppercase text-[#78716C]">
                          Old Value
                        </span>
                        <span className="text-[#44403C]">
                          {rec.oldValue ?? "—"}
                        </span>
                      </div>
                      <div className="rounded-lg bg-[#FDF0E6]/60 px-2.5 py-1.5">
                        <span className="block text-[10px] font-bold uppercase text-[#C85014]">
                          New Value
                        </span>
                        <span className="font-semibold text-[#1C1917]">
                          {rec.newValue ?? "—"}
                        </span>
                      </div>
                    </div>
                    {(rec.remarks || rec.notes || rec.reportedByName) && (
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#57534E]">
                        <span>{rec.remarks ?? rec.notes ?? ""}</span>
                        {rec.reportedByName && (
                          <span className="font-medium">
                            By: {rec.reportedByName}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
        <div className="space-y-4 p-5 sm:p-6">
          {error && (
            <ErrorBanner
              message={error}
              onRetry={() => setRefreshTick((t) => t + 1)}
            />
          )}

          {/* Voting Status Banner */}
          <div
            className={cn(
              "flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3",
              displayVoter.hasVoted
                ? "border-[#C6EED6] bg-[#F1FAF4]"
                : "border-[#EAE4DC] bg-[#FAF8F5]"
            )}
          >
            <div className="flex items-center gap-2.5">
              <CheckCircle2
                className={cn(
                  "h-5 w-5",
                  displayVoter.hasVoted ? "text-[#16A34A]" : "text-[#78716C]"
                )}
              />
              <div>
                <p
                  className={cn(
                    "text-xs font-bold",
                    displayVoter.hasVoted ? "text-[#15803D]" : "text-[#1C1917]"
                  )}
                >
                  {displayVoter.hasVoted
                    ? "Vote Cast (Has Voted)"
                    : "Vote Pending"}
                </p>
                <p className="text-[11px] text-[#57534E]">
                  {displayVoter.relationshipToHead
                    ? `Relationship to Head: ${displayVoter.relationshipToHead}`
                    : "Registered Elector"}
                  {displayVoter.partyCode
                    ? ` • ${displayVoter.partyCode}`
                    : ""}
                </p>
              </div>
            </div>

            <button
              type="button"
              disabled={updatingVote || loading}
              onClick={() => void handleToggleVoteStatus()}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-60",
                displayVoter.hasVoted
                  ? "border border-[#E6DFD6] bg-white text-[#57534E] hover:bg-[#FAF8F5]"
                  : "bg-[#EC6608] text-white hover:bg-[#D45516]"
              )}
            >
              {updatingVote && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>
                {updatingVote
                  ? "Updating..."
                  : displayVoter.hasVoted
                    ? "Mark as Not Voted"
                    : "Mark as Voted"}
              </span>
            </button>
          </div>

          {/* Elector Info Grid */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-[#EFEAE3] bg-[#FAF8F5] p-3.5">
              <p className="text-[11px] font-bold text-[#78716C] uppercase">
                Relative ({displayVoter.relationType || "Guardian"})
              </p>
              <p className="mt-1 text-sm font-bold text-[#1C1917]">
                {displayVoter.relativeName || "—"}
              </p>
              <p className="mt-0.5 text-xs text-[#78716C]">
                Age {displayVoter.age} yrs &bull; {displayVoter.gender}
                {displayVoter.dateOfBirth
                  ? ` • DOB ${formatDate(displayVoter.dateOfBirth)}`
                  : ""}
              </p>
            </div>

            <div className="rounded-xl border border-[#EFEAE3] bg-[#FAF8F5] p-3.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-bold text-[#78716C] uppercase">
                  Voter Category (Status)
                </p>
                {updatingStatus && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#EC6608]" />
                )}
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-bold",
                    badgeClass
                  )}
                >
                  <span className={cn("h-2 w-2 rounded-full", dotClass)} />
                  {label}
                </span>

                {voterStatusColors.length > 0 && (
                  <select
                    aria-label="Update voter status"
                    disabled={updatingStatus || loading}
                    value={displayVoter.colorCode || ""}
                    onChange={(e) => void handleStatusChange(e.target.value)}
                    className="h-7 rounded-lg border border-[#E6DFD6] bg-white px-2 text-[11.5px] font-semibold text-[#1C1917] focus:border-[#EC6608] focus:outline-none disabled:opacity-60"
                  >
                    {voterStatusColors.map((item) => (
                      <option key={item.colorCode} value={item.colorCode}>
                        {formatStatusOptionLabel(item)}
                      </option>
                    ))}
                  </select>
                )}
              </div>
              {displayVoter.mobile && (
                <p className="mt-1.5 flex items-center gap-1 text-xs text-[#57534E]">
                  <Phone className="h-3 w-3 text-[#EC6608]" />
                  <span>{displayVoter.mobile}</span>
                </p>
              )}
            </div>

            <div className="rounded-xl border border-[#EFEAE3] bg-[#FAF8F5] p-3.5">
              <p className="flex items-center gap-1 text-[11px] font-bold text-[#78716C] uppercase">
                <Home className="h-3.5 w-3.5 text-[#EC6608]" />
                Family Details
              </p>
              <p className="mt-1 text-sm font-bold text-[#1C1917]">
                {displayVoter.family?.familyCode ||
                  `Family #${displayVoter.familyId}`}
                {typeof displayVoter.family?.memberCount === "number"
                  ? ` (${displayVoter.family.memberCount} members)`
                  : ""}
              </p>
              <p className="mt-0.5 text-xs text-[#78716C]">
                {displayVoter.family?.headName
                  ? `Head: ${displayVoter.family.headName}`
                  : "—"}
                {displayVoter.family?.houseNo
                  ? ` • House ${displayVoter.family.houseNo}`
                  : ""}
              </p>
              {displayVoter.family?.addressLine && (
                <p className="mt-0.5 text-[11px] text-[#78716C]">
                  {displayVoter.family.addressLine}
                </p>
              )}
            </div>

            <div className="rounded-xl border border-[#EFEAE3] bg-[#FAF8F5] p-3.5">
              <p className="flex items-center gap-1 text-[11px] font-bold text-[#78716C] uppercase">
                <Building2 className="h-3.5 w-3.5 text-[#EC6608]" />
                Ward &amp; Polling Booth
              </p>
              <p className="mt-1 text-sm font-bold text-[#1C1917]">
                Ward {wardLabel}
              </p>
              <p className="mt-0.5 text-xs text-[#57534E]">
                {displayVoter.family?.pollingBooth || "—"}
              </p>
              {locationParts.length > 0 && (
                <p className="mt-0.5 flex items-center gap-1 text-[11px] text-[#78716C]">
                  <MapPin className="h-3 w-3 shrink-0 text-[#EC6608]" />
                  <span>
                    {locationParts.join(", ")}
                    {displayVoter.family?.pincode
                      ? ` - ${displayVoter.family.pincode}`
                      : ""}
                  </span>
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs text-[#78716C]">
            <Calendar className="h-3.5 w-3.5" />
            <span>Registered: {formatDate(displayVoter.createdAt)}</span>
          </div>
        </div>
        )}

        {/* Footer */}
        <div className="flex justify-end border-t border-[#EFEAE3] px-5 py-3.5 sm:px-6">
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
