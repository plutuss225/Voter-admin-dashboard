"use client";

import { useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { ChevronDown, MapPin, Menu, Search, X } from "lucide-react";
import { PCMC_WARDS } from "@/lib/data/pcmc-data";
import { useDashboard } from "@/lib/context/DashboardContext";

const PAGE_LABELS: Record<string, string> = {
  "/": "Overview",
  "/voters": "Voter Records",
  "/wards": "Ward Management",
  "/booths": "Booth Management",
  "/reports": "Reports & Analytics",
  "/operators": "Operator Management",
  "/profile": "Officer Profile",
  "/settings": "System Settings",
};

interface TopbarProps {
  onOpenMobileSidebar: () => void;
}

export function Topbar({ onOpenMobileSidebar }: TopbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const searchRef = useRef<HTMLInputElement>(null);
  const {
    selectedWardId,
    setSelectedWardId,
    searchQuery,
    setSearchQuery,
    authProfile,
  } = useDashboard();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const currentSection = PAGE_LABELS[pathname] ?? "Administration";

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && searchQuery.trim() && pathname === "/") {
      router.push("/voters");
    }
  };

  return (
    <header className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-3 border-b border-[#EAE4DC] bg-[#FCFBF9]/95 px-4 py-3 backdrop-blur sm:px-6">
      {/* Left: Mobile Drawer Toggle & Breadcrumb */}
      <div className="flex items-center gap-2.5 sm:gap-3">
        <button
          type="button"
          onClick={onOpenMobileSidebar}
          aria-label="Open navigation menu"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#E6E0D8] bg-white text-[#44403C] hover:bg-[#F7F4F0] lg:hidden"
        >
          <Menu className="h-4.5 w-4.5" />
        </button>

        <div className="hidden items-center gap-2 sm:flex">
          <span className="rounded-md bg-[#FDECE0] px-2 py-0.5 text-[10.5px] font-bold tracking-wide text-[#C85014] uppercase">
            PCMC
          </span>
          <span className="text-xs text-[#A8A29E]">/</span>
          <span className="text-[13px] font-semibold text-[#44403C]">
            {currentSection}
          </span>
        </div>
      </div>

      {/* Center: Global Voter / EPIC Search */}
      <div className="order-3 w-full md:order-2 md:max-w-md md:flex-1 lg:max-w-lg">
        <div className="relative flex items-center">
          <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-[#A8A29E]" />
          <input
            ref={searchRef}
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={handleSearchKeyDown}
            placeholder="Search Voter Name, EPIC No. (e.g. MH/16/204/849120)"
            className="h-9.5 w-full rounded-xl border border-[#E6DFD6] bg-[#F5F1EC] pr-9 pl-9.5 text-[13px] text-[#1C1917] placeholder-[#8C837A] transition-colors focus:border-[#C85014] focus:bg-white focus:outline-none sm:pr-16"
          />
          {searchQuery ? (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="Clear search"
              className="absolute right-2.5 rounded-md p-1 text-[#78716C] hover:bg-[#EAE4DC]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : (
            <kbd className="pointer-events-none absolute right-2.5 hidden rounded-md border border-[#E4DDD4] bg-white px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#78716C] sm:inline-flex">
              Ctrl K
            </kbd>
          )}
        </div>
      </div>

      {/* Right: Ward Selector & Officer Profile */}
      <div className="order-2 flex min-w-0 flex-1 items-center justify-end gap-2.5 sm:gap-3 md:order-3 md:flex-initial">
        <div className="relative flex min-w-0 flex-1 items-center sm:flex-initial">
          <MapPin className="pointer-events-none absolute left-3 h-3.5 w-3.5 shrink-0 text-[#C85014]" />
          <select
            aria-label="Select ward scope"
            value={selectedWardId}
            onChange={(e) =>
              setSelectedWardId(
                e.target.value === "all" ? "all" : Number(e.target.value)
              )
            }
            className="h-9.5 w-full max-w-full cursor-pointer appearance-none truncate rounded-xl border border-[#F2D3BC] bg-[#FCEFE4] pr-8 pl-8 text-[12px] font-semibold text-[#292524] transition-colors hover:border-[#E5B897] focus:border-[#C85014] focus:outline-none sm:max-w-[270px] sm:text-[12.5px]"
          >
            <option value="all">All Wards (32) — PCMC Overview</option>
            {PCMC_WARDS.map((ward) => (
              <option key={ward.id} value={ward.id}>
                {ward.code}: {ward.name}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-2.5 h-3.5 w-3.5 text-[#78716C]" />
        </div>

        <div className="flex shrink-0 items-center gap-2.5 border-l border-[#EAE4DC] pl-2.5 sm:pl-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#C85014] text-xs font-bold text-white shadow-xs">
            {authProfile.initials}
          </div>
          <div className="hidden leading-tight sm:block">
            <p className="text-[13px] font-bold text-[#1C1917]">
              {authProfile.displayName}
            </p>
            <p className="text-[11px] font-medium text-[#78716C]">
              {authProfile.roleLabel}
            </p>
          </div>
        </div>
      </div>
    </header>
  );
}
