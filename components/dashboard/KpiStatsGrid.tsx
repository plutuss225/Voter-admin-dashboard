"use client";

import { useEffect, useState } from "react";
import axios from "axios";
import { Building2, Landmark, Map, Users } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { ErrorBanner, StatCardSkeleton } from "@/components/ui/Skeleton";
import {
  getAdminAssemblies,
  getAdminDashboardStats,
  parseDashboardStatsError,
  type AdminAssembly,
  type AdminDashboardStatsResponse,
} from "@/lib/api/dashboard";
import { formatIndianNumber } from "@/lib/utils/format";
import { useDashboard } from "@/lib/context/DashboardContext";

const INITIAL_STATS: AdminDashboardStatsResponse = {
  partyCode: "",
  totalVoters: 0,
  totalWards: 0,
  totalBooths: 0,
};

export function KpiStatsGrid() {
  const { logout } = useDashboard();
  const [stats, setStats] =
    useState<AdminDashboardStatsResponse>(INITIAL_STATS);
  const [assemblies, setAssemblies] = useState<AdminAssembly[]>([]);
  const [selectedAssemblyId, setSelectedAssemblyId] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    const loadStats = async () => {
      await Promise.resolve();
      if (!active) return;

      setLoading(true);
      setError(null);

      try {
        const [res, assemblyList] = await Promise.all([
          getAdminDashboardStats(controller.signal),
          getAdminAssemblies(controller.signal).catch(() => []),
        ]);
        if (!active) return;
        setStats(res);
        setAssemblies(assemblyList);
      } catch (err) {
        if (!active || axios.isCancel(err)) {
          return;
        }
        const { message, isUnauthorized } = parseDashboardStatsError(err);
        setError(message);
        setStats(INITIAL_STATS);
        if (isUnauthorized) {
          logout();
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void loadStats();

    return () => {
      active = false;
      controller.abort();
    };
  }, [refreshTick, logout]);

  return (
    <section
      aria-label="Electoral Key Performance Indicators"
      className="space-y-3"
    >
      {error && (
        <ErrorBanner
          message={error}
          onRetry={() => setRefreshTick((t) => t + 1)}
        />
      )}

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        {loading ? (
          <>
            <StatCardSkeleton variant="square" />
            <StatCardSkeleton variant="square" />
            <StatCardSkeleton variant="square" />
            <StatCardSkeleton variant="square" />
          </>
        ) : (
          <>
            {/* Card 1: Total Registered Electors */}
            <Card square className="p-4 sm:p-5">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-[10.5px] font-bold tracking-[0.06em] text-[#78716C] uppercase">
                    TOTAL REGISTERED ELECTORS
                  </p>
                  <p className="mt-1.5 text-2xl font-extrabold leading-tight tracking-tight text-[#1C1917] tabular-nums">
                    {formatIndianNumber(stats.totalVoters)}
                  </p>
                </div>
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-none bg-[#FDECE0] text-[#C85014]">
                  <Users className="h-5 w-5" />
                </div>
              </div>
            </Card>

            {/* Card 2: Ward Statistics */}
            <Card square className="p-4 sm:p-5">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-[10.5px] font-bold tracking-[0.06em] text-[#78716C] uppercase">
                    WARD STATISTICS
                  </p>
                  <p className="mt-1.5 text-2xl font-extrabold leading-tight tracking-tight text-[#1C1917] tabular-nums">
                    {formatIndianNumber(stats.totalWards)}{" "}
                    {stats.totalWards === 1 ? "Ward" : "Wards"}
                  </p>
                </div>
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-none bg-[#FDECE0] text-[#C85014]">
                  <Map className="h-5 w-5" />
                </div>
              </div>
            </Card>

            {/* Card 3: Polling Booths */}
            <Card square className="p-4 sm:p-5">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-[10.5px] font-bold tracking-[0.06em] text-[#78716C] uppercase">
                    POLLING BOOTHS
                  </p>
                  <p className="mt-1.5 text-2xl font-extrabold leading-tight tracking-tight text-[#1C1917] tabular-nums">
                    {formatIndianNumber(stats.totalBooths)}{" "}
                    {stats.totalBooths === 1 ? "Booth" : "Booths"}
                  </p>
                </div>
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-none bg-[#FEF3DC] text-[#B45309]">
                  <Building2 className="h-5 w-5" />
                </div>
              </div>
            </Card>

            {/* Card 4: Assembly Constituency */}
            <Card square className="p-4 sm:p-5">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[10.5px] font-bold tracking-[0.06em] text-[#78716C] uppercase">
                    ASSEMBLY CONSTITUENCY
                  </p>
                  <select
                    aria-label="Select Assembly Constituency"
                    value={selectedAssemblyId}
                    onChange={(e) => setSelectedAssemblyId(e.target.value)}
                    className="mt-1.5 h-9 w-full rounded-lg border border-[#E6DFD6] bg-white px-2.5 text-xs font-bold text-[#1C1917] focus:border-[#EC6608] focus:outline-none"
                  >
                    <option value="">All Constituencies</option>
                    {assemblies.map((a) => (
                      <option key={a.id} value={String(a.id)}>
                        {a.assemblyNo ? `${a.assemblyNo} - ` : ""}
                        {a.name} ({a.assemblyCode})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-none bg-[#FDF0E6] text-[#EC6608]">
                  <Landmark className="h-5 w-5" />
                </div>
              </div>
            </Card>
          </>
        )}
      </div>
    </section>
  );
}
