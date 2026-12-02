"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight, BarChart3, Users } from "lucide-react";
import { Card } from "@/components/ui/Card";
import {
  PCMC_WARDS,
  VOTER_DISTRIBUTION_SEGMENTS,
} from "@/lib/data/pcmc-data";
import { formatIndianNumber } from "@/lib/utils/format";
import { useDashboard } from "@/lib/context/DashboardContext";
import type { VoterDistributionSegment } from "@/lib/types/electoral";
import { cn } from "@/lib/utils/cn";

const TOTAL_PCMC_ELECTORS = PCMC_WARDS.reduce(
  (sum, w) => sum + w.totalElectors,
  0
);

function polarToCartesian(cx: number, cy: number, radius: number, angleDeg: number) {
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
  const outerStart = polarToCartesian(cx, cy, outerRadius, startAngle);
  const outerEnd = polarToCartesian(cx, cy, outerRadius, endAngle);
  const innerStart = polarToCartesian(cx, cy, innerRadius, endAngle);
  const innerEnd = polarToCartesian(cx, cy, innerRadius, startAngle);
  const largeArc = endAngle - startAngle > 180 ? 1 : 0;

  return [
    `M ${outerStart.x.toFixed(2)} ${outerStart.y.toFixed(2)}`,
    `A ${outerRadius} ${outerRadius} 0 ${largeArc} 1 ${outerEnd.x.toFixed(2)} ${outerEnd.y.toFixed(2)}`,
    `L ${innerStart.x.toFixed(2)} ${innerStart.y.toFixed(2)}`,
    `A ${innerRadius} ${innerRadius} 0 ${largeArc} 0 ${innerEnd.x.toFixed(2)} ${innerEnd.y.toFixed(2)}`,
    "Z",
  ].join(" ");
}

function buildDistributionSegments(scopeTotal: number) {
  let cumulative = 0;
  let remainingCount = scopeTotal;

  return VOTER_DISTRIBUTION_SEGMENTS.map((seg, index) => {
    const startAngle = (cumulative / 100) * 360;
    cumulative += seg.percentage;
    const endAngle = (cumulative / 100) * 360;
    const midAngle = (startAngle + endAngle) / 2;

    const count =
      index === VOTER_DISTRIBUTION_SEGMENTS.length - 1
        ? remainingCount
        : Math.round((scopeTotal * seg.percentage) / 100);
    remainingCount -= count;

    return {
      ...seg,
      count,
      startAngle,
      endAngle,
      midAngle,
    };
  });
}

export function VoterDistributionCard() {
  const { selectedWard } = useDashboard();
  const [hoveredId, setHoveredId] = useState<
    VoterDistributionSegment["id"] | null
  >(null);

  const scopeTotal = selectedWard
    ? selectedWard.totalElectors
    : TOTAL_PCMC_ELECTORS;

  const segmentsWithCounts = useMemo(
    () => buildDistributionSegments(scopeTotal),
    [scopeTotal]
  );

  const activeSegment =
    segmentsWithCounts.find((s) => s.id === hoveredId) ?? null;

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
              : "all 32 PCMC wards"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {segmentsWithCounts.map((seg) => (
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
          ))}
        </div>
      </div>

      {/* Main 2-Column Structure matching reference */}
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
              {segmentsWithCounts.map((seg) => {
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
            {segmentsWithCounts.map((seg) => {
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
    </Card>
  );
}
