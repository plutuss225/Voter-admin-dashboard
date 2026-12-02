"use client";

import {
  BarChart3,
  CheckCircle2,
  Clock,
  Download,
  FileSpreadsheet,
  Users,
} from "lucide-react";
import { Card } from "@/components/ui/Card";
import { PCMC_WARDS } from "@/lib/data/pcmc-data";
import { downloadWardsCsv, formatIndianNumber } from "@/lib/utils/format";
import { useDashboard } from "@/lib/context/DashboardContext";

const REPORT_TEMPLATES = [
  {
    id: "rep-1",
    title: "Integrated Ward-Wise Final Roll Summary (2024)",
    description:
      "Complete 32-ward elector totals, verified roll status, and gender ratio breakdown.",
    badge: "Updated Today, 11:45 AM",
    filename: "pcmc-integrated-ward-roll-2024.csv",
  },
  {
    id: "rep-2",
    title: "Form-6 / Form-7 / Form-8 SLA Compliance Audit",
    description:
      "Pending BLO field verifications and turnaround metrics across Zones A–D.",
    badge: "94.2% Within SLA",
    filename: "pcmc-form-sla-audit-2024.csv",
  },
  {
    id: "rep-3",
    title: "Polling Station AMF & Accessibility Readiness",
    description:
      "Booth-level Assured Minimum Facilities (AMF) compliance for 1,894 polling booths.",
    badge: "98.4% Compliant",
    filename: "pcmc-amf-readiness-2024.csv",
  },
];

export default function ReportsPage() {
  const { showToast } = useDashboard();

  const totalElectors = PCMC_WARDS.reduce((s, w) => s + w.totalElectors, 0);
  const totalPending = PCMC_WARDS.reduce((s, w) => s + w.pendingBloAudit, 0);

  return (
    <div className="space-y-6">
      <Card className="p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FDF0E6] text-[#D9581A]">
              <BarChart3 className="h-5.5 w-5.5" />
            </div>
            <div>
              <h1 className="text-lg font-extrabold tracking-tight text-[#1C1917] sm:text-xl">
                Reports &amp; Electoral Analytics
              </h1>
              <p className="mt-0.5 text-[13px] text-[#78716C]">
                Download official ERO audit exports and monitor ward-level SLA
                performance across Pimpri-Chinchwad.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              downloadWardsCsv(PCMC_WARDS, "pcmc-full-audit-export-2024.csv");
              showToast("Downloaded complete 32-ward audit CSV.");
            }}
            className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#EC6608] px-4 text-[13px] font-bold text-white shadow-xs transition-colors hover:bg-[#D45516]"
          >
            <Download className="h-4 w-4" />
            <span>Export Full Audit</span>
          </button>
        </div>

        {/* 4 Warm Peach Square KPI Tiles */}
        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex items-center gap-3 rounded-none border border-[#F6DFCE] bg-[#FDF4EC] px-3.5 py-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-none bg-[#FDE4CF] text-[#D9581A]">
              <Users className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-lg font-extrabold leading-tight text-[#1C1917] tabular-nums xl:text-xl">
                {formatIndianNumber(totalElectors)}
              </p>
              <p className="truncate text-[11.5px] font-medium text-[#78716C]">
                Total Roll Coverage
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-none border border-[#F6DFCE] bg-[#FDF4EC] px-3.5 py-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-none bg-[#FDE4CF] text-[#D9581A]">
              <Clock className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-lg font-extrabold leading-tight text-[#1C1917] tabular-nums xl:text-xl">
                {formatIndianNumber(totalPending)}
              </p>
              <p className="truncate text-[11.5px] font-medium text-[#78716C]">
                Active BLO Revisions
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-none border border-[#F6DFCE] bg-[#FDF4EC] px-3.5 py-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-none bg-[#FDE4CF] text-[#D9581A]">
              <FileSpreadsheet className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-lg font-extrabold leading-tight text-[#1C1917] tabular-nums xl:text-xl">
                {REPORT_TEMPLATES.length}
              </p>
              <p className="truncate text-[11.5px] font-medium text-[#78716C]">
                Official Audit Exports
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-none border border-[#E6E9DF] bg-[#F8FBF5] px-3.5 py-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-none bg-[#66BB33] text-white">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-lg font-extrabold leading-tight text-[#1C1917] tabular-nums xl:text-xl">
                94.2%
              </p>
              <p className="truncate text-[11.5px] font-medium text-[#78716C]">
                Avg. SLA Turnaround
              </p>
            </div>
          </div>
        </div>

        {/* Reports Table */}
        <div className="mt-5 overflow-hidden rounded-xl border border-[#EAE4DC]">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-[13px]">
              <thead className="border-b border-[#EAE4DC] bg-[#FAF8F5] text-xs font-bold whitespace-nowrap text-[#57534E]">
                <tr>
                  <th className="px-4 py-3">Sr. No.</th>
                  <th className="px-4 py-3">Report Title</th>
                  <th className="px-4 py-3">Description</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2ECE5] bg-white">
                {REPORT_TEMPLATES.map((report, index) => (
                  <tr
                    key={report.id}
                    className="transition-colors hover:bg-[#FAF8F5]"
                  >
                    <td className="px-4 py-3.5 align-middle font-medium whitespace-nowrap text-[#57534E] tabular-nums">
                      {index + 1}
                    </td>
                    <td className="px-4 py-3.5 align-middle font-bold whitespace-nowrap text-[#1C1917]">
                      {report.title}
                    </td>
                    <td className="px-4 py-3.5 align-middle text-[#57534E]">
                      {report.description}
                    </td>
                    <td className="px-4 py-3.5 align-middle whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E6F7ED] px-2.5 py-0.5 text-[11.5px] font-semibold text-[#15803D]">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#16A34A]" />
                        {report.badge}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right align-middle whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => {
                          downloadWardsCsv(PCMC_WARDS, report.filename);
                          showToast(`Downloaded ${report.filename}`);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#F0CEB3] bg-[#FDF4EC] px-3 py-1 text-xs font-semibold whitespace-nowrap text-[#C85014] transition-colors hover:bg-[#FDE4CF]"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>Download CSV</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </Card>
    </div>
  );
}
