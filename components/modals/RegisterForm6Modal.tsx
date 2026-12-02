"use client";

import { useState } from "react";
import { UserPlus, X } from "lucide-react";
import { PCMC_WARDS } from "@/lib/data/pcmc-data";
import { useDashboard } from "@/lib/context/DashboardContext";

export function RegisterForm6Modal() {
  const { isForm6Open, closeForm6Modal, addForm6Voter, selectedWardId } =
    useDashboard();

  const [fullName, setFullName] = useState("");
  const [relativeName, setRelativeName] = useState("");
  const [age, setAge] = useState("21");
  const [gender, setGender] = useState<"M" | "F" | "O">("F");
  const [wardId, setWardId] = useState<number>(
    selectedWardId === "all" ? 11 : selectedWardId
  );
  const [mobile, setMobile] = useState("");
  const [address, setAddress] = useState("");

  if (!isForm6Open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !relativeName.trim()) return;

    addForm6Voter({
      fullName,
      relativeName,
      age: Number(age) || 18,
      gender,
      wardId,
      mobile,
      address,
    });

    setFullName("");
    setRelativeName("");
    setAge("21");
    setMobile("");
    setAddress("");
    closeForm6Modal();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-3 backdrop-blur-[2px] sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="form6-modal-title"
    >
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#EAECEF] bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#F1F3F6] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FDF1E8] text-[#C85014]">
              <UserPlus className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2
                id="form6-modal-title"
                className="text-[15px] font-bold text-[#111827]"
              >
                Register Form-6 Entry
              </h2>
              <p className="text-xs text-[#6B7280]">
                New elector enrolment &bull; PCMC Electoral Roll
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={closeForm6Modal}
            className="rounded-lg p-1.5 text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#111827]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-6 py-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#374151]">
                Applicant Full Name *
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Aarav Santosh Kulkarni"
                className="h-10 w-full rounded-xl border border-[#E5E7EB] px-3 text-sm text-[#111827] focus:border-[#D9581A] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#374151]">
                Father / Mother / Spouse Name *
              </label>
              <input
                type="text"
                required
                value={relativeName}
                onChange={(e) => setRelativeName(e.target.value)}
                placeholder="e.g. Santosh Kulkarni"
                className="h-10 w-full rounded-xl border border-[#E5E7EB] px-3 text-sm text-[#111827] focus:border-[#D9581A] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#374151]">
                Age (18+)
              </label>
              <input
                type="number"
                min={18}
                max={120}
                required
                value={age}
                onChange={(e) => setAge(e.target.value)}
                className="h-10 w-full rounded-xl border border-[#E5E7EB] px-3 text-sm text-[#111827] focus:border-[#D9581A] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#374151]">
                Gender
              </label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value as "M" | "F" | "O")}
                className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 text-sm text-[#111827] focus:border-[#D9581A] focus:outline-none"
              >
                <option value="F">Female</option>
                <option value="M">Male</option>
                <option value="O">Other</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#374151]">
                Mobile No.
              </label>
              <input
                type="tel"
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                placeholder="+91 98XXXXXXXX"
                className="h-10 w-full rounded-xl border border-[#E5E7EB] px-3 text-sm text-[#111827] focus:border-[#D9581A] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#374151]">
              PCMC Ward Assignment
            </label>
            <select
              value={wardId}
              onChange={(e) => setWardId(Number(e.target.value))}
              className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 text-sm text-[#111827] focus:border-[#D9581A] focus:outline-none"
            >
              {PCMC_WARDS.map((ward) => (
                <option key={ward.id} value={ward.id}>
                  {ward.code} — {ward.name} ({ward.zone})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#374151]">
              Ordinary Residence Address (PCMC)
            </label>
            <textarea
              rows={2}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Flat / Society / Sector, Pimpri-Chinchwad, Pune 411044"
              className="w-full rounded-xl border border-[#E5E7EB] px-3 py-2 text-sm text-[#111827] focus:border-[#D9581A] focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-[#F1F3F6] pt-4">
            <button
              type="button"
              onClick={closeForm6Modal}
              className="rounded-xl border border-[#E5E7EB] px-4 py-2 text-sm font-semibold text-[#374151] hover:bg-[#F9FAFB]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#C85014] px-4 py-2 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#AE430E]"
            >
              Submit Form-6 Queue
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
