"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { PCMC_WARDS, SAMPLE_VOTERS } from "@/lib/data/pcmc-data";
import { createClient } from "@/lib/supabase/client";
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
  authProfile: AuthProfile;
}

const DEFAULT_PROFILE: AuthProfile = {
  email: null,
  displayName: "S. Deshmukh",
  initials: "SD",
  roleLabel: "ERO • Zone B",
};

function deriveProfileFromUser(
  email: string | undefined,
  metadata: Record<string, unknown> | undefined
): AuthProfile {
  const fullName =
    typeof metadata?.full_name === "string" && metadata.full_name.trim()
      ? metadata.full_name.trim()
      : null;
  const displayName =
    fullName ?? (email ? email.split("@")[0] : DEFAULT_PROFILE.displayName);

  const initials = displayName
    .replace(/[^a-zA-Z\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");

  return {
    email: email ?? null,
    displayName,
    initials: initials || DEFAULT_PROFILE.initials,
    roleLabel:
      typeof metadata?.role === "string" && metadata.role.trim()
        ? metadata.role.trim()
        : DEFAULT_PROFILE.roleLabel,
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
  const [authProfile, setAuthProfile] = useState<AuthProfile>(DEFAULT_PROFILE);

  useEffect(() => {
    const supabase = createClient();

    supabase.auth.getUser().then(({ data }) => {
      if (data.user) {
        setAuthProfile(
          deriveProfileFromUser(
            data.user.email,
            data.user.user_metadata as Record<string, unknown> | undefined
          )
        );
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        setAuthProfile(
          deriveProfileFromUser(
            session.user.email,
            session.user.user_metadata as Record<string, unknown> | undefined
          )
        );
      } else {
        setAuthProfile(DEFAULT_PROFILE);
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const selectedWard = useMemo(() => {
    if (selectedWardId === "all") return null;
    return PCMC_WARDS.find((w) => w.id === selectedWardId) ?? null;
  }, [selectedWardId]);

  const showToast = (message: string) => {
    setToastMessage(message);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === message ? null : prev));
    }, 3500);
  };

  const addForm6Voter = (submission: Form6Submission): VoterRecord => {
    const ward =
      PCMC_WARDS.find((w) => w.id === submission.wardId) ?? PCMC_WARDS[0];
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
        authProfile,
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
