"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { ArrowRight, BarChart3, PieChart, RotateCcw, Users } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { ErrorBanner, Skeleton } from "@/components/ui/Skeleton";
import {
  getAdminDashboardVoterDistribution,
  parseDashboardVoterDistributionError,
  type AdminDashboardVoterDistributionSegment,
} from "@/lib/api/dashboard";
import { formatIndianNumber } from "@/lib/utils/format";
import { useDashboard } from "@/lib/context/DashboardContext";
import { cn } from "@/lib/utils/cn";

function polarToCartesian(
  cx: number,
  cy: number,
  radius: number,
  angleDeg: number
) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + radius * Math.cos(rad),
    y: cy + radius * Math.sin(rad),
  };
}

function describeDonutSector(
  cx: number,
  cy: number,
  outerRadius: number,
  innerRadius: number,
  startAngle: number,
  endAngle: number
): string {
  const clampedEnd =
    endAngle - startAngle >= 360 ? startAngle + 359.99 : endAngle;
  const outerStart = polarToCartesian(cx, cy, outerRadius, startAngle);
  const outerEnd = polarToCartesian(cx, cy, outerRadius, clampedEnd);
  const innerStart = polarToCartesian(cx, cy, innerRadius, clampedEnd);
  const innerEnd = polarToCartesian(cx, cy, innerRadius, startAngle);
  const largeArc = clampedEnd - startAngle > 180 ? 1 : 0;

  return [
    `M ${outerStart.x.toFixed(2)} ${outerStart.y.toFixed(2)}`,
    `A ${outerRadius} ${outerRadius} 0 ${largeArc} 1 ${outerEnd.x.toFixed(2)} ${outerEnd.y.toFixed(2)}`,
    `L ${innerStart.x.toFixed(2)} ${innerStart.y.toFixed(2)}`,
    `A ${innerRadius} ${innerRadius} 0 ${largeArc} 0 ${innerEnd.x.toFixed(2)} ${innerEnd.y.toFixed(2)}`,
    "Z",
  ].join(" ");
}

function buildDonutGeometry(
  segments: AdminDashboardVoterDistributionSegment[]
) {
  const totalPct = segments.reduce(
    (sum, seg) => sum + Math.max(0, seg.percentage),
    0
  );
  const totalCount = segments.reduce(
    (sum, seg) => sum + Math.max(0, seg.count),
    0
  );

  let cumulative = 0;

  return segments.map((seg) => {
    const share =
      totalPct > 0
        ? (Math.max(0, seg.percentage) / totalPct) * 360
        : totalCount > 0
          ? (Math.max(0, seg.count) / totalCount) * 360
          : 0;
    const startAngle = cumulative;
    cumulative += share;
    const endAngle = cumulative;
    const midAngle = (startAngle + endAngle) / 2;

    return {
      ...seg,
      share,
      startAngle,
      endAngle,
      midAngle,
    };
  });
}

