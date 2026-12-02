"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  ArrowUpRight,
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock,
  Download,
  FileSpreadsheet,
  FileText,
  Info,
  MapPin,
  Printer,
  Search,
  ShieldCheck,
  Users,
  type LucideIcon,
} from "lucide-react";
import { useDashboard } from "@/lib/context/DashboardContext";
import {
  PCMC_WARDS,
  SAMPLE_BOOTHS,
} from "@/lib/data/pcmc-data";
import type { PollingBooth, VoterRecord, WardRecord } from "@/lib/types/electoral";
import { formatIndianNumber } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";

type AnalyticsTab =
  | "overview"
  | "wards"
  | "booths"
  | "activity"
  | "reports";
type ReportCategory = "ward-roll" | "booth-readiness" | "loaded-voter-summary";
type ReportFormat = "csv" | "excel" | "pdf";
type ReportRow = Array<string | number>;

interface ReportData {
  title: string;
  headers: string[];
  rows: ReportRow[];
}

interface GeneratedReport extends ReportData {
  id: string;
  fileName: string;
  format: ReportFormat;
  generatedAt: string;
  scopeLabel: string;
}

const TABS: Array<{ id: AnalyticsTab; label: string }> = [
  { id: "overview", label: "Electoral Overview" },
  { id: "wards", label: "Ward Analytics" },
  { id: "booths", label: "Booth Analytics" },
  { id: "activity", label: "Audit & Activity" },
  { id: "reports", label: "Report Generation Studio" },
];

const AGE_GROUPS = [
  { label: "18–25", min: 18, max: 25 },
  { label: "26–40", min: 26, max: 40 },
  { label: "41–59", min: 41, max: 59 },
  { label: "60+", min: 60, max: Infinity },
];

const GENDER_GROUPS = [
  { id: "F", label: "Female", color: "#C85014" },
  { id: "M", label: "Male", color: "#D99A70" },
  { id: "O", label: "Other", color: "#8B8178" },
] as const;

const REPORT_LABELS: Record<ReportCategory, string> = {
  "ward-roll": "Ward roll summary",
  "booth-readiness": "Booth readiness snapshot",
  "loaded-voter-summary": "Loaded voter-record summary",
};

const MONTHS: Record<string, number> = {
  jan: 0,
  feb: 1,
  mar: 2,
  apr: 3,
  may: 4,
  jun: 5,
  jul: 6,
  aug: 7,
  sep: 8,
  oct: 9,
  nov: 10,
  dec: 11,
};

