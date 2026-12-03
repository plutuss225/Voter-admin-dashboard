"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import axios from "axios";
import {
  getCurrentAdminProfile,
  parseAdminProfileError,
} from "@/lib/api/auth";
import {
  getAdminDashboardWards,
  parseDashboardWardsError,
} from "@/lib/api/dashboard";
import {
  getVoterStatusColors,
  type VoterStatusColor,
} from "@/lib/api/voters";
import {
  clearAuthSession,
  getStoredAuthSession,
  saveAuthSession,
  subscribeAuthSession,
  type AdminAuthSession,
} from "@/lib/auth/session";
import { PCMC_WARDS, SAMPLE_VOTERS } from "@/lib/data/pcmc-data";
import type {
  Form6Submission,
  VoterRecord,
  WardRecord,
} from "@/lib/types/electoral";

interface AuthProfile {
  email: string | null;
  displayName: string;
  initials: string;
  roleLabel: string;
  partyName: string | null;
}

interface DashboardContextValue {
  selectedWardId: number | "all";
  setSelectedWardId: (wardId: number | "all") => void;
  selectedWard: WardRecord | null;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  voters: VoterRecord[];
  extraPendingRevisions: number;
  addForm6Voter: (submission: Form6Submission) => VoterRecord;
  toggleVoterDeceased: (voterId: string) => void;
  isForm6Open: boolean;
  openForm6Modal: () => void;
  closeForm6Modal: () => void;
  toastMessage: string | null;
  showToast: (message: string) => void;
  authSession: AdminAuthSession | null;
  authHydrated: boolean;
  authProfile: AuthProfile;
  profileLoading: boolean;
  profileError: string | null;
  refreshAdminProfile: () => Promise<void>;
  voterStatusColors: VoterStatusColor[];
  statusColorsLoading: boolean;
  dashboardWards: WardRecord[];
  dashboardWardsLoading: boolean;
  dashboardWardsError: string | null;
  refreshDashboardWards: () => void;
  updateAuthProfile: (updates: Partial<Pick<AuthProfile, "displayName" | "roleLabel" | "email">>) => void;
  logout: () => void;
}

const EMPTY_PROFILE: AuthProfile = {
  email: null,
  displayName: "",
  initials: "—",
  roleLabel: "",
  partyName: null,
};

