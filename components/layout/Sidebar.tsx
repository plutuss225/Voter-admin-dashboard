"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  BarChart3,
  Building2,
  LayoutGrid,
  LogOut,
  Map,
  Settings,
  UserCheck,
  UserCircle2,
  Users,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils/cn";

interface NavItem {
  label: string;
  href: string;
  icon: typeof LayoutGrid;
  badge?: string;
}

const CORE_NAV: NavItem[] = [
  { label: "Dashboard", href: "/", icon: LayoutGrid },
  {
    label: "Voter Records",
    href: "/voters",
    icon: Users,
    badge: "18.4L",
  },
  {
    label: "Ward Management",
    href: "/wards",
    icon: Map,
    badge: "32",
  },
  {
    label: "Booth Management",
    href: "/booths",
    icon: Building2,
    badge: "1,894",
  },
  { label: "Reports & Analytics", href: "/reports", icon: BarChart3 },
  { label: "Operator Management", href: "/operators", icon: UserCheck },
];

const SYSTEM_NAV: NavItem[] = [
  { label: "Profile", href: "/profile", icon: UserCircle2 },
  { label: "Settings", href: "/settings", icon: Settings },
];

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

function WhiteCrestEmblem() {
  return (
    <svg
      viewBox="0 0 64 64"
      className="h-11 w-11 shrink-0 text-white"
      fill="none"
      aria-hidden="true"
    >
      <circle
        cx="32"
        cy="32"
        r="27"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeDasharray="3 2"
      />
      <circle cx="32" cy="32" r="22" stroke="currentColor" strokeWidth="1.6" />
      <path
        d="M20 40H44M22 40V27L32 20L42 27V40M28 40V32H36V40M32 16V20"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M17 45.5C21 48.5 26.2 50 32 50C37.8 50 43 48.5 47 45.5"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function Sidebar({ mobileOpen, onCloseMobile }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  const handleLogout = async () => {
    setSigningOut(true);
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
    } finally {
      onCloseMobile();
      router.push("/login");
      router.refresh();
      setSigningOut(false);
    }
  };

  const renderLink = (item: NavItem) => {
    const Icon = item.icon;
    const isActive =
      item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);

    return (
      <Link
        key={item.href}
        href={item.href}
        onClick={onCloseMobile}
        className={cn(
          "group flex items-center justify-between rounded-xl px-3.5 py-2 text-[13.5px] transition-all",
          isActive
            ? "bg-white font-bold text-[#D9581A] shadow-sm"
            : "font-medium text-white/95 hover:bg-white/15 hover:text-white"
        )}
      >
        <span className="flex items-center gap-3">
          <Icon
            className={cn(
              "h-[17px] w-[17px] shrink-0",
              isActive
                ? "text-[#D9581A]"
                : "text-white/90 group-hover:text-white"
            )}
            strokeWidth={1.9}
          />
          <span>{item.label}</span>
        </span>

        {item.badge && (
          <span
            className={cn(
              "rounded-md px-2 py-0.5 text-[11px] font-semibold tabular-nums",
              isActive
                ? "bg-[#FDF1E8] text-[#C85014]"
                : "bg-white/20 text-white"
            )}
          >
            {item.badge}
          </span>
        )}
      </Link>
    );
  };

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-stone-900/35 backdrop-blur-[1px] lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-[256px] shrink-0 flex-col overflow-hidden bg-[#EC6608] text-white transition-transform duration-200 ease-out lg:sticky lg:top-0 lg:h-screen lg:translate-x-0",
          mobileOpen ? "translate-x-0 shadow-2xl" : "-translate-x-full"
        )}
      >
        {/* Background artwork from public/menubar.png */}
        <Image
          src="/menubar.png"
          alt=""
          fill
          priority
          sizes="256px"
          className="pointer-events-none object-cover object-bottom select-none"
        />
        {/* Top-to-bottom subtle legibility gradient over background image */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#EE6A0B]/70 via-[#EA6208]/45 to-[#9A3404]/75"
        />

        {/* Brand Header */}
        <div className="relative z-10 flex items-start justify-between border-b border-white/15 px-4 pt-4 pb-3">
          <Link
            href="/"
            onClick={onCloseMobile}
            className="flex flex-1 flex-col items-center text-center"
          >
            <WhiteCrestEmblem />
            <p className="mt-2 text-[13.5px] font-bold tracking-tight text-white">
              PCMC VoterCore
            </p>
            <p className="text-[10.5px] font-medium tracking-wide text-white/85">
              Pimpri-Chinchwad Municipal Corp.
            </p>
            <p className="mt-0.5 text-[9.5px] font-semibold tracking-wider text-white/75 uppercase">
              ELECTORAL ROLL OS V4.2
            </p>
          </Link>

          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close sidebar"
            className="absolute top-3 right-3 rounded-lg p-1.5 text-white/85 hover:bg-white/15 hover:text-white lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Navigation Groups */}
        <nav className="no-scrollbar relative z-10 flex-1 space-y-4 overflow-y-auto px-3 py-3">
          <div>
            <p className="mb-1.5 px-3 text-[10px] font-bold tracking-[0.09em] text-white/75 uppercase">
              CORE ADMINISTRATION
            </p>
            <div className="space-y-0.5">{CORE_NAV.map(renderLink)}</div>
          </div>

          <div>
            <p className="mb-1.5 px-3 text-[10px] font-bold tracking-[0.09em] text-white/75 uppercase">
              SYSTEM &amp; ACCOUNT
            </p>
            <div className="space-y-0.5">{SYSTEM_NAV.map(renderLink)}</div>
          </div>
        </nav>

        {/* Bottom Node Status & Logout */}
        <div className="relative z-10 border-t border-white/15 p-3">
          <div className="mb-2 flex items-center gap-2.5 rounded-xl border border-white/20 bg-black/20 px-3.5 py-2 backdrop-blur-xs">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-300 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
            </span>
            <p className="text-[12px] text-white/90">
              ERO Node:{" "}
              <span className="font-bold text-white">PCMC-MH19</span>
            </p>
          </div>

          <button
            type="button"
            disabled={signingOut}
            onClick={handleLogout}
            className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2 text-[13.5px] font-semibold text-white transition-colors hover:bg-white/15 disabled:opacity-60"
          >
            <LogOut className="h-4 w-4" strokeWidth={2} />
            <span>{signingOut ? "Signing out..." : "Logout"}</span>
          </button>
        </div>
      </aside>
    </>
  );
}