function toDateInputValue(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function dateKeyOffset(referenceDate: string, days: number): string | null {
  if (!referenceDate) return null;
  const [year, month, day] = referenceDate.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  date.setDate(date.getDate() + days);
  return toDateInputValue(date);
}

function parseLastUpdatedDate(
  value: string,
  referenceDate: string
): string | null {
  const trimmed = value.trim();
  if (!referenceDate) return null;

  if (/^(just now|today\b)/i.test(trimmed)) {
    return referenceDate;
  }
  if (/^yesterday\b/i.test(trimmed)) {
    return dateKeyOffset(referenceDate, -1);
  }

  const daysAgo = trimmed.match(/^(\d+)\s+days?\s+ago$/i);
  if (daysAgo) {
    return dateKeyOffset(referenceDate, -Number(daysAgo[1]));
  }

  const explicitDate = trimmed.match(/^(\d{1,2})\s+([a-z]{3})\s+(\d{4})$/i);
  if (explicitDate) {
    const month = MONTHS[explicitDate[2].toLowerCase()];
    if (month === undefined) return null;
    const parsed = new Date(
      Number(explicitDate[3]),
      month,
      Number(explicitDate[1])
    );
    if (
      parsed.getFullYear() !== Number(explicitDate[3]) ||
      parsed.getMonth() !== month ||
      parsed.getDate() !== Number(explicitDate[1])
    ) {
      return null;
    }
    return toDateInputValue(parsed);
  }

  return null;
}

function formatPercent(value: number, total: number): string {
  return total ? `${Math.round((value / total) * 100)}%` : "—";
}

function getVoterSummaryRows(voters: VoterRecord[]): ReportRow[] {
  const genderRows = GENDER_GROUPS.map((gender) => [
    "Gender",
    gender.label,
    voters.filter((voter) => voter.gender === gender.id).length,
  ]);
  const ageRows = AGE_GROUPS.map((group) => [
    "Age group",
    group.label,
    voters.filter(
      (voter) => voter.age >= group.min && voter.age <= group.max
    ).length,
  ]);
  const statuses = ["Verified", "Pending BLO Audit", "Form-8 Revision"] as const;
  const statusRows = statuses.map((status) => [
    "Record status",
    status,
    voters.filter((voter) => voter.status === status).length,
  ]);
  return [...genderRows, ...ageRows, ...statusRows];
}

function createReportData(
  category: ReportCategory,
  wards: WardRecord[],
  booths: PollingBooth[],
  voters: VoterRecord[]
): ReportData {
  if (category === "ward-roll") {
    return {
      title: REPORT_LABELS[category],
      headers: [
        "Ward No.",
        "Ward ID",
        "Ward Name",
        "Zone",
        "Registered Voters",
        "Verified Roll",
        "Pending BLO Audit",
        "Polling Booths",
        "SLA Compliance (%)",
      ],
      rows: wards.map((ward) => [
        ward.id,
        ward.code,
        ward.name,
        ward.zone,
        ward.totalElectors,
        ward.verifiedRoll,
        ward.pendingBloAudit,
        ward.boothsCount,
        ward.slaCompliance.toFixed(1),
      ]),
    };
  }

  if (category === "booth-readiness") {
    return {
      title: REPORT_LABELS[category],
      headers: [
        "Booth No.",
        "Ward",
        "Polling Station",
        "Electors",
        "Readiness",
        "AMF Compliant",
        "Ramp Available",
      ],
      rows: booths.map((booth) => [
        booth.boothNo,
        `W-${String(booth.wardId).padStart(2, "0")} ${booth.wardName}`,
        booth.name,
        booth.electorCount,
        booth.status,
        booth.amfCompliant ? "Yes" : "No",
        booth.rampAvailable ? "Yes" : "No",
      ]),
    };
  }

  return {
    title: REPORT_LABELS[category],
    headers: ["Measure", "Category", "Count"],
    rows: getVoterSummaryRows(voters),
  };
}

function escapeCsvValue(value: string | number): string {
  return `"${String(value).replace(/"/g, '""')}"`;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function escapeHtml(value: string): string {
  return escapeXml(value);
}

function downloadBlob(content: string, fileName: string, type: string): void {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function downloadCsv(report: ReportData, fileName: string): void {
  const lines = [
    report.headers.map(escapeCsvValue).join(","),
    ...report.rows.map((row) => row.map(escapeCsvValue).join(",")),
  ];
  downloadBlob(lines.join("\r\n"), fileName, "text/csv;charset=utf-8");
}

function downloadExcelXml(report: ReportData, fileName: string): void {
  const rows = [report.headers, ...report.rows];
  const xmlRows = rows
    .map(
      (row) =>
        `<Row>${row
          .map((cell) => {
            const isNumber = typeof cell === "number";
            return `<Cell><Data ss:Type="${isNumber ? "Number" : "String"}">${escapeXml(String(cell))}</Data></Cell>`;
          })
          .join("")}</Row>`
    )
    .join("");
  const workbook = `<?xml version="1.0" encoding="UTF-8"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
  <Worksheet ss:Name="Report"><Table>${xmlRows}</Table></Worksheet>
</Workbook>`;
  downloadBlob(
    workbook,
    fileName,
    "application/vnd.ms-excel;charset=utf-8"
  );
}

function printReport(report: ReportData, subtitle: string): boolean {
  const printWindow = window.open("", "_blank");
  if (!printWindow) return false;

  const header = report.headers
    .map((item) => `<th>${escapeHtml(item)}</th>`)
    .join("");
  const rows = report.rows
    .map(
      (row) =>
        `<tr>${row.map((cell) => `<td>${escapeHtml(String(cell))}</td>`).join("")}</tr>`
    )
    .join("");

  printWindow.document.write(`<!doctype html>
    <html>
      <head>
        <meta charset="utf-8" />
        <title>${escapeHtml(report.title)}</title>
        <style>
          body { font: 12px Arial, sans-serif; color: #292524; margin: 32px; }
          h1 { font-size: 20px; margin: 0 0 8px; }
          p { color: #57534e; margin: 0 0 20px; }
          table { border-collapse: collapse; width: 100%; }
          th, td { border: 1px solid #d6d3d1; padding: 8px; text-align: left; }
          th { background: #f5f1ec; }
          tr { break-inside: avoid; }
          @media print { body { margin: 12mm; } }
        </style>
      </head>
      <body>
        <h1>${escapeHtml(report.title)}</h1>
        <p>${escapeHtml(subtitle)}</p>
        <table><thead><tr>${header}</tr></thead><tbody>${rows}</tbody></table>
      </body>
    </html>`);
  printWindow.document.close();
  window.setTimeout(() => {
    printWindow.focus();
    printWindow.print();
  }, 250);
  return true;
}

function Panel({
  title,
  subtitle,
  children,
  className,
  action,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  className?: string;
  action?: ReactNode;
}) {
  return (
    <section
      className={cn(
        "min-w-0 border border-[#EAE4DC] bg-white p-4 sm:p-5",
        className
      )}
    >
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold text-[#1C1917]">{title}</h2>
          {subtitle && (
            <p className="mt-1 text-xs leading-relaxed text-[#78716C]">
              {subtitle}
            </p>
          )}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

function MetricTile({
  icon: Icon,
  label,
  value,
  detail,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  detail: string;
}) {
  return (
    <div className="border border-[#EAE4DC] bg-white p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold tracking-wide text-[#78716C] uppercase">
            {label}
          </p>
          <p className="mt-2 text-2xl font-extrabold tracking-tight text-[#1C1917] tabular-nums">
            {value}
          </p>
          <p className="mt-1 text-[11px] text-[#8C837A]">{detail}</p>
        </div>
        <Icon className="h-5 w-5 shrink-0 text-[#C85014]" aria-hidden="true" />
      </div>
    </div>
  );
}

function DataBar({
  value,
  max,
  color = "#C85014",
  label,
}: {
  value: number;
  max: number;
  color?: string;
  label: string;
}) {
  const width = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
  return (
    <div
      className="h-2 overflow-hidden bg-[#F0ECE7]"
      role="img"
      aria-label={`${label}: ${formatIndianNumber(value)}`}
    >
      <div
        className="h-full transition-[width]"
        style={{ width: `${width}%`, backgroundColor: color }}
      />
    </div>
  );
}

function EmptyDataState({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="flex min-h-40 flex-col items-center justify-center border border-dashed border-[#DED7CF] bg-[#FAF8F5] px-5 py-8 text-center">
      <Info className="h-5 w-5 text-[#9A6A45]" aria-hidden="true" />
      <p className="mt-2 text-sm font-semibold text-[#44403C]">{title}</p>
      <p className="mt-1 max-w-xl text-xs leading-relaxed text-[#78716C]">
        {description}
      </p>
    </div>
  );
}

export function ReportsAnalyticsWorkspace() {
  const {
    selectedWardId,
    setSelectedWardId,
    voters,
    showToast,
  } = useDashboard();

  const [activeTab, setActiveTab] = useState<AnalyticsTab>("overview");
  const [todayDate, setTodayDate] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [compareWardIds, setCompareWardIds] = useState<number[]>([]);
  const [boothSearch, setBoothSearch] = useState("");
  const [reportCategory, setReportCategory] =
    useState<ReportCategory>("ward-roll");
  const [reportFormat, setReportFormat] = useState<ReportFormat>("csv");
  const [selectedBoothId, setSelectedBoothId] = useState("all");
  const [generatedReports, setGeneratedReports] = useState<GeneratedReport[]>(
    []
  );

  useEffect(() => {
    const today = toDateInputValue(new Date());
    setTodayDate(today);
    setDateTo(today);
    setDateFrom(dateKeyOffset(today, -30) ?? today);
  }, []);

  const isDateRangeInvalid = Boolean(dateFrom && dateTo && dateFrom > dateTo);
  const scopedWards = useMemo(
    () =>
      selectedWardId === "all"
        ? PCMC_WARDS
        : PCMC_WARDS.filter((ward) => ward.id === selectedWardId),
    [selectedWardId]
  );

  const dateFilteredVoters = useMemo(() => {
    if (isDateRangeInvalid) return [];
    return voters.filter((voter) => {
      const lastUpdated = parseLastUpdatedDate(voter.lastUpdated, todayDate);
      if (!lastUpdated) return false;
      if (dateFrom && lastUpdated < dateFrom) return false;
      if (dateTo && lastUpdated > dateTo) return false;
      return true;
    });
  }, [voters, dateFrom, dateTo, todayDate, isDateRangeInvalid]);

  const scopedVoters = useMemo(
    () =>
      selectedWardId === "all"
        ? dateFilteredVoters
        : dateFilteredVoters.filter((voter) => voter.wardId === selectedWardId),
    [dateFilteredVoters, selectedWardId]
  );

  const totals = useMemo(
    () => ({
      electors: scopedWards.reduce((sum, ward) => sum + ward.totalElectors, 0),
      wards: scopedWards.length,
      booths: scopedWards.reduce((sum, ward) => sum + ward.boothsCount, 0),
      pending: scopedWards.reduce(
        (sum, ward) => sum + ward.pendingBloAudit,
        0
      ),
      verified: scopedWards.reduce((sum, ward) => sum + ward.verifiedRoll, 0),
    }),
    [scopedWards]
  );

  const genderCounts = useMemo(
    () =>
      GENDER_GROUPS.map((gender) => ({
        ...gender,
        count: scopedVoters.filter((voter) => voter.gender === gender.id).length,
      })),
    [scopedVoters]
  );

  const ageCounts = useMemo(
    () =>
      AGE_GROUPS.map((group) => ({
        ...group,
        count: scopedVoters.filter(
          (voter) => voter.age >= group.min && voter.age <= group.max
        ).length,
      })),
    [scopedVoters]
  );

  const scopedBooths = useMemo(
    () =>
      selectedWardId === "all"
        ? SAMPLE_BOOTHS
        : SAMPLE_BOOTHS.filter((booth) => booth.wardId === selectedWardId),
    [selectedWardId]
  );

  const filteredBooths = useMemo(() => {
    const query = boothSearch.trim().toLowerCase();
    if (!query) return scopedBooths;
    return scopedBooths.filter(
      (booth) =>
        booth.boothNo.toLowerCase().includes(query) ||
        booth.name.toLowerCase().includes(query) ||
        booth.wardName.toLowerCase().includes(query)
    );
  }, [boothSearch, scopedBooths]);

  const reportBoothChoices = useMemo(
    () =>
      selectedWardId === "all"
        ? SAMPLE_BOOTHS
        : SAMPLE_BOOTHS.filter((booth) => booth.wardId === selectedWardId),
    [selectedWardId]
  );

  const reportBooths = useMemo(
    () =>
      reportBoothChoices.filter(
        (booth) => selectedBoothId === "all" || booth.id === selectedBoothId
      ),
    [reportBoothChoices, selectedBoothId]
  );

  const currentReportData = useMemo(() => {
    return createReportData(
      reportCategory,
      scopedWards,
      reportBooths,
      scopedVoters
    );
  }, [reportCategory, scopedWards, reportBooths, scopedVoters]);

  const generatedScopeLabel =
    selectedWardId === "all"
      ? "All wards"
      : PCMC_WARDS.find((ward) => ward.id === selectedWardId)?.code ??
        "Selected ward";

  const handleWardScopeChange = (value: string) => {
    setSelectedWardId(value === "all" ? "all" : Number(value));
    setSelectedBoothId("all");
  };

  const getFileName = (
    category: ReportCategory,
    format: ReportFormat
  ): string => {
    const slug = REPORT_LABELS[category]
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    const extension = format === "excel" ? "xml" : format;
    return `pcmc-${slug}-${toDateInputValue(new Date())}.${extension}`;
  };

  const downloadReport = (report: GeneratedReport): boolean => {
    if (report.format === "csv") {
      downloadCsv(report, report.fileName);
      return true;
    }
    if (report.format === "excel") {
      downloadExcelXml(report, report.fileName);
      return true;
    }
    return printReport(
      report,
      `${report.scopeLabel} · Generated ${report.generatedAt}`
    );
  };

  const handleGenerateReport = () => {
    if (isDateRangeInvalid) {
      showToast("Choose a valid date range before generating a report.");
      return;
    }
    if (currentReportData.rows.length === 0) {
      showToast("No booth records are available for this report scope.");
      return;
    }

    const report: GeneratedReport = {
      ...currentReportData,
      id: `${Date.now()}`,
      fileName: getFileName(reportCategory, reportFormat),
      format: reportFormat,
      generatedAt: new Date().toLocaleString("en-IN"),
      scopeLabel: generatedScopeLabel,
    };

    if (!downloadReport(report)) {
      showToast("Allow pop-ups to open the print dialog and save a PDF.");
      return;
    }

    setGeneratedReports((current) => [report, ...current].slice(0, 10));
    showToast(`${report.title} generated.`);
  };

  const selectedComparisonWards = PCMC_WARDS.filter((ward) =>
    compareWardIds.includes(ward.id)
  );
  const comparisonMax = Math.max(
    1,
    ...selectedComparisonWards.map((ward) => ward.totalElectors)
  );
  const rankedWards = [...PCMC_WARDS]
    .sort((a, b) => b.totalElectors - a.totalElectors)
    .slice(0, 8);
  const maxPopulation = Math.max(
    1,
    ...scopedWards.map((ward) => ward.totalElectors)
  );

  const wardAmfCount = scopedWards.reduce(
    (sum, ward) => sum + ward.amfCompliantBooths,
    0
  );
  const wardBoothCount = totals.booths;
  const readyBoothCount = scopedBooths.filter(
    (booth) => booth.status === "Ready"
  ).length;
  const rampCount = scopedBooths.filter((booth) => booth.rampAvailable).length;
  const renderOverview = () => (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MetricTile
          icon={Users}
          label="Registered voters"
          value={formatIndianNumber(totals.electors)}
          detail="Current ward roll aggregate"
        />
        <MetricTile
          icon={MapPin}
          label="Wards in scope"
          value={formatIndianNumber(totals.wards)}
          detail={generatedScopeLabel}
        />
        <MetricTile
          icon={Building2}
          label="Polling booths"
          value={formatIndianNumber(totals.booths)}
          detail="Ward-level booth totals"
        />
        <MetricTile
          icon={Clock}
          label="Pending revisions"
          value={formatIndianNumber(totals.pending)}
          detail="Pending BLO audit aggregate"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <Panel
          title="Gender distribution"
          subtitle={`Counts from ${formatIndianNumber(scopedVoters.length)} loaded voter records matching the selected date range and ward.`}
          className="xl:col-span-6"
        >
          {scopedVoters.length === 0 ? (
            <EmptyDataState
              title="No loaded records match these filters"
              description="Try widening the date range or selecting all wards. This is a loaded-record sample, not a population-wide gender breakdown."
            />
          ) : (
            <>
              <div
                className="flex h-3 w-full overflow-hidden bg-[#F0ECE7]"
                role="img"
                aria-label={`Gender composition in ${scopedVoters.length} loaded voter records`}
              >
                {genderCounts.map((group) => (
                  <div
                    key={group.id}
                    style={{
                      width: `${(group.count / scopedVoters.length) * 100}%`,
                      backgroundColor: group.color,
                    }}
                  />
                ))}
              </div>
              <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
                {genderCounts.map((group) => (
                  <div
                    key={group.id}
                    className="border-l-2 pl-3"
                    style={{ borderColor: group.color }}
                  >
                    <p className="text-xs text-[#78716C]">{group.label}</p>
                    <p className="mt-1 text-lg font-bold text-[#1C1917] tabular-nums">
                      {formatIndianNumber(group.count)}
                    </p>
                    <p className="text-[11px] text-[#8C837A]">
                      {formatPercent(group.count, scopedVoters.length)} of
                      loaded records
                    </p>
                  </div>
                ))}
              </div>
            </>
          )}
        </Panel>

        <Panel
          title="Age groups"
          subtitle="Distribution from the same currently loaded voter records."
          className="xl:col-span-6"
        >
          {scopedVoters.length === 0 ? (
            <EmptyDataState
              title="No loaded records to group"
              description="Age-group totals are calculated from the voter records available in the current app session."
            />
          ) : (
            <div className="space-y-4">
              {ageCounts.map((group) => (
                <div key={group.label}>
                  <div className="mb-1.5 flex items-center justify-between gap-3 text-xs">
                    <span className="font-medium text-[#44403C]">
                      {group.label}
                    </span>
                    <span className="font-semibold text-[#1C1917] tabular-nums">
                      {formatIndianNumber(group.count)}{" "}
                      <span className="font-normal text-[#8C837A]">
                        ({formatPercent(group.count, scopedVoters.length)})
                      </span>
                    </span>
                  </div>
                  <DataBar
                    value={group.count}
                    max={scopedVoters.length}
                    label={`${group.label} age group`}
                  />
                </div>
              ))}
            </div>
          )}
        </Panel>

        <Panel
          title="Ward-wise voter population"
          subtitle="Ranked by the currently available ward roll totals."
          className="xl:col-span-7"
        >
          <div className="space-y-3">
            {[...scopedWards]
              .sort((a, b) => b.totalElectors - a.totalElectors)
              .slice(0, 10)
              .map((ward) => (
                <div
                  key={ward.id}
                  className="grid grid-cols-[68px_minmax(0,1fr)_auto] items-center gap-3"
                >
                  <span className="text-[11px] font-semibold text-[#57534E]">
                    {ward.code}
                  </span>
                  <DataBar
                    value={ward.totalElectors}
                    max={maxPopulation}
                    label={`${ward.code} voter population`}
                  />
                  <span className="text-xs font-semibold text-[#1C1917] tabular-nums">
                    {formatIndianNumber(ward.totalElectors)}
                  </span>
                </div>
              ))}
          </div>
        </Panel>

        <Panel
          title="Voter registration trends"
          subtitle="Historical snapshots are required to calculate change over time."
          className="xl:col-span-5"
        >
          <EmptyDataState
            title="Trend data is not connected"
            description="The available ward data is a current aggregate and loaded voter records contain last-updated labels only. No dated roll snapshots or registration-history endpoint is available, so a trend cannot be calculated reliably."
          />
        </Panel>
      </div>

      <div className="flex flex-col gap-2 border border-[#E7D7C8] bg-[#FBF6F1] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-2.5">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#9A4A1A]" />
          <p className="text-xs leading-relaxed text-[#65584F]">
            Date filters apply to loaded voter records using their last-updated
            labels. Ward totals are current aggregates and are not historical
            snapshots.
          </p>
        </div>
        <p className="shrink-0 text-xs font-semibold text-[#5F5147]">
          {formatIndianNumber(scopedVoters.length)} matching loaded records
        </p>
      </div>
    </div>
  );

  const renderWardAnalytics = () => (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <Panel
          title="Compare wards"
          subtitle="Choose up to four wards. Roll aggregates are sourced from the current ward dataset."
          className="xl:col-span-4"
        >
          <div className="max-h-[390px] space-y-1 overflow-y-auto pr-1">
            {PCMC_WARDS.map((ward) => {
              const checked = compareWardIds.includes(ward.id);
              const atLimit = compareWardIds.length >= 4 && !checked;
              return (
                <label
                  key={ward.id}
                  className={cn(
                    "flex cursor-pointer items-start gap-2.5 border-b border-[#F1ECE6] px-2 py-2.5 text-xs last:border-b-0",
                    atLimit && "cursor-not-allowed opacity-50"
                  )}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    disabled={atLimit}
                    onChange={() =>
                      setCompareWardIds((current) =>
                        checked
                          ? current.filter((id) => id !== ward.id)
                          : [...current, ward.id]
                      )
                    }
                    className="mt-0.5 accent-[#C85014]"
                  />
                  <span className="font-semibold text-[#44403C]">
                    {ward.code}
                  </span>
                  <span className="text-[#78716C]">{ward.name}</span>
                </label>
              );
            })}
          </div>
          <p className="mt-3 text-[11px] text-[#8C837A]">
            {compareWardIds.length} of 4 selected
          </p>
        </Panel>

        <Panel
          title="Voter population comparison"
          subtitle="Current total electors per selected ward."
          className="xl:col-span-8"
        >
          {selectedComparisonWards.length === 0 ? (
            <EmptyDataState
              title="Select wards to compare"
              description="Choose one to four wards from the list. The chart and detailed breakdown will update from their ward roll aggregates."
            />
          ) : (
            <div className="space-y-5">
              {selectedComparisonWards.map((ward) => (
                <div key={ward.id}>
                  <div className="mb-1.5 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#292524]">
                        {ward.code}
                      </p>
                      <p className="truncate text-[11px] text-[#78716C]">
                        {ward.name}
                      </p>
                    </div>
                    <p className="shrink-0 text-sm font-bold text-[#1C1917] tabular-nums">
                      {formatIndianNumber(ward.totalElectors)}
                    </p>
                  </div>
                  <DataBar
                    value={ward.totalElectors}
                    max={comparisonMax}
                    label={`${ward.name} total electors`}
                  />
                </div>
              ))}
            </div>
          )}
        </Panel>
      </div>

      <Panel
        title="Ward breakdown"
        subtitle="Verification, booth totals and loaded-record gender counts for selected wards."
      >
        {selectedComparisonWards.length === 0 ? (
          <p className="py-6 text-center text-sm text-[#78716C]">
            Select at least one ward above to view its detailed breakdown.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-xs">
              <thead className="border-b border-[#EAE4DC] bg-[#FAF8F5] text-[10px] font-bold tracking-wide text-[#78716C] uppercase">
                <tr>
                  <th className="px-3 py-3">Ward</th>
                  <th className="px-3 py-3 text-right">Voters</th>
                  <th className="px-3 py-3 text-right">Verified roll</th>
                  <th className="px-3 py-3 text-right">Pending audit</th>
                  <th className="px-3 py-3 text-right">Booths</th>
                  <th className="px-3 py-3">Loaded voter records F / M / O</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1ECE6]">
                {selectedComparisonWards.map((ward) => {
                  const recordCounts = GENDER_GROUPS.map(
                    (gender) =>
                      dateFilteredVoters.filter(
                        (voter) =>
                          voter.wardId === ward.id &&
                          voter.gender === gender.id
                      ).length
                  );
                  return (
                    <tr key={ward.id}>
                      <td className="px-3 py-3">
                        <span className="font-bold text-[#292524]">
                          {ward.code}
                        </span>
                        <span className="ml-2 text-[#78716C]">{ward.name}</span>
                      </td>
                      <td className="px-3 py-3 text-right font-semibold tabular-nums">
                        {formatIndianNumber(ward.totalElectors)}
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums">
                        {formatIndianNumber(ward.verifiedRoll)}
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums">
                        {formatIndianNumber(ward.pendingBloAudit)}
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums">
                        {formatIndianNumber(ward.boothsCount)}
                      </td>
                      <td className="px-3 py-3 text-[#57534E] tabular-nums">
                        {recordCounts.join(" / ")}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <Panel
        title="Highest voter populations"
        subtitle="Top eight wards ranked by current total-elector count."
      >
        <div className="grid grid-cols-1 gap-x-8 gap-y-4 md:grid-cols-2">
          {rankedWards.map((ward, index) => (
            <div
              key={ward.id}
              className="grid grid-cols-[30px_70px_minmax(0,1fr)_auto] items-center gap-2"
            >
              <span className="text-[11px] font-semibold text-[#9A6A45]">
                {String(index + 1).padStart(2, "0")}
              </span>
              <span className="text-[11px] font-semibold text-[#57534E]">
                {ward.code}
              </span>
              <DataBar
                value={ward.totalElectors}
                max={rankedWards[0]?.totalElectors ?? 1}
                label={`${ward.code} rank ${index + 1}`}
              />
              <span className="text-[11px] font-semibold text-[#292524] tabular-nums">
                {formatIndianNumber(ward.totalElectors)}
              </span>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );

  const renderBoothAnalytics = () => {
    const amfPercent = wardBoothCount
      ? Math.round((wardAmfCount / wardBoothCount) * 100)
      : 0;

    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <MetricTile
            icon={Building2}
            label="Polling booths"
            value={formatIndianNumber(totals.booths)}
            detail="Ward aggregate"
          />
          <MetricTile
            icon={FileSpreadsheet}
            label="Booth records loaded"
            value={formatIndianNumber(scopedBooths.length)}
            detail="Sample station records available"
          />
          <MetricTile
            icon={CheckCircle2}
            label="Ready stations"
            value={
              scopedBooths.length
                ? `${formatIndianNumber(readyBoothCount)} / ${formatIndianNumber(scopedBooths.length)}`
                : "—"
            }
            detail="Status on loaded booth records"
          />
          <MetricTile
            icon={ShieldCheck}
            label="AMF compliance"
            value={`${amfPercent}%`}
            detail={`${formatIndianNumber(wardAmfCount)} of ${formatIndianNumber(wardBoothCount)} ward aggregate booths`}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <Panel
            title="AMF compliance"
            subtitle="Ward-level aggregate values."
          >
            <div className="mb-2 flex items-center justify-between text-xs">
              <span className="text-[#57534E]">Compliant booths</span>
              <span className="font-semibold tabular-nums">
                {formatIndianNumber(wardAmfCount)} /{" "}
                {formatIndianNumber(wardBoothCount)}
              </span>
            </div>
            <DataBar
              value={wardAmfCount}
              max={wardBoothCount}
              label="AMF compliant booths"
            />
          </Panel>
          <Panel
            title="Polling station readiness"
            subtitle="Status values for loaded booth records only."
          >
            {scopedBooths.length ? (
              <>
                <div className="mb-2 flex items-center justify-between text-xs">
                  <span className="text-[#57534E]">Ready</span>
                  <span className="font-semibold tabular-nums">
                    {readyBoothCount} / {scopedBooths.length}
                  </span>
                </div>
                <DataBar
                  value={readyBoothCount}
                  max={scopedBooths.length}
                  label="Ready sample stations"
                />
              </>
            ) : (
              <p className="text-xs text-[#78716C]">
                No individual booth records are available in this ward scope.
              </p>
            )}
          </Panel>
          <Panel
            title="Accessibility"
            subtitle="Ramp availability on loaded booth records only."
          >
            {scopedBooths.length ? (
              <>
                <div className="mb-2 flex items-center justify-between text-xs">
                  <span className="text-[#57534E]">Ramp available</span>
                  <span className="font-semibold tabular-nums">
                    {rampCount} / {scopedBooths.length}
                  </span>
                </div>
                <DataBar
                  value={rampCount}
                  max={scopedBooths.length}
                  color="#8C7665"
                  label="Ramp availability in loaded booth records"
                />
              </>
            ) : (
              <p className="text-xs text-[#78716C]">
                Accessibility details are unavailable for this ward scope.
              </p>
            )}
          </Panel>
        </div>

        <Panel
          title="Booth performance"
          subtitle={`Searchable booth records currently loaded: ${scopedBooths.length}. Ward aggregate totals may include booths whose individual records are not yet available.`}
          action={
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[#9CA3AF]" />
              <input
                type="search"
                value={boothSearch}
                onChange={(event) => setBoothSearch(event.target.value)}
                aria-label="Search booth records"
                placeholder="Search booth or station..."
                className="h-9 w-full border border-[#E6DFD6] bg-white pl-9 pr-3 text-xs text-[#292524] placeholder:text-[#9A9188] focus:border-[#C85014] focus:outline-none"
              />
            </div>
          }
        >
          {filteredBooths.length === 0 ? (
            <EmptyDataState
              title="No booth records match this scope"
              description="Individual booth records are available for only a subset of wards in the current application dataset."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] text-left text-xs">
                <thead className="border-b border-[#EAE4DC] bg-[#FAF8F5] text-[10px] font-bold tracking-wide text-[#78716C] uppercase">
                  <tr>
                    <th className="px-3 py-3">Booth</th>
                    <th className="px-3 py-3">Ward</th>
                    <th className="px-3 py-3">Polling station</th>
                    <th className="px-3 py-3 text-right">Voters</th>
                    <th className="px-3 py-3">Readiness</th>
                    <th className="px-3 py-3">AMF</th>
                    <th className="px-3 py-3">Ramp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1ECE6]">
                  {filteredBooths.map((booth) => (
                    <tr key={booth.id}>
                      <td className="px-3 py-3 font-semibold text-[#292524]">
                        {booth.boothNo}
                      </td>
                      <td className="px-3 py-3 text-[#57534E]">
                        W-{String(booth.wardId).padStart(2, "0")}
                      </td>
                      <td className="px-3 py-3 text-[#44403C]">
                        {booth.name}
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums">
                        {formatIndianNumber(booth.electorCount)}
                      </td>
                      <td className="px-3 py-3">
                        <span
                          className={cn(
                            "inline-flex items-center gap-1.5",
                            booth.status === "Ready"
                              ? "text-[#287344]"
                              : "text-[#A35B13]"
                          )}
                        >
                          <span
                            className={cn(
                              "h-1.5 w-1.5",
                              booth.status === "Ready"
                                ? "bg-[#34834F]"
                                : "bg-[#C47A27]"
                            )}
                          />
                          {booth.status}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-[#57534E]">
                        {booth.amfCompliant ? "Compliant" : "Needs attention"}
                      </td>
                      <td className="px-3 py-3 text-[#57534E]">
                        {booth.rampAvailable ? "Available" : "Unavailable"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="mt-3 text-[11px] text-[#8C837A]">
            AMF total above uses ward aggregates; individual AMF and ramp
            metrics in this table use the loaded booth records.
          </p>
        </Panel>
      </div>
    );
  };

  const renderActivity = () => (
    <div className="space-y-4">
      <Panel
        title="Audit & activity"
        subtitle="Record-level audit events, operator actions and form-processing history."
      >
        <EmptyDataState
          title="No audit event source is configured"
          description="The current app has no audit-log database table or API endpoint. Voter records expose a last-updated label, but do not record who changed a record, what changed, or a persisted Form 6/7/8 event. No activity entries are fabricated here."
        />
      </Panel>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {[
          ["Operator activity", "Operator action events are not persisted."],
          ["Voter changes", "No before/after record history is available."],
          ["Forms 6 / 7 / 8", "Workflow event logs are not connected."],
        ].map(([title, detail]) => (
          <div
            key={title}
            className="border border-[#EAE4DC] bg-white p-4"
          >
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-[#9A6A45]" />
              <h3 className="text-xs font-bold text-[#292524]">{title}</h3>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#78716C]">
              {detail}
            </p>
          </div>
        ))}
      </div>
    </div>
  );

  const renderReportStudio = () => {
    const applicableRange =
      reportCategory === "loaded-voter-summary"
        ? `${dateFrom || "Any date"} to ${dateTo || "Any date"}`
        : "Current snapshot — no historical ward/booth data";

    return (
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className="space-y-4 xl:col-span-7">
          <Panel
            title="Configure report"
            subtitle="Generate a file from the data currently available in VoterCore."
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-[#57534E]">
                  Report category
                </span>
                <select
                  value={reportCategory}
                  onChange={(event) =>
                    setReportCategory(event.target.value as ReportCategory)
                  }
                  className="h-10 w-full border border-[#E6DFD6] bg-white px-3 text-xs text-[#292524] focus:border-[#C85014] focus:outline-none"
                >
                  <option value="ward-roll">Ward roll summary</option>
                  <option value="booth-readiness">
                    Booth readiness snapshot
                  </option>
                  <option value="loaded-voter-summary">
                    Loaded voter-record summary
                  </option>
                  <option value="audit" disabled>
                    Audit activity (no source configured)
                  </option>
                </select>
              </label>

              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-[#57534E]">
                  Ward
                </span>
                <select
                  value={selectedWardId}
                  onChange={(event) => handleWardScopeChange(event.target.value)}
                  className="h-10 w-full border border-[#E6DFD6] bg-white px-3 text-xs text-[#292524] focus:border-[#C85014] focus:outline-none"
                >
                  <option value="all">All wards</option>
                  {PCMC_WARDS.map((ward) => (
                    <option key={ward.id} value={ward.id}>
                      {ward.code} — {ward.name}
                    </option>
                  ))}
                </select>
              </label>

              {reportCategory === "booth-readiness" && (
                <label className="block">
                  <span className="mb-1.5 block text-xs font-semibold text-[#57534E]">
                    Booth
                  </span>
                  <select
                    value={selectedBoothId}
                    onChange={(event) => setSelectedBoothId(event.target.value)}
                    className="h-10 w-full border border-[#E6DFD6] bg-white px-3 text-xs text-[#292524] focus:border-[#C85014] focus:outline-none"
                  >
                    <option value="all">All available booth records</option>
                    {reportBoothChoices.map((booth) => (
                      <option key={booth.id} value={booth.id}>
                        {booth.boothNo} — {booth.name}
                      </option>
                    ))}
                  </select>
                  {reportBoothChoices.length === 0 && (
                    <span className="mt-1 block text-[11px] text-[#9A4A1A]">
                      No individual booth records exist in this ward scope.
                    </span>
                  )}
                </label>
              )}

              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-[#57534E]">
                  Output format
                </span>
                <select
                  value={reportFormat}
                  onChange={(event) =>
                    setReportFormat(event.target.value as ReportFormat)
                  }
                  className="h-10 w-full border border-[#E6DFD6] bg-white px-3 text-xs text-[#292524] focus:border-[#C85014] focus:outline-none"
                >
                  <option value="csv">CSV</option>
                  <option value="excel">Excel XML (opens in Excel)</option>
                  <option value="pdf">PDF via print dialog</option>
                </select>
              </label>
            </div>

            <div className="mt-4 flex items-start gap-2 border border-[#EAE4DC] bg-[#FAF8F5] p-3">
              <CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-[#9A6A45]" />
              <div>
                <p className="text-xs font-semibold text-[#44403C]">
                  Date range: {applicableRange}
                </p>
                <p className="mt-1 text-[11px] leading-relaxed text-[#78716C]">
                  Date range filters loaded voter records only. Ward and booth
                  sources have no historical snapshots, so their reports
                  export the current available data.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleGenerateReport}
              disabled={
                isDateRangeInvalid ||
                (reportCategory === "booth-readiness" &&
                  currentReportData.rows.length === 0)
              }
              className="mt-4 inline-flex h-10 items-center justify-center gap-2 bg-[#C85014] px-4 text-xs font-bold text-white transition-colors hover:bg-[#A94312] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Download className="h-4 w-4" />
              Generate {reportFormat === "pdf" ? "PDF" : "Report"}
            </button>
          </Panel>

          <Panel
            title="Previously generated reports"
            subtitle="Download history is kept for this browser session only; no report-history API is configured."
          >
            {generatedReports.length === 0 ? (
              <p className="border border-dashed border-[#DED7CF] bg-[#FAF8F5] px-4 py-8 text-center text-xs text-[#78716C]">
                Generated reports will appear here during this session.
              </p>
            ) : (
              <ul className="divide-y divide-[#F1ECE6]">
                {generatedReports.map((report) => (
                  <li
                    key={report.id}
                    className="flex flex-col gap-3 py-3 first:pt-0 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-[#292524]">
                        {report.title}
                      </p>
                      <p className="mt-1 text-[11px] text-[#78716C]">
                        {report.scopeLabel} · {report.rows.length} rows ·{" "}
                        {report.format.toUpperCase()} · {report.generatedAt}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (!downloadReport(report)) {
                          showToast(
                            "Allow pop-ups to open the print dialog and save a PDF."
                          );
                        }
                      }}
                      className="inline-flex h-8 shrink-0 items-center justify-center gap-1.5 border border-[#E0D7CE] px-3 text-xs font-semibold text-[#57483D] transition-colors hover:bg-[#FAF8F5]"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Download again
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>

        <Panel
          title="Report preview"
          subtitle={`${currentReportData.title} · ${generatedScopeLabel} · ${currentReportData.rows.length} rows`}
          className="xl:col-span-5"
          action={
            reportFormat === "pdf" ? (
              <Printer className="h-4 w-4 text-[#8C837A]" aria-hidden="true" />
            ) : reportFormat === "excel" ? (
              <FileSpreadsheet
                className="h-4 w-4 text-[#8C837A]"
                aria-hidden="true"
              />
            ) : (
              <FileText className="h-4 w-4 text-[#8C837A]" aria-hidden="true" />
            )
          }
        >
          {currentReportData.rows.length === 0 ? (
            <EmptyDataState
              title="Nothing to preview"
              description="No booth records are available for the selected ward and booth scope."
            />
          ) : (
            <>
              <div className="max-h-[420px] overflow-auto border border-[#EAE4DC]">
                <table className="w-full min-w-[500px] text-left text-[11px]">
                  <thead className="sticky top-0 border-b border-[#EAE4DC] bg-[#FAF8F5] font-bold text-[#57534E]">
                    <tr>
                      {currentReportData.headers.map((header) => (
                        <th key={header} className="px-3 py-2.5">
                          {header}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1ECE6]">
                    {currentReportData.rows.slice(0, 12).map((row, index) => (
                      <tr key={`${index}-${String(row[0])}`}>
                        {row.map((cell, cellIndex) => (
                          <td
                            key={`${index}-${cellIndex}`}
                            className="px-3 py-2 text-[#44403C]"
                          >
                            {typeof cell === "number"
                              ? formatIndianNumber(cell)
                              : cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {currentReportData.rows.length > 12 && (
                <p className="mt-2 text-[11px] text-[#78716C]">
                  Previewing 12 of {currentReportData.rows.length} rows.
                </p>
              )}
            </>
          )}
        </Panel>
      </div>
    );
  };

  const activePanel = {
    overview: renderOverview,
    wards: renderWardAnalytics,
    booths: renderBoothAnalytics,
    activity: renderActivity,
    reports: renderReportStudio,
  }[activeTab]();

  return (
    <div className="space-y-5">
      <header className="border border-[#EAE4DC] bg-white p-4 sm:p-6">
        <div className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
          <div className="max-w-2xl">
            <p className="text-[10px] font-bold tracking-[0.16em] text-[#A65A2B] uppercase">
              PCMC · Electoral administration
            </p>
            <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-[#1C1917] sm:text-3xl">
              Electoral Intelligence Centre
            </h1>
            <p className="mt-2 text-sm text-[#78716C]">
              Electoral data insights, administrative monitoring and reporting.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:w-[510px]">
            <label className="block">
              <span className="mb-1 block text-[10px] font-bold tracking-wide text-[#78716C] uppercase">
                Ward scope
              </span>
              <span className="relative block">
                <MapPin className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[#9A4A1A]" />
                <select
                  aria-label="Electoral analytics ward scope"
                  value={selectedWardId}
                  onChange={(event) =>
                    handleWardScopeChange(event.target.value)
                  }
                  className="h-10 w-full appearance-none border border-[#E6DFD6] bg-white py-2 pr-8 pl-9 text-xs font-medium text-[#292524] focus:border-[#C85014] focus:outline-none"
                >
                  <option value="all">All wards — PCMC</option>
                  {PCMC_WARDS.map((ward) => (
                    <option key={ward.id} value={ward.id}>
                      {ward.code} — {ward.name}
                    </option>
                  ))}
                </select>
              </span>
            </label>

            <div>
              <span className="mb-1 block text-[10px] font-bold tracking-wide text-[#78716C] uppercase">
                Last updated range
              </span>
              <div className="grid grid-cols-2 gap-2">
                <label className="relative">
                  <span className="sr-only">From date</span>
                  <CalendarDays className="pointer-events-none absolute top-2.5 left-2.5 h-3.5 w-3.5 text-[#9A6A45]" />
                  <input
                    type="date"
                    value={dateFrom}
                    max={dateTo || undefined}
                    onChange={(event) => setDateFrom(event.target.value)}
                    aria-label="Filter from date"
                    className="h-10 w-full border border-[#E6DFD6] bg-white py-2 pr-1 pl-8 text-[11px] text-[#44403C] focus:border-[#C85014] focus:outline-none"
                  />
                </label>
                <label className="relative">
                  <span className="sr-only">To date</span>
                  <CalendarDays className="pointer-events-none absolute top-2.5 left-2.5 h-3.5 w-3.5 text-[#9A6A45]" />
                  <input
                    type="date"
                    value={dateTo}
                    min={dateFrom || undefined}
                    onChange={(event) => setDateTo(event.target.value)}
                    aria-label="Filter to date"
                    className="h-10 w-full border border-[#E6DFD6] bg-white py-2 pr-1 pl-8 text-[11px] text-[#44403C] focus:border-[#C85014] focus:outline-none"
                  />
                </label>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-3 border-t border-[#F0ECE7] pt-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2 text-[11px] leading-relaxed text-[#78716C]">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#9A6A45]" />
            <p>
              Date range filters currently loaded voter records only; population
              and booth totals are current aggregates.
              {isDateRangeInvalid && (
                <span className="ml-1 font-semibold text-[#B42318]">
                  Select a valid range.
                </span>
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActiveTab("reports")}
            className="inline-flex h-9 shrink-0 items-center justify-center gap-2 bg-[#C85014] px-3.5 text-xs font-bold text-white transition-colors hover:bg-[#A94312]"
          >
            <ArrowUpRight className="h-4 w-4" />
            Export Centre
          </button>
        </div>
      </header>

      <nav
        aria-label="Electoral analytics sections"
        role="tablist"
        className="flex overflow-x-auto border-b border-[#E0D8CF] bg-white"
      >
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            id={`analytics-tab-${tab.id}`}
            aria-selected={activeTab === tab.id}
            aria-controls={`analytics-panel-${tab.id}`}
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              "relative min-h-12 shrink-0 px-4 text-xs font-semibold whitespace-nowrap transition-colors sm:px-5",
              activeTab === tab.id
                ? "text-[#B84912] after:absolute after:right-4 after:bottom-0 after:left-4 after:h-[2px] after:bg-[#C85014] sm:after:right-5 sm:after:left-5"
                : "text-[#71665D] hover:bg-[#FAF8F5] hover:text-[#292524]"
            )}
          >
            {tab.label}
          </button>
        ))}
      </nav>

      <main
        id={`analytics-panel-${activeTab}`}
        role="tabpanel"
        aria-labelledby={`analytics-tab-${activeTab}`}
        className="min-w-0"
      >
        {activePanel}
      </main>

      <footer className="flex flex-col gap-1 border-t border-[#EAE4DC] pt-3 text-[10px] text-[#8C837A] sm:flex-row sm:items-center sm:justify-between">
        <span>
          Analytics scope: {generatedScopeLabel} ·{" "}
          {formatIndianNumber(scopedVoters.length)} loaded voter records in date
          range
        </span>
        <span>Ward totals and loaded records use separate source datasets.</span>
      </footer>
    </div>
  );
}