function computeInitials(name: string): string {
  const initials = name
    .replace(/[^a-zA-Z\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");

  return initials || EMPTY_PROFILE.initials;
}

function profileFromSession(session: AdminAuthSession | null): AuthProfile {
  if (!session?.admin) {
    return EMPTY_PROFILE;
  }

  const displayName =
    session.admin.name?.trim() || session.admin.email?.trim() || "";
  const role = session.admin.role?.trim() || "";
  const partyName =
    session.admin.partyName?.trim() ||
    session.admin.party_name?.trim() ||
    session.admin.party?.trim() ||
    null;

  const roleLabel =
    role && partyName ? `${role} • ${partyName}` : role || partyName || "";

  return {
    email: session.admin.email ?? null,
    displayName,
    initials: displayName ? computeInitials(displayName) : EMPTY_PROFILE.initials,
    roleLabel,
    partyName,
  };
}

const DashboardContext = createContext<DashboardContextValue | null>(null);

export function DashboardProvider({ children }: { children: ReactNode }) {
  const [selectedWardId, setSelectedWardId] = useState<number | "all">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [voters, setVoters] = useState<VoterRecord[]>(SAMPLE_VOTERS);
  const [extraPendingRevisions, setExtraPendingRevisions] = useState(0);
  const [isForm6Open, setIsForm6Open] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [authSession, setAuthSession] = useState<AdminAuthSession | null>(null);
  const [authHydrated, setAuthHydrated] = useState(false);
  const [authProfile, setAuthProfile] = useState<AuthProfile>(EMPTY_PROFILE);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [voterStatusColors, setVoterStatusColors] = useState<
    VoterStatusColor[]
  >([]);
  const [statusColorsLoading, setStatusColorsLoading] = useState(false);
  const [dashboardWards, setDashboardWards] = useState<WardRecord[]>([]);
  const [dashboardWardsLoading, setDashboardWardsLoading] = useState(true);
  const [dashboardWardsError, setDashboardWardsError] = useState<string | null>(
    null
  );
  const [dashboardWardsTick, setDashboardWardsTick] = useState(0);
  const lastFetchedTokenRef = useRef<string | null>(null);

  const logout = useCallback(() => {
    lastFetchedTokenRef.current = null;
    clearAuthSession();
    setAuthSession(null);
    setAuthProfile(EMPTY_PROFILE);
    setProfileLoading(false);
    setProfileError(null);
    setDashboardWards([]);
    setDashboardWardsError(null);
  }, []);

  const refreshAdminProfile = useCallback(async () => {
    const currentSession = getStoredAuthSession();
    if (!currentSession?.token) {
      logout();
      return;
    }

    setProfileLoading(true);
    setProfileError(null);

    try {
      const admin = await getCurrentAdminProfile();
      const latestSession = getStoredAuthSession();
      if (latestSession?.token === currentSession.token) {
        const updatedSession: AdminAuthSession = {
          ...latestSession,
          admin,
        };
        saveAuthSession(updatedSession);
        setAuthSession(updatedSession);
        setAuthProfile(profileFromSession(updatedSession));
      }
    } catch (err) {
      const { message, isUnauthorized } = parseAdminProfileError(err);
      setProfileError(message);
      if (isUnauthorized) {
        logout();
      }
    } finally {
      setProfileLoading(false);
    }
  }, [logout]);

  useEffect(() => {
    let active = true;

    const syncSession = () => {
      if (!active) return;
      const stored = getStoredAuthSession();
      setAuthSession(stored);
      setAuthProfile(profileFromSession(stored));
      setAuthHydrated(true);
    };

    Promise.resolve().then(syncSession);
    const unsubscribe = subscribeAuthSession(syncSession);

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!authHydrated) {
      return;
    }

    const token = authSession?.token ?? null;
    if (!token) {
      lastFetchedTokenRef.current = null;
      return;
    }

    if (lastFetchedTokenRef.current === token) {
      return;
    }

    let active = true;

    const loadProfile = async () => {
      await Promise.resolve();
      if (!active) return;
      lastFetchedTokenRef.current = token;
      await refreshAdminProfile();
    };

    void loadProfile();

    return () => {
      active = false;
    };
  }, [authHydrated, authSession?.token, refreshAdminProfile]);

  useEffect(() => {
    if (!authHydrated || !authSession?.token) {
      return;
    }

    const controller = new AbortController();
    let active = true;

    const loadStatusColors = async () => {
      await Promise.resolve();
      if (!active) return;

      setStatusColorsLoading(true);
      try {
        const list = await getVoterStatusColors(controller.signal);
        if (!active) return;
        setVoterStatusColors(list);
      } catch {
        // Keep existing state if status-colors fails or is cancelled.
      } finally {
        if (active) {
          setStatusColorsLoading(false);
        }
      }
    };

    void loadStatusColors();

    return () => {
      active = false;
      controller.abort();
    };
  }, [authHydrated, authSession?.token]);

  useEffect(() => {
    if (!authHydrated || !authSession?.token) {
      return;
    }

    const controller = new AbortController();
    let active = true;

    const loadDashboardWards = async () => {
      await Promise.resolve();
      if (!active) return;

      setDashboardWardsLoading(true);
      setDashboardWardsError(null);

      try {
        const list = await getAdminDashboardWards({}, controller.signal);
        if (!active) return;
        setDashboardWards(list);
      } catch (err) {
        if (!active || axios.isCancel(err)) {
          return;
        }
        const { message, isUnauthorized } = parseDashboardWardsError(err);
        setDashboardWardsError(message);
        setDashboardWards([]);
        if (isUnauthorized) {
          logout();
        }
      } finally {
        if (active) {
          setDashboardWardsLoading(false);
        }
      }
    };

    void loadDashboardWards();

    return () => {
      active = false;
      controller.abort();
    };
  }, [authHydrated, authSession?.token, dashboardWardsTick, logout]);

  const refreshDashboardWards = useCallback(() => {
    setDashboardWardsTick((t) => t + 1);
  }, []);

  const updateAuthProfile = (
    updates: Partial<Pick<AuthProfile, "displayName" | "roleLabel" | "email">>
  ) => {
    setAuthProfile((prev) => {
      const displayName = updates.displayName?.trim() || prev.displayName;
      const roleLabel = updates.roleLabel?.trim() || prev.roleLabel;
      const email = updates.email !== undefined ? updates.email : prev.email;

      if (authSession) {
        saveAuthSession({
          ...authSession,
          admin: {
            ...authSession.admin,
            name: displayName,
            role: roleLabel,
            email: email ?? authSession.admin.email,
          },
        });
      }

      return {
        ...prev,
        ...updates,
        displayName,
        roleLabel,
        email,
        initials: displayName
          ? computeInitials(displayName)
          : EMPTY_PROFILE.initials,
      };
    });
  };

  const selectedWard = useMemo(() => {
    if (selectedWardId === "all") return null;
    return dashboardWards.find((w) => w.id === selectedWardId) ?? null;
  }, [selectedWardId, dashboardWards]);

  const showToast = (message: string) => {
    setToastMessage(message);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === message ? null : prev));
    }, 3500);
  };

  const addForm6Voter = (submission: Form6Submission): VoterRecord => {
    const wardSource = dashboardWards.length > 0 ? dashboardWards : PCMC_WARDS;
    const ward =
      wardSource.find((w) => w.id === submission.wardId) ?? wardSource[0];
    const randomSuffix = Math.floor(100000 + Math.random() * 899999);
    const newVoter: VoterRecord = {
      id: `v-${Date.now()}`,
      epicNo: `MH/16/204/${randomSuffix}`,
      fullName: submission.fullName.trim(),
      relativeName: submission.relativeName.trim(),
      age: submission.age,
      gender: submission.gender,
      wardId: ward.id,
      wardName: ward.name,
      boothNo: `B-${String(ward.id).padStart(2, "0")}01`,
      boothName: `${ward.name.split("–")[0].trim()} Municipal School`,
      status: "Pending BLO Audit",
      voterCategory: "Neutral",
      isDeceased: false,
      lastUpdated: "Just now",
    };
    setVoters((prev) => [newVoter, ...prev]);
    setExtraPendingRevisions((prev) => prev + 1);
    showToast(
      `Form-6 application queued for ${newVoter.fullName} (${newVoter.epicNo})`
    );
    return newVoter;
  };

  const toggleVoterDeceased = (voterId: string) => {
    setVoters((prev) =>
      prev.map((v) => {
        if (v.id !== voterId) return v;
        const nextDeceased = !v.isDeceased;
        showToast(
          nextDeceased
            ? `${v.fullName} flagged as Deceased (Form-7 Deletion Queue).`
            : `${v.fullName} restored to Active Elector status.`
        );
        return {
          ...v,
          isDeceased: nextDeceased,
          status: nextDeceased ? "Pending BLO Audit" : "Verified",
          deceasedInfo: nextDeceased
            ? v.deceasedInfo ?? {
                reportedDate: "Today",
                form7Ref: `F7-MH19-2026-${Math.floor(1000 + Math.random() * 9000)}`,
                verifiedByBlo: "ERO Field Desk",
                remarks:
                  "Name remains on roll; flagged by ERO admin for Form-7 verification & deletion.",
              }
            : v.deceasedInfo,
          lastUpdated: "Just now",
        };
      })
    );
  };

  return (
    <DashboardContext.Provider
      value={{
        selectedWardId,
        setSelectedWardId,
        selectedWard,
        searchQuery,
        setSearchQuery,
        voters,
        extraPendingRevisions,
        addForm6Voter,
        toggleVoterDeceased,
        isForm6Open,
        openForm6Modal: () => setIsForm6Open(true),
        closeForm6Modal: () => setIsForm6Open(false),
        toastMessage,
        showToast,
        authSession,
        authHydrated,
        authProfile,
        profileLoading,
        profileError,
        refreshAdminProfile,
        voterStatusColors,
        statusColorsLoading,
        dashboardWards,
        dashboardWardsLoading,
        dashboardWardsError,
        refreshDashboardWards,
        updateAuthProfile,
        logout,
      }}
    >
      {children}
    </DashboardContext.Provider>
  );
}

export function useDashboard() {
  const ctx = useContext(DashboardContext);
  if (!ctx) {
    throw new Error("useDashboard must be used within a DashboardProvider");
  }
  return ctx;
}
