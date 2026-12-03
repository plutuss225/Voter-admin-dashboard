import { apiClient, extractAxiosErrorInfo } from "@/lib/api/client";
import { getStoredAuthSession } from "@/lib/auth/session";

export type StatusColorCounts = Record<string, number>;

export interface ReportStatusColorItem {
  colorCode: string;
  meaning: string | null;
  status: string;
  count: number;
  percentage: number;
}

export interface WardStatusColorBreakdown {
  partyCode: string;
  wardNo: string;
  wardName: string;
  totalVoters: number;
  visitedVoters: number;
  pendingVoters: number;
  counts: StatusColorCounts;
}

export interface StatusColorsReportResponse {
  partyCode: string;
  totalVoters: number;
  visitedVoters: number;
  pendingVoters: number;
  votedCount: number;
  counts: StatusColorCounts;
  statusColors: ReportStatusColorItem[];
  byWard: WardStatusColorBreakdown[];
}

export interface AdminReportStatsResponse {
  partyCode: string;
  totalVoters: number;
  visitedVoters: number;
  pendingVoters: number;
  totalBooths: number;
}

export interface GetStatusColorsReportParams {
  wards?: string | string[];
  date?: string;
  startDate?: string;
  endDate?: string;
}

export type GetAdminReportStatsParams = GetStatusColorsReportParams;

function buildReportQueryParams(
  params: GetStatusColorsReportParams
): Record<string, string> {
  const query: Record<string, string> = {};

  if (Array.isArray(params.wards)) {
    const joined = params.wards
      .map((w) => w.trim())
      .filter(Boolean)
      .join(",");
    if (joined) {
      query.wards = joined;
    }
  } else if (typeof params.wards === "string" && params.wards.trim()) {
    query.wards = params.wards.trim();
  }

  const date = params.date?.trim();
  if (date) {
    query.date = date;
  }

  const startDate = params.startDate?.trim();
  const endDate = params.endDate?.trim();
  if (startDate && endDate) {
    query.startDate = startDate;
    query.endDate = endDate;
  }

  return query;
}

/**
 * Fetches status color counts, percentages, and ward breakdown from GET /api/admin/reports/status-colors.
 */
export async function getStatusColorsReport(
  params: GetStatusColorsReportParams = {},
  signal?: AbortSignal
): Promise<StatusColorsReportResponse> {
  const session = getStoredAuthSession();
  const scheme = session?.tokenType?.trim() || "Bearer";

  const { data } = await apiClient.get<StatusColorsReportResponse>(
    "/api/admin/reports/status-colors",
    {
      params: buildReportQueryParams(params),
      headers: session?.token
        ? { Authorization: `${scheme} ${session.token}` }
        : undefined,
      signal,
    }
  );

  return {
    partyCode: data?.partyCode ?? "",
    totalVoters: Number(data?.totalVoters ?? 0),
    visitedVoters: Number(data?.visitedVoters ?? 0),
    pendingVoters: Number(data?.pendingVoters ?? 0),
    votedCount: Number(data?.votedCount ?? 0),
    counts: data?.counts && typeof data.counts === "object" ? data.counts : {},
    statusColors: Array.isArray(data?.statusColors) ? data.statusColors : [],
    byWard: Array.isArray(data?.byWard) ? data.byWard : [],
  };
}

/**
 * Fetches summary statistics from GET /api/admin/reports/stats.
 */
export async function getAdminReportStats(
  params: GetAdminReportStatsParams = {},
  signal?: AbortSignal
): Promise<AdminReportStatsResponse> {
  const session = getStoredAuthSession();
  const scheme = session?.tokenType?.trim() || "Bearer";

  const { data } = await apiClient.get<AdminReportStatsResponse>(
    "/api/admin/reports/stats",
    {
      params: buildReportQueryParams(params),
      headers: session?.token
        ? { Authorization: `${scheme} ${session.token}` }
        : undefined,
      signal,
    }
  );

  return {
    partyCode: data?.partyCode ?? "",
    totalVoters: Number(data?.totalVoters ?? 0),
    visitedVoters: Number(data?.visitedVoters ?? 0),
    pendingVoters: Number(data?.pendingVoters ?? 0),
    totalBooths: Number(data?.totalBooths ?? 0),
  };
}

/**
 * Interprets GET /api/admin/reports/status-colors API failures into user-facing messages.
 */
export function parseReportsError(error: unknown): {
  message: string;
  isUnauthorized: boolean;
} {
  const { isAxios, status, hasResponse, serverMessage } =
    extractAxiosErrorInfo(error);

  if (isAxios) {
    if (status === 400) {
      return {
        message: serverMessage || "Invalid query parameter.",
        isUnauthorized: false,
      };
    }

    if (status === 401) {
      return {
        message:
          serverMessage ||
          "Unauthorized access. Your session is invalid or expired.",
        isUnauthorized: true,
      };
    }

    if (status === 403) {
      return {
        message:
          serverMessage ||
          "Forbidden: You do not have permission to view reports for another party.",
        isUnauthorized: false,
      };
    }

    if (serverMessage) {
      return { message: serverMessage, isUnauthorized: false };
    }

    if (!hasResponse) {
      return {
        message: "Unable to reach server while loading status color report.",
        isUnauthorized: false,
      };
    }
  }

  if (error instanceof Error && error.message.trim()) {
    return { message: error.message, isUnauthorized: false };
  }

  return {
    message: "Failed to load status color report. Please try again.",
    isUnauthorized: false,
  };
}
