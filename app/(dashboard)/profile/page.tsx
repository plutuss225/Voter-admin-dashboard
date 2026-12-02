"use client";

import { useState } from "react";
import {
  Briefcase,
  Building2,
  Camera,
  Check,
  CheckCircle2,
  Mail,
  MapPin,
  Pencil,
  Server,
  ShieldCheck,
  User,
  UserCog,
  X,
} from "lucide-react";
import { Card } from "@/components/ui/Card";
import { createClient } from "@/lib/supabase/client";
import { useDashboard } from "@/lib/context/DashboardContext";

export default function ProfilePage() {
  const { authProfile, showToast } = useDashboard();

  const initialName = authProfile.email
    ? authProfile.displayName
    : "Admin";
  const initialEmail = authProfile.email ?? "admin@gmail.com";

  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [fullName, setFullName] = useState(initialName);
  const [designation, setDesignation] = useState("ERO");
  const [assignedZone, setAssignedZone] = useState("Zone B");

  const displayFullName = isEditing
    ? fullName
    : fullName || initialName;
  const avatarLetter =
    displayFullName.trim().charAt(0).toUpperCase() || "A";

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const supabase = createClient();
      await supabase.auth.updateUser({
        data: {
          full_name: fullName.trim() || "Admin",
          role: `${designation.trim() || "ERO"} • ${assignedZone}`,
        },
      });
      showToast("Admin profile updated.");
      setIsEditing(false);
    } catch {
      showToast("Saved profile changes locally.");
      setIsEditing(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card className="p-5 sm:p-6">
        {/* Top Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#EC6608] text-white shadow-xs">
              <User className="h-5.5 w-5.5" />
            </div>
            <div>
              <h1 className="text-lg font-extrabold tracking-tight text-[#1C1917] sm:text-xl">
                Admin Profile
              </h1>
              <p className="text-[13px] text-[#78716C]">
                Manage your account information
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E6F7ED] px-3 py-1 text-xs font-bold text-[#15803D]">
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>Active</span>
          </span>
        </div>

        {/* Warm Peach Identity Banner */}
        <div className="mt-5 flex flex-col justify-between gap-4 rounded-2xl border border-[#F6DFCE] bg-gradient-to-r from-[#FDF4EC] to-[#FCECE0] p-5 sm:flex-row sm:items-center sm:p-6">
          <div className="flex items-center gap-4 sm:gap-5">
            <div className="relative flex h-18 w-18 shrink-0 items-center justify-center rounded-full bg-[#EC6608] text-2xl font-extrabold text-white shadow-sm sm:h-20 sm:w-20 sm:text-3xl">
              {avatarLetter}
              <button
                type="button"
                onClick={() =>
                  showToast("Profile photo sync uses official ERO avatar.")
                }
                aria-label="Update profile photo"
                className="absolute right-0 bottom-0 flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-[#374151] text-white transition-colors hover:bg-[#1F2937]"
              >
                <Camera className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="min-w-0">
              <h2 className="truncate text-xl font-extrabold text-[#1C1917]">
                {displayFullName}
              </h2>
              <p className="text-[13.5px] font-medium text-[#57534E]">
                Electoral Registration Officer
              </p>
              <p className="mt-1 flex items-center gap-1.5 text-[13px] font-medium text-[#D9581A]">
                <Mail className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{initialEmail}</span>
              </p>
            </div>
          </div>

          {!isEditing && (
            <button
              type="button"
              onClick={() => setIsEditing(true)}
              className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl border border-[#F0CEB3] bg-white px-4 text-[13px] font-bold text-[#D9581A] shadow-2xs transition-colors hover:bg-[#FDF4EC]"
            >
              <Pencil className="h-3.5 w-3.5" />
              <span>Edit Profile</span>
            </button>
          )}
        </div>

        {/* Personal Information */}
        <form onSubmit={handleSave} className="mt-6">
          <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="flex h-6 w-6 items-center justify-center rounded-md bg-[#FDF0E6] text-[#D9581A]">
                <UserCog className="h-4 w-4" />
              </div>
              <h3 className="text-[14.5px] font-bold text-[#1C1917]">
                Personal Information
              </h3>
            </div>

            {isEditing && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#E6DFD6] bg-white px-3 py-1.5 text-xs font-semibold text-[#57534E] hover:bg-[#FAF8F5]"
                >
                  <X className="h-3.5 w-3.5" />
                  <span>Cancel</span>
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#EC6608] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#D45516] disabled:opacity-60"
                >
                  <Check className="h-3.5 w-3.5" />
                  <span>{saving ? "Saving..." : "Save Changes"}</span>
                </button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
            {/* Full Name */}
            <div className="flex items-center gap-3.5 rounded-xl border border-[#EFEAE3] bg-[#FCFBF9] px-4 py-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#FDECE0] text-[#D9581A]">
                <User className="h-4.5 w-4.5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[11.5px] font-medium text-[#78716C]">
                  Full Name
                </p>
                {isEditing ? (
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="mt-0.5 h-8 w-full rounded-lg border border-[#E6DFD6] bg-white px-2.5 text-sm font-bold text-[#1C1917] focus:border-[#D9581A] focus:outline-none"
                  />
                ) : (
                  <p className="truncate text-sm font-bold text-[#1C1917]">
                    {displayFullName}
                  </p>
                )}
              </div>
            </div>

            {/* Designation */}
            <div className="flex items-center gap-3.5 rounded-xl border border-[#EFEAE3] bg-[#FCFBF9] px-4 py-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#FDECE0] text-[#D9581A]">
                <Briefcase className="h-4.5 w-4.5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[11.5px] font-medium text-[#78716C]">
                  Designation
                </p>
                {isEditing ? (
                  <input
                    type="text"
                    value={designation}
                    onChange={(e) => setDesignation(e.target.value)}
                    className="mt-0.5 h-8 w-full rounded-lg border border-[#E6DFD6] bg-white px-2.5 text-sm font-bold text-[#1C1917] focus:border-[#D9581A] focus:outline-none"
                  />
                ) : (
                  <p className="truncate text-sm font-bold text-[#1C1917]">
                    {designation}
                  </p>
                )}
              </div>
            </div>

            {/* Email Address */}
            <div className="flex items-center gap-3.5 rounded-xl border border-[#EFEAE3] bg-[#FCFBF9] px-4 py-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#FDECE0] text-[#D9581A]">
                <Mail className="h-4.5 w-4.5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[11.5px] font-medium text-[#78716C]">
                  Email Address
                </p>
                <p className="truncate text-sm font-bold text-[#1C1917]">
                  {initialEmail}
                </p>
              </div>
            </div>

            {/* Assigned Zone */}
            <div className="flex items-center gap-3.5 rounded-xl border border-[#EFEAE3] bg-[#FCFBF9] px-4 py-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#FDECE0] text-[#D9581A]">
                <MapPin className="h-4.5 w-4.5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[11.5px] font-medium text-[#78716C]">
                  Assigned Zone
                </p>
                {isEditing ? (
                  <select
                    value={assignedZone}
                    onChange={(e) => setAssignedZone(e.target.value)}
                    className="mt-0.5 h-8 w-full rounded-lg border border-[#E6DFD6] bg-white px-2 text-sm font-bold text-[#1C1917] focus:border-[#D9581A] focus:outline-none"
                  >
                    <option value="Zone A">Zone A</option>
                    <option value="Zone B">Zone B</option>
                    <option value="Zone C">Zone C</option>
                    <option value="Zone D">Zone D</option>
                  </select>
                ) : (
                  <p className="truncate text-sm font-bold text-[#1C1917]">
                    {assignedZone}
                  </p>
                )}
              </div>
            </div>

            {/* ERO Node */}
            <div className="flex items-center gap-3.5 rounded-xl border border-[#EFEAE3] bg-[#FCFBF9] px-4 py-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#FDECE0] text-[#D9581A]">
                <Server className="h-4.5 w-4.5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[11.5px] font-medium text-[#78716C]">
                  ERO Node
                </p>
                <p className="truncate text-sm font-bold text-[#1C1917]">
                  PCMC-MH19
                </p>
              </div>
            </div>

            {/* Organization */}
            <div className="flex items-center gap-3.5 rounded-xl border border-[#EFEAE3] bg-[#FCFBF9] px-4 py-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#FDECE0] text-[#D9581A]">
                <Building2 className="h-4.5 w-4.5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[11.5px] font-medium text-[#78716C]">
                  Organization
                </p>
                <p className="truncate text-sm font-bold text-[#1C1917]">
                  PCMC
                </p>
              </div>
            </div>
          </div>
        </form>

        {/* Bottom Account Status Bar */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#EFEAE3] bg-[#FAF8F5] px-4 py-3.5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#FDECE0] text-[#D9581A]">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-[#1C1917]">
                Account Status
              </p>
              <p className="text-xs text-[#78716C]">
                Your account is active and secure.
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E6F7ED] px-3 py-1 text-xs font-bold text-[#15803D]">
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>Active</span>
          </span>
        </div>
      </Card>
    </div>
  );
}
