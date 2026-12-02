"use client";

import { useState, type ReactNode } from "react";
import { CheckCircle2 } from "lucide-react";
import { DashboardProvider, useDashboard } from "@/lib/context/DashboardContext";
import { Sidebar } from "@/components/layout/Sidebar";
import { Topbar } from "@/components/layout/Topbar";
import { RegisterForm6Modal } from "@/components/modals/RegisterForm6Modal";

function ShellInner({ children }: { children: ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { toastMessage } = useDashboard();

  return (
    <div className="flex min-h-screen bg-[#F7F4F0]">
      <Sidebar
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col overflow-x-hidden">
        <Topbar onOpenMobileSidebar={() => setMobileOpen(true)} />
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
