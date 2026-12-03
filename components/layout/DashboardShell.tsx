"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Menu } from "lucide-react";
import { DashboardProvider, useDashboard } from "@/lib/context/DashboardContext";
import { Sidebar } from "@/components/layout/Sidebar";
import { RegisterForm6Modal } from "@/components/modals/RegisterForm6Modal";
import { DashboardShellSkeleton } from "@/components/ui/Skeleton";

function ShellInner({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { toastMessage, authSession, authHydrated } = useDashboard();

  useEffect(() => {
    if (authHydrated && !authSession?.token) {
      router.replace("/login");
    }
  }, [authHydrated, authSession, router]);

  if (!authHydrated) {
    return <DashboardShellSkeleton />;
  }

  if (!authSession?.token) {
    return null;
  }

  return (
    <div className="flex min-h-screen bg-[#F7F4F0]">
      <Sidebar
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col overflow-x-hidden">
        <div className="px-3.5 pt-3.5 sm:px-6 sm:pt-5 lg:hidden">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation menu"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#E6E0D8] bg-white text-[#44403C] hover:bg-[#F7F4F0]"
          >
            <Menu className="h-4.5 w-4.5" />
          </button>
        </div>
        <main className="mx-auto w-full max-w-[1440px] flex-1 p-3.5 sm:p-6">
          {children}
        </main>
      </div>

      <RegisterForm6Modal />

      {toastMessage && (
        <div className="fixed right-4 bottom-4 left-4 z-50 flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-white px-4 py-3 text-sm font-medium text-[#111827] shadow-lg sm:left-auto sm:max-w-md">
          <CheckCircle2 className="h-4.5 w-4.5 shrink-0 text-emerald-600" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}

export function DashboardShell({ children }: { children: ReactNode }) {
  return (
    <DashboardProvider>
      <ShellInner>{children}</ShellInner>
    </DashboardProvider>
  );
}
