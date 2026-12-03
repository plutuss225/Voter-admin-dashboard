"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Briefcase,
  Building2,
  Calendar,
  Camera,
  Check,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  Pencil,
  ShieldCheck,
  User,
  UserCog,
  X,
} from "lucide-react";
import { Card } from "@/components/ui/Card";
import { ErrorBanner, Skeleton } from "@/components/ui/Skeleton";
import {
  changeAdminPassword,
  parseChangePasswordError,
} from "@/lib/api/auth";
import { useDashboard } from "@/lib/context/DashboardContext";

function formatTimestamp(value: string | null | undefined): string {
  if (!value) {
    return "—";
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export default function ProfilePage() {
  const router = useRouter();
  const {
    authSession,
    authProfile,
    profileLoading,
    profileError,
    refreshAdminProfile,
    showToast,
    updateAuthProfile,
    logout,
  } = useDashboard();

  const admin = authSession?.admin ?? null;
  const liveName = admin?.name?.trim() || authProfile.displayName || "";
  const liveRole = admin?.role?.trim() || "";
  const liveEmail = admin?.email?.trim() || authProfile.email || "";
  const livePartyName =
    admin?.partyName?.trim() || authProfile.partyName || "";

  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [fullName, setFullName] = useState("");
  const [designation, setDesignation] = useState("");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);

  const isProfileSkeleton = profileLoading && !admin;
  const displayFullName = isEditing
    ? fullName
    : liveName || "—";
  const displayRole = isEditing
    ? designation
    : liveRole || "—";
  const displayEmail = liveEmail || "—";
  const displayPartyName = livePartyName || "—";
  const displayLastLogin = formatTimestamp(admin?.lastLoginAt);
  const displayCreatedAt = formatTimestamp(admin?.createdAt);
  const isAccountActive = admin?.isActive ?? true;
  const avatarLetter =
    (liveName || liveEmail).trim().charAt(0).toUpperCase() || "A";

  const handleStartEdit = () => {
    setFullName(liveName);
    setDesignation(liveRole);
    setIsEditing(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    updateAuthProfile({
      displayName: fullName.trim() || liveName,
      roleLabel: designation.trim() || liveRole,
    });
    showToast("Admin profile updated.");
    setIsEditing(false);
    setSaving(false);
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    setPasswordSuccess(null);

    if (!currentPassword.trim() || !newPassword.trim()) {
      setPasswordError("Please enter both your current password and new password.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError("New password and confirmation do not match.");
      return;
    }

    setChangingPassword(true);
    try {
      const response = await changeAdminPassword({
        currentPassword,
        newPassword,
      });
      const successMessage =
        response.message?.trim() || "Password updated successfully.";
      setPasswordSuccess(successMessage);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      showToast(successMessage);
    } catch (err) {
      const { message, isUnauthorized } = parseChangePasswordError(err);
      setPasswordError(message);
      if (isUnauthorized) {
        logout();
        router.replace("/login");
      }
    } finally {
      setChangingPassword(false);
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

          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
              isAccountActive
                ? "bg-[#E6F7ED] text-[#15803D]"
                : "bg-[#FCE8EA] text-[#BE123C]"
            }`}
          >
            {profileLoading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <CheckCircle2 className="h-3.5 w-3.5" />
            )}
            <span>
              {profileLoading
                ? "Syncing..."
                : isAccountActive
                  ? "Active"
                  : "Disabled"}
            </span>
          </span>
        </div>

        {profileError && (
          <ErrorBanner
            message={profileError}
            onRetry={() => void refreshAdminProfile()}
            className="mt-4"
          />
        )}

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
              {isProfileSkeleton ? (
                <div className="space-y-2">
                  <Skeleton tone="peach" className="h-6 w-44" />
                  <Skeleton tone="peach" className="h-4 w-56" />
                  <Skeleton tone="peach" className="h-3.5 w-40" />
                </div>
              ) : (
                <>
                  <h2 className="truncate text-xl font-extrabold text-[#1C1917]">
                    {displayFullName}
                  </h2>
                  <p className="text-[13.5px] font-medium text-[#57534E]">
                    {livePartyName
                      ? `${displayRole} • ${livePartyName}`
                      : displayRole}
                  </p>
                  <p className="mt-1 flex items-center gap-1.5 text-[13px] font-medium text-[#D9581A]">
                    <Mail className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{displayEmail}</span>
                  </p>
                </>
              )}
            </div>
          </div>

          {!isEditing && (
            <button
              type="button"
              onClick={handleStartEdit}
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
                ) : isProfileSkeleton ? (
                  <Skeleton className="mt-1 h-4.5 w-36" />
                ) : (
                  <p className="truncate text-sm font-bold text-[#1C1917]">
                    {displayFullName}
                  </p>
                )}
              </div>
            </div>

            {/* Role */}
            <div className="flex items-center gap-3.5 rounded-xl border border-[#EFEAE3] bg-[#FCFBF9] px-4 py-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#FDECE0] text-[#D9581A]">
                <Briefcase className="h-4.5 w-4.5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[11.5px] font-medium text-[#78716C]">
                  Role
                </p>
                {isEditing ? (
                  <input
                    type="text"
                    value={designation}
                    onChange={(e) => setDesignation(e.target.value)}
                    className="mt-0.5 h-8 w-full rounded-lg border border-[#E6DFD6] bg-white px-2.5 text-sm font-bold text-[#1C1917] focus:border-[#D9581A] focus:outline-none"
                  />
                ) : isProfileSkeleton ? (
                  <Skeleton className="mt-1 h-4.5 w-28" />
                ) : (
                  <p className="truncate text-sm font-bold text-[#1C1917]">
                    {displayRole}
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
                {isProfileSkeleton ? (
                  <Skeleton className="mt-1 h-4.5 w-44" />
                ) : (
                  <p className="truncate text-sm font-bold text-[#1C1917]">
                    {displayEmail}
                  </p>
                )}
              </div>
            </div>

            {/* Party Name */}
            <div className="flex items-center gap-3.5 rounded-xl border border-[#EFEAE3] bg-[#FCFBF9] px-4 py-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#FDECE0] text-[#D9581A]">
                <Building2 className="h-4.5 w-4.5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[11.5px] font-medium text-[#78716C]">
                  Party Name
                </p>
                {isProfileSkeleton ? (
                  <Skeleton className="mt-1 h-4.5 w-40" />
                ) : (
                  <p className="truncate text-sm font-bold text-[#1C1917]">
                    {displayPartyName}
                  </p>
                )}
              </div>
            </div>

            {/* Last Login */}
            <div className="flex items-center gap-3.5 rounded-xl border border-[#EFEAE3] bg-[#FCFBF9] px-4 py-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#FDECE0] text-[#D9581A]">
                <Clock className="h-4.5 w-4.5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[11.5px] font-medium text-[#78716C]">
                  Last Login
                </p>
                {isProfileSkeleton ? (
                  <Skeleton className="mt-1 h-4.5 w-32" />
                ) : (
                  <p className="truncate text-sm font-bold text-[#1C1917]">
                    {displayLastLogin}
                  </p>
                )}
              </div>
            </div>

            {/* Account Created */}
            <div className="flex items-center gap-3.5 rounded-xl border border-[#EFEAE3] bg-[#FCFBF9] px-4 py-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#FDECE0] text-[#D9581A]">
                <Calendar className="h-4.5 w-4.5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[11.5px] font-medium text-[#78716C]">
                  Account Created
                </p>
                {isProfileSkeleton ? (
                  <Skeleton className="mt-1 h-4.5 w-32" />
                ) : (
                  <p className="truncate text-sm font-bold text-[#1C1917]">
                    {displayCreatedAt}
                  </p>
                )}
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
                {admin?.id
                  ? `Admin ID #${admin.id} • ${isAccountActive ? "Your account is active and secure." : "This admin account is currently disabled."}`
                  : "Your account is active and secure."}
              </p>
            </div>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
              isAccountActive
                ? "bg-[#E6F7ED] text-[#15803D]"
                : "bg-[#FCE8EA] text-[#BE123C]"
            }`}
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>{isAccountActive ? "Active" : "Disabled"}</span>
          </span>
        </div>
      </Card>

      {/* Change Admin Password */}
      <Card className="p-5 sm:p-6">
        <div className="flex items-center gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FDF0E6] text-[#D9581A]">
            <KeyRound className="h-5.5 w-5.5" />
          </div>
          <div>
            <h2 className="text-lg font-extrabold tracking-tight text-[#1C1917]">
              Change Password
            </h2>
            <p className="text-[13px] text-[#78716C]">
              Update your administrator account password
            </p>
          </div>
        </div>

        <form onSubmit={handleChangePassword} className="mt-5 space-y-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {[
              {
                id: "current-password",
                label: "Current Password",
                autoComplete: "current-password",
                placeholder: "Enter current password",
                value: currentPassword,
                onChange: setCurrentPassword,
                visible: showCurrentPassword,
                onToggleVisible: () =>
                  setShowCurrentPassword((prev) => !prev),
              },
              {
                id: "new-password",
                label: "New Password",
                autoComplete: "new-password",
                placeholder: "Enter new password",
                value: newPassword,
                onChange: setNewPassword,
                visible: showNewPassword,
                onToggleVisible: () => setShowNewPassword((prev) => !prev),
              },
              {
                id: "confirm-new-password",
                label: "Confirm New Password",
                autoComplete: "new-password",
                placeholder: "Confirm new password",
                value: confirmPassword,
                onChange: setConfirmPassword,
                visible: showConfirmPassword,
                onToggleVisible: () =>
                  setShowConfirmPassword((prev) => !prev),
              },
            ].map((field) => (
              <div key={field.id}>
                <label
                  htmlFor={field.id}
                  className="mb-1.5 block text-xs font-semibold text-[#57534E]"
                >
                  {field.label}
                </label>
                <div className="relative flex items-center">
                  <Lock className="pointer-events-none absolute left-3.5 h-4 w-4 text-[#9CA3AF]" />
                  <input
                    id={field.id}
                    type={field.visible ? "text" : "password"}
                    required
                    autoComplete={field.autoComplete}
                    value={field.value}
                    onChange={(e) => field.onChange(e.target.value)}
                    disabled={changingPassword}
                    placeholder={field.placeholder}
                    className="h-11 w-full rounded-xl border border-[#E6DFD6] bg-white pr-10 pl-10 text-sm text-[#1C1917] placeholder-[#9CA3AF] transition-colors focus:border-[#D9581A] focus:outline-none disabled:bg-[#FAF8F5] disabled:opacity-70"
                  />
                  <button
                    type="button"
                    onClick={field.onToggleVisible}
                    aria-label={
                      field.visible
                        ? `Hide ${field.label.toLowerCase()}`
                        : `Show ${field.label.toLowerCase()}`
                    }
                    className="absolute right-2.5 rounded-lg p-1 text-[#78716C] hover:bg-[#F3F0EC] hover:text-[#1C1917]"
                  >
                    {field.visible ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>

          {passwordError && (
            <p className="rounded-xl border border-[#F9CBD1] bg-[#FCE8EA] px-3.5 py-2.5 text-xs font-medium text-[#BE123C]">
              {passwordError}
            </p>
          )}

          {passwordSuccess && (
            <p className="rounded-xl border border-emerald-200 bg-[#E6F7ED] px-3.5 py-2.5 text-xs font-medium text-[#15803D]">
              {passwordSuccess}
            </p>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={changingPassword}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#EC6608] px-5 text-[13px] font-bold text-white shadow-xs transition-colors hover:bg-[#D45516] disabled:cursor-not-allowed disabled:opacity-65"
            >
              {changingPassword ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Updating Password...</span>
                </>
              ) : (
                <>
                  <KeyRound className="h-4 w-4" />
                  <span>Change Password</span>
                </>
              )}
            </button>
          </div>
        </form>
      </Card>
    </div>
  );
}
