import type { WardRecord } from "@/lib/types/electoral";

/**
 * Formats numbers using the Indian numbering system (e.g. 18,42,624).
 */
export function formatIndianNumber(value: number): string {
  const numeric = Number(value);
  return Number.isFinite(numeric)
    ? new Intl.NumberFormat("en-IN").format(numeric)
    : "0";
}

/**
 * Generates and downloads a CSV file from ward electoral roll data.
 */
export function downloadWardsCsv(wards: WardRecord[], filename = "pcmc-ward-roll-2024.csv"): void {
  const headers = [
    "Ward Code",
    "Ward Name",
    "Zone",
    "Total Electors",
    "Verified Roll",
    "Pending BLO Audit",
    "Polling Booths",
    "AMF Compliant Booths",
    "GIS Mapped",
    "SLA Compliance (%)",
    "Officer",
  ];

  const rows = wards.map((ward) => [
    ward.code,
    `"${ward.name}"`,
    ward.zone,
    ward.totalElectors,
    ward.verifiedRoll,
    ward.pendingBloAudit,
    ward.boothsCount,
    ward.amfCompliantBooths,
    ward.gisMapped ? "Yes" : "No",
    ward.slaCompliance.toFixed(1),
    `"${ward.eroOfficer}"`,
  ]);

  const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
