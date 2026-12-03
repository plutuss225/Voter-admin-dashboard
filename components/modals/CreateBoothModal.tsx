"use client";

import { useEffect, useState } from "react";
import { Building2, Loader2, X } from "lucide-react";
import {
  createBooth,
  parseBoothsError,
  patchBooth,
  updateBooth,
  type ApiBooth,
  type CreateBoothPayload,
  type PatchBoothPayload,
} from "@/lib/api/booths";
import type { ApiWard } from "@/lib/api/wards";
import { useDashboard } from "@/lib/context/DashboardContext";

interface CreateBoothModalProps {
  open: boolean;
  booth?: ApiBooth | null;
  wards: ApiWard[];
  defaultWardNo?: string;
  onCreated: (booth: ApiBooth) => void;
  onClose: () => void;
}

export function CreateBoothModal({
  open,
  booth = null,
  wards,
  defaultWardNo,
  onCreated,
  onClose,
}: CreateBoothModalProps) {
  const { showToast, logout } = useDashboard();
  const isEditing = Boolean(booth);

  const initialWard =
    wards.find((w) => w.wardNo === (booth?.wardNo ?? defaultWardNo)) ??
    wards[0] ??
    null;

  const [selectedWardNo, setSelectedWardNo] = useState(
    booth?.wardNo ?? initialWard?.wardNo ?? ""
  );
  const [boothCode, setBoothCode] = useState(booth?.boothCode ?? "");
  const [boothNumber, setBoothNumber] = useState(booth?.boothNumber ?? "");
  const [name, setName] = useState(booth?.name ?? "");
  const [address, setAddress] = useState(booth?.address ?? "");
  const [city, setCity] = useState(booth?.city ?? initialWard?.city ?? "");
  const [state, setState] = useState(booth?.state ?? initialWard?.state ?? "");
  const [pincode, setPincode] = useState(
    booth?.pincode ?? initialWard?.pincode ?? ""
  );
  const [isActive, setIsActive] = useState(booth?.isActive ?? true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !submitting) onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, submitting, onClose]);

  if (!open) return null;

  const handleWardChange = (wardNo: string) => {
    setSelectedWardNo(wardNo);
    const ward = wards.find((w) => w.wardNo === wardNo);
    if (ward) {
      setCity(ward.city || "");
      setState(ward.state || "");
      setPincode(ward.pincode || "");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!selectedWardNo.trim()) {
      setError("Please select or enter a ward.");
      return;
    }

    if (!boothNumber.trim() || !name.trim()) {
      setError("Please enter both the booth number and booth name.");
      return;
    }

    const matchedWard = wards.find((w) => w.wardNo === selectedWardNo.trim());

    setSubmitting(true);
    try {
      const payload: CreateBoothPayload = {
        wardId: matchedWard?.id ?? booth?.wardId,
        wardNo: selectedWardNo.trim(),
        boothCode,
        boothNumber,
        name,
        address,
        city,
        state,
        pincode,
        isActive,
      };

      let saved: ApiBooth;
      if (booth) {
        const patch: PatchBoothPayload = {};
        if (selectedWardNo.trim() !== (booth.wardNo ?? "")) {
          patch.wardNo = selectedWardNo.trim();
          if (matchedWard?.id) patch.wardId = matchedWard.id;
        }
        if (boothCode.trim() !== (booth.boothCode ?? "")) {
          patch.boothCode = boothCode.trim();
        }
        if (boothNumber.trim() !== (booth.boothNumber ?? "")) {
          patch.boothNumber = boothNumber.trim();
        }
        if (name.trim() !== (booth.name ?? "")) {
          patch.name = name.trim();
        }
        if (address.trim() !== (booth.address ?? "")) {
          patch.address = address.trim();
        }
        if (city.trim() !== (booth.city ?? "")) {
          patch.city = city.trim();
        }
        if (state.trim() !== (booth.state ?? "")) {
          patch.state = state.trim();
        }
        if (pincode.trim() !== (booth.pincode ?? "")) {
          patch.pincode = pincode.trim();
        }
        if (isActive !== booth.isActive) {
          patch.isActive = isActive;
        }

        const changedCount = Object.keys(patch).length;
        saved =
          changedCount > 0 && changedCount < 8
            ? await patchBooth(booth.id, patch)
            : await updateBooth(booth.id, payload);
      } else {
        saved = await createBooth(payload);
      }

      showToast(
        `${isEditing ? "Updated" : "Created"} polling booth ${saved.boothCode || saved.name}.`
      );
      onCreated(saved);
      onClose();
    } catch (err) {
      const { message, isUnauthorized } = parseBoothsError(err);
      setError(message);
      if (isUnauthorized) {
        logout();
        onClose();
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/45 p-3 backdrop-blur-[2px] sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-booth-title"
      onClick={() => {
        if (!submitting) onClose();
      }}
    >
      <div
        className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#EAE4DC] bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-[#EFEAE3] bg-gradient-to-r from-[#FFFDFB] via-[#FEF7F0] to-[#FCEFE4] px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EC6608] text-white">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="create-booth-title"
                className="text-base font-extrabold text-[#1C1917]"
              >
                {isEditing ? "Edit Polling Booth" : "Add Polling Booth"}
              </h2>
              <p className="text-xs text-[#78716C]">
                {isEditing
                  ? "Update polling booth details and status"
                  : "Create a new polling booth under a ward"}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            aria-label="Close create booth dialog"
            className="rounded-lg p-1.5 text-[#78716C] hover:bg-white/70 hover:text-[#1C1917] disabled:opacity-50"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-5 py-5 sm:px-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label
                htmlFor="booth-ward"
                className="mb-1.5 block text-xs font-semibold text-[#57534E]"
              >
                Ward *
              </label>
              {wards.length > 0 ? (
                <select
                  id="booth-ward"
                  required
                  disabled={submitting}
                  value={selectedWardNo}
                  onChange={(e) => handleWardChange(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[#E6DFD6] bg-white px-3 text-sm text-[#1C1917] focus:border-[#EC6608] focus:outline-none disabled:bg-[#FAF8F5]"
                >
                  <option value="">Select a ward</option>
                  {wards.map((ward) => (
                    <option key={ward.id} value={ward.wardNo}>
                      Ward {ward.wardNo} — {ward.wardName}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  id="booth-ward"
                  type="text"
                  required
                  disabled={submitting}
                  value={selectedWardNo}
                  onChange={(e) => setSelectedWardNo(e.target.value)}
                  placeholder="e.g. 24"
                  className="h-10 w-full rounded-xl border border-[#E6DFD6] bg-white px-3 text-sm text-[#1C1917] focus:border-[#EC6608] focus:outline-none disabled:bg-[#FAF8F5]"
                />
              )}
            </div>

            <div>
              <label
                htmlFor="booth-code"
                className="mb-1.5 block text-xs font-semibold text-[#57534E]"
              >
                Booth Code
              </label>
              <input
                id="booth-code"
                type="text"
                disabled={submitting}
                value={boothCode}
                onChange={(e) => setBoothCode(e.target.value)}
                placeholder="e.g. BTH-DL-01-W24-1"
                className="h-10 w-full rounded-xl border border-[#E6DFD6] bg-white px-3 text-sm text-[#1C1917] placeholder-[#9CA3AF] focus:border-[#EC6608] focus:outline-none disabled:bg-[#FAF8F5]"
              />
            </div>

            <div>
              <label
                htmlFor="booth-number"
                className="mb-1.5 block text-xs font-semibold text-[#57534E]"
              >
                Booth Number *
              </label>
              <input
                id="booth-number"
                type="text"
                required
                disabled={submitting}
                value={boothNumber}
                onChange={(e) => setBoothNumber(e.target.value)}
                placeholder="e.g. 1"
                className="h-10 w-full rounded-xl border border-[#E6DFD6] bg-white px-3 text-sm text-[#1C1917] placeholder-[#9CA3AF] focus:border-[#EC6608] focus:outline-none disabled:bg-[#FAF8F5]"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="booth-name"
                className="mb-1.5 block text-xs font-semibold text-[#57534E]"
              >
                Polling Station Name *
              </label>
              <input
                id="booth-name"
                type="text"
                required
                disabled={submitting}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Govt. Boys Senior Secondary School, Ward 24 (Booth 1)"
                className="h-10 w-full rounded-xl border border-[#E6DFD6] bg-white px-3 text-sm text-[#1C1917] placeholder-[#9CA3AF] focus:border-[#EC6608] focus:outline-none disabled:bg-[#FAF8F5]"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="booth-address"
                className="mb-1.5 block text-xs font-semibold text-[#57534E]"
              >
                Address
              </label>
              <input
                id="booth-address"
                type="text"
                disabled={submitting}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="e.g. Street No. 4, Shastri Nagar"
                className="h-10 w-full rounded-xl border border-[#E6DFD6] bg-white px-3 text-sm text-[#1C1917] placeholder-[#9CA3AF] focus:border-[#EC6608] focus:outline-none disabled:bg-[#FAF8F5]"
              />
            </div>

            <div>
              <label
                htmlFor="booth-city"
                className="mb-1.5 block text-xs font-semibold text-[#57534E]"
              >
                City
              </label>
              <input
                id="booth-city"
                type="text"
                disabled={submitting}
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g. New Delhi"
                className="h-10 w-full rounded-xl border border-[#E6DFD6] bg-white px-3 text-sm text-[#1C1917] placeholder-[#9CA3AF] focus:border-[#EC6608] focus:outline-none disabled:bg-[#FAF8F5]"
              />
            </div>

            <div>
              <label
                htmlFor="booth-state"
                className="mb-1.5 block text-xs font-semibold text-[#57534E]"
              >
                State
              </label>
              <input
                id="booth-state"
                type="text"
                disabled={submitting}
                value={state}
                onChange={(e) => setState(e.target.value)}
                placeholder="e.g. Delhi"
                className="h-10 w-full rounded-xl border border-[#E6DFD6] bg-white px-3 text-sm text-[#1C1917] placeholder-[#9CA3AF] focus:border-[#EC6608] focus:outline-none disabled:bg-[#FAF8F5]"
              />
            </div>

            <div>
              <label
                htmlFor="booth-pincode"
                className="mb-1.5 block text-xs font-semibold text-[#57534E]"
              >
                Pincode
              </label>
              <input
                id="booth-pincode"
                type="text"
                disabled={submitting}
                value={pincode}
                onChange={(e) => setPincode(e.target.value)}
                placeholder="e.g. 110092"
                className="h-10 w-full rounded-xl border border-[#E6DFD6] bg-white px-3 text-sm text-[#1C1917] placeholder-[#9CA3AF] focus:border-[#EC6608] focus:outline-none disabled:bg-[#FAF8F5]"
              />
            </div>

            <div className="flex items-end pb-2">
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#1C1917]">
                <input
                  type="checkbox"
                  disabled={submitting}
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="h-4 w-4 rounded border-[#D1D5DB] accent-[#EC6608]"
                />
                <span>Active Polling Booth</span>
              </label>
            </div>
          </div>

          {error && (
            <p className="rounded-xl border border-[#F9CBD1] bg-[#FCE8EA] px-3.5 py-2.5 text-xs font-medium text-[#BE123C]">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 border-t border-[#EFEAE3] pt-4">
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="rounded-xl border border-[#E6DFD6] bg-white px-4 py-2 text-xs font-bold text-[#57534E] hover:bg-[#FAF8F5] disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#EC6608] px-4 py-2 text-xs font-bold text-white shadow-xs transition-colors hover:bg-[#D45516] disabled:cursor-not-allowed disabled:opacity-65"
            >
              {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>
                {submitting
                  ? isEditing
                    ? "Saving..."
                    : "Creating..."
                  : isEditing
                    ? "Save Changes"
                    : "Create Booth"}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