export function VoterDistributionCard() {
  const { selectedWard, dashboardWards, setSelectedWardId, logout } =
    useDashboard();
  const [segments, setSegments] = useState<
    AdminDashboardVoterDistributionSegment[]
  >([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const wardsParam = selectedWard
    ? selectedWard.wardNo || String(selectedWard.id)
    : undefined;

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    const loadDistribution = async () => {
      await Promise.resolve();
      if (!active) return;

      setLoading(true);
      setError(null);

      try {
        const list = await getAdminDashboardVoterDistribution(
          { wards: wardsParam },
          controller.signal
        );
        if (!active) return;
        setSegments(list);
      } catch (err) {
        if (!active || axios.isCancel(err)) {
          return;
        }
        const { message, isUnauthorized } =
          parseDashboardVoterDistributionError(err);
        setError(message);
        setSegments([]);
        if (isUnauthorized) {
          logout();
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void loadDistribution();

    return () => {
      active = false;
      controller.abort();
    };
  }, [wardsParam, refreshTick, logout]);

  const segmentsWithGeometry = useMemo(
    () => buildDonutGeometry(segments),
    [segments]
  );

  const totalCount = useMemo(
    () => segments.reduce((sum, seg) => sum + seg.count, 0),
    [segments]
  );

  const activeSegment =
    segmentsWithGeometry.find((s) => s.id === hoveredId) ?? null;

  return (
    <Card className="p-5 sm:p-6">
      {/* Card Header */}
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-[15.5px] font-bold tracking-tight text-[#1C1917]">
            Voter Distribution &amp; Sentiment Breakdown
          </h2>
          <p className="mt-0.5 text-xs text-[#78716C]">
            Electoral segmentation across{" "}
            {selectedWard
              ? `${selectedWard.code} (${selectedWard.name})`
              : dashboardWards.length > 0
                ? `all ${dashboardWards.length} wards`
                : "all party wards"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {loading ? (
            Array.from({ length: 4 }, (_, idx) => (
              <Skeleton key={idx} rounded="full" className="h-5.5 w-22" />
            ))
          ) : (
            segmentsWithGeometry.map((seg) => (
              <span
                key={seg.id}
                className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                style={{
                  backgroundColor: seg.pillBg,
                  color: seg.pillText,
                }}
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: seg.color }}
                />
                {seg.label} {seg.percentage}%
              </span>
            ))
          )}
        </div>
      </div>

      {error && (
        <ErrorBanner
          message={error}
          onRetry={() => setRefreshTick((t) => t + 1)}
          className="mb-5"
        />
      )}

      {loading ? (
        <div
          aria-busy="true"
          aria-label="Loading voter distribution"
          className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12"
        >
          <div className="flex items-center justify-center lg:col-span-5">
            <div className="relative flex aspect-square w-full max-w-[270px] items-center justify-center rounded-full bg-[#FCF8F4] p-4 ring-1 ring-[#F2E9DF] sm:max-w-[290px]">
              <Skeleton rounded="full" className="h-full w-full" />
              <div className="absolute flex h-[116px] w-[116px] flex-col items-center justify-center rounded-full bg-white shadow-[0_2px_10px_rgba(28,25,23,0.08)] ring-1 ring-[#EFE9E1] sm:h-[124px] sm:w-[124px]">
                <Skeleton className="h-6 w-14" />
                <Skeleton className="mt-1.5 h-3 w-16" />
              </div>
            </div>
          </div>

          <div className="space-y-3.5 lg:col-span-7">
            <div className="divide-y divide-[#F2ECE5] rounded-2xl border border-[#EAE4DC] bg-white px-4 py-1 sm:px-5">
              {Array.from({ length: 4 }, (_, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between gap-3 py-3.5"
                >
                  <div className="flex items-center gap-3">
                    <Skeleton rounded="full" className="h-3.5 w-3.5" />
                    <Skeleton className="h-4 w-24" />
                  </div>
                  <div className="flex items-center gap-3 sm:gap-4">
                    <Skeleton className="h-4 w-10" />
                    <Skeleton rounded="full" className="h-5 w-11" />
                  </div>
                </div>
              ))}
            </div>
            <Skeleton tone="peach" rounded="xl" className="h-16 w-full" />
          </div>
        </div>
      ) : segmentsWithGeometry.length === 0 || totalCount === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#E6DFD6] bg-[#FAF8F5] px-4 py-12 text-center">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FDF4EC] text-[#C85014]">
            <PieChart className="h-5 w-5" />
          </div>
          <p className="mt-2.5 text-sm font-semibold text-[#292524]">
            {error
              ? "Unable to load voter distribution"
              : "No voter distribution data available"}
          </p>
          <p className="mt-1 text-xs text-[#78716C]">
            {error
              ? "Retry loading voter distribution from the server."
              : selectedWard
                ? `No voter breakdown found for ${selectedWard.code}.`
                : "No voter sentiment records have been assigned yet."}
          </p>
          {(error || selectedWard) && (
            <button
              type="button"
              onClick={
                error
                  ? () => setRefreshTick((t) => t + 1)
                  : () => setSelectedWardId("all")
              }
              className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-[#F0CEB3] bg-[#FDF4EC] px-3 py-1.5 text-xs font-bold text-[#C85014] transition-colors hover:bg-[#FDE4CF]"
            >
              <RotateCcw className="h-3 w-3" />
              <span>{error ? "Retry" : "Show All Wards"}</span>
            </button>
          )}
        </div>
      ) : (
        /* Main 2-Column Structure matching reference */
        <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
          {/* Left: Donut Chart with inner center readout */}
          <div className="flex items-center justify-center lg:col-span-5">
            <div className="relative flex aspect-square w-full max-w-[270px] items-center justify-center rounded-full bg-[#FCF8F4] p-3 ring-1 ring-[#F2E9DF] sm:max-w-[290px]">
              <svg
                viewBox="0 0 260 260"
                className="h-full w-full overflow-visible"
                role="img"
                aria-label="Voter distribution donut chart"
              >
                {segmentsWithGeometry.map((seg) => {
                  if (seg.share <= 0) {
                    return null;
                  }

                  const isHovered = hoveredId === seg.id;
                  const outerR = isHovered ? 122 : 118;
                  const innerR = 64;
                  const labelPos = polarToCartesian(
                    130,
                    130,
                    (outerR + innerR) / 2,
                    seg.midAngle
                  );

                  return (
                    <g
                      key={seg.id}
                      onMouseEnter={() => setHoveredId(seg.id)}
                      onMouseLeave={() => setHoveredId(null)}
                      className="cursor-pointer transition-transform duration-200"
                    >
                      <path
                        d={describeDonutSector(
                          130,
                          130,
                          outerR,
                          innerR,
                          seg.startAngle,
                          seg.endAngle
                        )}
                        fill={seg.color}
                        stroke="#FFFFFF"
                        strokeWidth={2.5}
                        className="transition-all duration-200"
                      />
                      {seg.percentage >= 5 && (
                        <text
                          x={labelPos.x}
                          y={labelPos.y}
                          textAnchor="middle"
                          dominantBaseline="central"
                          fill={seg.labelColor}
                          className="pointer-events-none text-[13px] font-bold select-none"
                        >
                          {seg.percentage}%
                        </text>
                      )}
                    </g>
                  );
                })}
              </svg>

              {/* Center Circle Readout */}
              <div className="pointer-events-none absolute flex h-[116px] w-[116px] flex-col items-center justify-center rounded-full bg-white text-center shadow-[0_2px_10px_rgba(28,25,23,0.08)] ring-1 ring-[#EFE9E1] sm:h-[124px] sm:w-[124px]">
                <Users className="mb-1 h-4.5 w-4.5 text-[#57534E]" />
                <span className="text-xl font-extrabold tracking-tight text-[#1C1917] tabular-nums sm:text-2xl">
                  {activeSegment ? `${activeSegment.percentage}%` : "100%"}
                </span>
                <span className="text-[11px] font-medium text-[#78716C]">
                  {activeSegment ? activeSegment.label : "Total Voters"}
                </span>
              </div>
            </div>
          </div>

          {/* Right: Category Breakdown Table + Warm Peach Status Footer */}
          <div className="space-y-3.5 lg:col-span-7">
            <div className="divide-y divide-[#F2ECE5] rounded-2xl border border-[#EAE4DC] bg-white px-4 py-1 sm:px-5">
              {segmentsWithGeometry.map((seg) => {
                const isHovered = hoveredId === seg.id;
                return (
                  <div
                    key={seg.id}
                    onMouseEnter={() => setHoveredId(seg.id)}
                    onMouseLeave={() => setHoveredId(null)}
                    className={cn(
                      "flex items-center justify-between gap-3 py-3.5 transition-colors",
                      isHovered && "-mx-2 rounded-xl bg-[#FAF7F3] px-2"
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className="h-3.5 w-3.5 shrink-0 rounded-full ring-1 ring-black/5"
                        style={{ backgroundColor: seg.color }}
                      />
                      <span className="text-[13.5px] font-semibold text-[#1C1917]">
                        {seg.label}
                      </span>
                    </div>

                    <div className="flex items-center gap-3 sm:gap-4">
                      <span className="text-[14px] font-bold text-[#1C1917] tabular-nums">
                        {formatIndianNumber(seg.count)}
                      </span>
                      <span
                        className="inline-flex min-w-[46px] items-center justify-center rounded-full px-2.5 py-0.5 text-[11.5px] font-bold tabular-nums"
                        style={{
                          backgroundColor: seg.pillBg,
                          color: seg.pillText,
                        }}
                      >
                        {seg.percentage}%
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Warm Peach Callout Strip */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#F3D7C0] bg-[#FCEFE4] px-4 py-3 sm:px-5">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/80 text-[#C85014] shadow-2xs">
                  <BarChart3 className="h-4.5 w-4.5" />
                </div>
                <div>
                  <p className="text-[13px] font-bold text-[#1C1917]">
                    Voter Status Overview
                  </p>
                  <p className="text-[11.5px] text-[#78716C]">
                    Based on latest registration data
                  </p>
                </div>
              </div>

              <Link
                href="/voters"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#F0CEB3] bg-white px-3.5 py-1.5 text-xs font-bold text-[#C85014] shadow-2xs transition-colors hover:bg-[#FDF6F0]"
              >
                <span>View Details</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      )}
    </Card>
  );
}
