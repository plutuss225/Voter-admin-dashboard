"use client";

import { useEffect, useState } from "react";
import axios from "axios";
import { Loader2, UserPlus, X } from "lucide-react";
import {
  DEFAULT_STAFF_ROLE_OPTIONS,
  getStaffRoles,
  parseFieldExecutivesError,
  signupFieldExecutive,
  type FieldExecutive,
  type StaffRole,
  type StaffRoleOption,
} from "@/lib/api/field-executives";
import { useDashboard } from "@/lib/context/DashboardContext";

interface CreateExecutiveModalProps {
  open: boolean;
  onCreated: (executive: FieldExecutive) => void;
  onClose: () => void;
}

export function CreateExecutiveModal({
  open,
  onCreated,
  onClose,
}: CreateExecutiveModalProps) {
  const { authSession, showToast, logout } = useDashboard();
  const scopedPartyCode = authSession?.admin?.partyCode?.trim() ?? "";

  const [roleOptions, setRoleOptions] = useState<StaffRoleOption[]>(
    DEFAULT_STAFF_ROLE_OPTIONS
  );
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [partyCode, setPartyCode] = useState(scopedPartyCode);
  const [role, setRole] = useState<StaffRole>("field_executive");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;

    const controller = new AbortController();
    void getStaffRoles(controller.signal)
      .then((roles) => {
        setRoleOptions(roles);
      })
      .catch(() => {
        setRoleOptions(DEFAULT_STAFF_ROLE_OPTIONS);
      });

    return () => {
      controller.abort();
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !submitting) onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, submitting, onClose]);

  if (!open) return null;

  const effectivePartyCode = scopedPartyCode || partyCode;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError("Executive name is required.");
      return;
    }
    if (!phone.trim()) {
      setError("Phone number is required.");
      return;
    }
    if (!email.trim()) {
      setError("Email address is required.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }
    if (!effectivePartyCode.trim()) {
      setError("Party code is required.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await signupFieldExecutive({
        name,
        phone,
        email,
        password,
        partyCode: effectivePartyCode,
        role,
      });
      showToast(`Registered ${res.fieldExecutive.name} (${role})`);
      onCreated(res.fieldExecutive);
      onClose();
    } catch (err) {
      if (axios.isCancel(err)) return;
      const { message, isUnauthorized } = parseFieldExecutivesError(err);
      setError(message);
      if (isUnauthorized) {
        logout();
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
      onClick={() => {
        if (!submitting) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-executive-modal-title"
        className="w-full max-w-lg overflow-hidden rounded-2xl border border-[#EAE4DC] bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#EFEAE3] bg-[#FCF8F4] px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FDF0E6] text-[#D9581A]">
              <UserPlus className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="create-executive-modal-title"
                className="text-base font-extrabold text-[#1C1917]"
              >
                Register Staff Executive
              </h2>
              <p className="text-xs text-[#78716C]">
                Create an executive account and assign their staff role.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-[#78716C] transition-colors hover:bg-[#F3ECE4] hover:text-[#1C1917] disabled:opacity-40"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          {error && (
            <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-xs font-medium text-[#B91C1C]">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label
                htmlFor="exec-role"
                className="mb-1 block text-xs font-bold text-[#44403C]"
              >
                Role
              </label>
              <select
                id="exec-role"
                value={role}
                onChange={(e) => setRole(e.target.value as StaffRole)}
                className="h-10 w-full rounded-xl border border-[#E6DFD6] bg-white px-3 text-[13px] font-medium text-[#1C1917] focus:border-[#D9581A] focus:outline-none"
              >
                {roleOptions.map((option) => (
                  <option key={option.role} value={option.role}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="exec-name"
                className="mb-1 block text-xs font-bold text-[#44403C]"
              >
                Full Name
              </label>
              <input
                id="exec-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Amit Verma"
                className="h-10 w-full rounded-xl border border-[#E6DFD6] bg-white px-3 text-[13px] text-[#1C1917] placeholder-[#8C837A] focus:border-[#D9581A] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="exec-phone"
                className="mb-1 block text-xs font-bold text-[#44403C]"
              >
                Phone Number
              </label>
              <input
                id="exec-phone"
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="e.g. 9811234567"
                className="h-10 w-full rounded-xl border border-[#E6DFD6] bg-white px-3 text-[13px] text-[#1C1917] placeholder-[#8C837A] focus:border-[#D9581A] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="exec-party-code"
                className="mb-1 block text-xs font-bold text-[#44403C]"
              >
                Party Code
              </label>
              <input
                id="exec-party-code"
                type="text"
                required
                disabled={Boolean(scopedPartyCode)}
                value={effectivePartyCode}
                onChange={(e) => setPartyCode(e.target.value)}
                placeholder="e.g. PTY-DL-01"
                className="h-10 w-full rounded-xl border border-[#E6DFD6] bg-white px-3 text-[13px] text-[#1C1917] placeholder-[#8C837A] focus:border-[#D9581A] focus:outline-none disabled:bg-[#FAF8F5] disabled:text-[#78716C]"
              />
            </div>

            <div>
              <label
                htmlFor="exec-email"
                className="mb-1 block text-xs font-bold text-[#44403C]"
              >
                Email Address
              </label>
              <input
                id="exec-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="e.g. staff@voterapp.com"
                className="h-10 w-full rounded-xl border border-[#E6DFD6] bg-white px-3 text-[13px] text-[#1C1917] placeholder-[#8C837A] focus:border-[#D9581A] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="exec-password"
                className="mb-1 block text-xs font-bold text-[#44403C]"
              >
                Password
              </label>
              <input
                id="exec-password"
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min 8 characters"
                className="h-10 w-full rounded-xl border border-[#E6DFD6] bg-white px-3 text-[13px] text-[#1C1917] placeholder-[#8C837A] focus:border-[#D9581A] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-[#EFEAE3] pt-4">
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="h-9.5 rounded-xl border border-[#E6DFD6] bg-white px-4 text-xs font-bold text-[#57534E] transition-colors hover:bg-[#FAF8F5] disabled:opacity-40"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex h-9.5 items-center gap-2 rounded-xl bg-[#EC6608] px-4 text-xs font-bold text-white shadow-2xs transition-colors hover:bg-[#D9581A] disabled:opacity-50"
            >
              {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>{submitting ? "Registering..." : "Register Executive"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
