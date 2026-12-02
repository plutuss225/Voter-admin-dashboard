"use client";

import { useMemo, useState } from "react";
import { Building2, CheckCircle2, ClipboardCheck, Users } from "lucide-react";
import { PCMC_WARDS } from "@/lib/data/pcmc-data";
import { formatIndianNumber } from "@/lib/utils/format";

const COLOR_GROUPS = [
  { label: "Chocolate", color: "#7C4A32" },
  { label: "Orange", color: "#F97316" },
  { label: "Blue", color: "#3B82F6" },
  { label: "Violet", color: "#8B5CF6" },
  { label: "Pink", color: "#EC4899" },
] as const;

const BASE_SHARES = [24, 20, 22, 19, 15];

const STATS = [
  {
    label: "Registered Electors",
    value: PCMC_WARDS.reduce((sum, ward) => sum + ward.totalElectors, 0),
    icon: Users,
  },
  {
    label: "Verified Roll",
    value: PCMC_WARDS.reduce((sum, ward) => sum + ward.verifiedRoll, 0),
    icon: CheckCircle2,
  },
  {
    label: "Pending BLO Audit",
    value: PCMC_WARDS.reduce((sum, ward) => sum + ward.pendingBloAudit, 0),
    icon: ClipboardCheck,
  },
  {
    label: "Polling Booths",
    value: PCMC_WARDS.reduce((sum, ward) => sum + ward.boothsCount, 0),
    icon: Building2,
  },
] as const;

export function ReportsSummaryWorkspace() {
  const [selectedWardId, setSelectedWardId] = useState<"all" | number>("all");
  const [selectedDate, setSelectedDate] = useState("2026-12-02");

  const distribution = useMemo(() => {
    const wards =
      selectedWardId === "all"
        ? PCMC_WARDS
        : PCMC_WARDS.filter((ward) => ward.id === selectedWardId);

    return COLOR_GROUPS.map((group, groupIndex) => {
      const count = wards.reduce((sum, ward) => {
        const shift = ((ward.id + groupIndex * 3) % 5) - 2;
        const share = BASE_SHARES[groupIndex] + shift * 0.45;
        return sum + Math.round((ward.totalElectors * share) / 100);
      }, 0);

      return { ...group, count };
    });
  }, [selectedWardId]);

  const maxCount = Math.max(...distribution.map((group) => group.count), 1);
  const axisMax = Math.ceil(maxCount / 100000) * 100000;
  const axisTicks = [4, 3, 2, 1, 0].map(
    (step) => (axisMax / 4) * step
  );

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {STATS.map((stat) => {
          const Icon = stat.icon;
          return (
            <section
              key={stat.label}
              className="rounded-2xl border border-[#E7E1D8] bg-white p-5 shadow-[0_8px_24px_rgba(92,74,54,0.04)]"
            >
              <div className="flex items-center justify-between">
                <p className="text-[12px] font-semibold text-[#78716C]">
                  {stat.label}
                </p>
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FDF0E6] text-[#C85014]">
                  <Icon className="h-[18px] w-[18px]" strokeWidth={1.9} />
                </span>
              </div>
              <p className="mt-4 text-[27px] font-bold tracking-tight text-[#292524]">
                {formatIndianNumber(stat.value)}
              </p>
            </section>
          );
        })}
      </div>

      <section className="rounded-2xl border border-[#E7E1D8] bg-white p-5 shadow-[0_8px_24px_rgba(92,74,54,0.04)] sm:p-6">
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-[15px] font-bold text-[#292524]">
              Elector Distribution by Color Code
            </h2>
            <p className="mt-1 text-[12px] text-[#78716C]">
              Number of voters assigned to each color group
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-2 text-[12px] font-semibold text-[#57534E]">
              Ward
              <select
                value={selectedWardId}
                onChange={(event) =>
                  setSelectedWardId(
                    event.target.value === "all"
                      ? "all"
                      : Number(event.target.value)
                  )
                }
                className="h-9 min-w-[190px] rounded-lg border border-[#DDD5CB] bg-white px-3 text-[12px] font-medium text-[#292524] outline-none focus:border-[#C85014]"
              >
                <option value="all">All Wards</option>
                {PCMC_WARDS.map((ward) => (
                  <option key={ward.id} value={ward.id}>
                    Ward {ward.id} - {ward.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex items-center gap-2 text-[12px] font-semibold text-[#57534E]">
              As on date
              <input
                type="date"
                value={selectedDate}
                onChange={(event) => setSelectedDate(event.target.value)}
                className="h-9 rounded-lg border border-[#DDD5CB] bg-white px-3 text-[12px] font-medium text-[#292524] outline-none focus:border-[#C85014]"
              />
            </label>
          </div>
        </div>

        <div className="flex h-[320px]">
          <div className="flex w-[58px] flex-col justify-between pb-[40px] pr-2 text-right text-[10px] font-medium text-[#A8A29E]">
            {axisTicks.map((tick) => (
              <span key={tick}>
                {tick === 0 ? "0" : formatIndianNumber(Math.round(tick))}
              </span>
            ))}
          </div>

          <div className="relative flex min-w-0 flex-1 items-end border-b border-l border-[#DDD5CB]">
            <div className="pointer-events-none absolute inset-0 bottom-[40px] flex flex-col justify-between">
              {[0, 1, 2, 3, 4].map((line) => (
                <div
                  key={line}
                  className="border-t border-dashed border-[#EEE8E1]"
                />
              ))}
            </div>

            <div className="relative z-10 flex h-[280px] w-full items-end gap-3 px-3 sm:gap-8 sm:px-8">
              {distribution.map((group) => (
                <div
                  key={group.label}
                  className="flex h-full min-w-0 flex-1 items-end justify-center"
                >
                  <div className="flex h-full w-full max-w-[92px] flex-col justify-end">
                    <p className="mb-2 text-center text-[11px] font-bold text-[#57534E]">
                      {formatIndianNumber(group.count)}
                    </p>
                    <div
                      className="w-full rounded-t-lg transition-[height]"
                      style={{
                        height: `${Math.max(
                          (group.count / axisMax) * 240,
                          8
                        )}px`,
                        backgroundColor: group.color,
                      }}
                      title={`${group.label}: ${formatIndianNumber(group.count)} voters`}
                    />
                    <p className="mt-3 h-[40px] text-center text-[11px] font-semibold text-[#57534E]">
                      {group.label}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
        <p className="-mt-1 text-center text-[11px] font-semibold text-[#78716C]">
          Voter Color Group
        </p>
      </section>
    </div>
  );
}
