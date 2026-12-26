import { apiClient, extractAxiosErrorInfo } from "@/lib/api/client";
import { getStoredAuthSession } from "@/lib/auth/session";
import type { WardRecord, WardZone } from "@/lib/types/electoral";

export interface AdminDashboardStatsResponse {
  partyCode: string;
  totalVoters: number;
  totalWards: number;
  totalBooths: number;
}

export interface AdminAssembly {
  id: number;
  name: string;
  assemblyCode: string;
  assemblyNo?: string | null;
  city?: string | null;
  state?: string | null;
}

export interface AdminDashboardWardDefinition {
  id: number;
  wardNo: string;
  code?: string;
  name: string;
  zone: WardZone;
  totalElectors: number;
  verifiedRoll?: number;
  pendingBloAudit: number;
  boothsCount?: number;
  amfCompliantBooths?: number;
  slaCompliance: number;
  eroOfficer: string;
}

export interface GetAdminDashboardWardsParams {
  search?: string;
  zone?: WardZone | "";
}

export interface AdminDashboardVoterDistributionSegment {
  id: string;
  label: string;
  color: string;
  labelColor: string;
  pillBg: string;
  pillText: string;
  count: number;
  percentage: number;
}

export interface GetAdminDashboardVoterDistributionParams {
  wards?: string | string[];
}

function getDashboardAuthHeaders(): Record<string, string> | undefined {
  const session = getStoredAuthSession();
  if (!session?.token) {
    return undefined;
  }
  const scheme = session.tokenType?.trim() || "Bearer";
  return { Authorization: `${scheme} ${session.token}` };
}

function extractPayloadObject(raw: unknown): Record<string, unknown> {
  if (raw && typeof raw === "object" && !Array.isArray(raw)) {
    const obj = raw as Record<string, unknown>;
    if (obj.data && typeof obj.data === "object" && !Array.isArray(obj.data)) {
      return obj.data as Record<string, unknown>;
    }
    return obj;
  }
  return {};
}

function extractPayloadArray<T>(raw: unknown, keys: string[]): T[] {
  if (Array.isArray(raw)) {
    return raw as T[];
  }
  if (raw && typeof raw === "object") {
    const obj = raw as Record<string, unknown>;
    for (const key of keys) {
      if (Array.isArray(obj[key])) {
        return obj[key] as T[];
      }
    }
  }
  return [];
}

function mapWardDefinitionToRecord(
  item: AdminDashboardWardDefinition
): WardRecord {
  const totalElectors = Number(item.totalElectors ?? 0);
  const pendingBloAudit = Number(item.pendingBloAudit ?? 0);
  const wardNoStr = item.wardNo ? String(item.wardNo).trim() : String(item.id);
  const paddedCode = /^w-/i.test(wardNoStr)
    ? wardNoStr.toUpperCase()
    : /^\d+$/.test(wardNoStr)
      ? `W-${wardNoStr.padStart(2, "0")}`
      : `W-${wardNoStr}`;

  return {
    id: Number(item.id),
    wardNo: wardNoStr,
    code: item.code?.trim() || paddedCode,
    name: item.name ?? "",
    zone: item.zone,
    verifiedRoll:
      item.verifiedRoll !== undefined
        ? Number(item.verifiedRoll)
        : Math.max(0, totalElectors - pendingBloAudit),
    pendingBloAudit,
    totalElectors,
    boothsCount: Number(item.boothsCount ?? 0),
    amfCompliantBooths: Number(item.amfCompliantBooths ?? 0),
    gisMapped: true,
    slaCompliance: Number(item.slaCompliance ?? 0),
    eroOfficer: item.eroOfficer ?? "",
  };
}

/**
 * Fetches party-scoped dashboard summary stats from GET /api/admin/dashboard/stats.
 */
export async function getAdminAssemblies(
  signal?: AbortSignal
): Promise<AdminAssembly[]> {
  const response = await apiClient.get<{ data?: AdminAssembly[] }>(
    "/api/admin/assemblies",
    {
      headers: getDashboardAuthHeaders(),
      signal,
    }
  );
  return Array.isArray(response.data?.data) ? response.data.data : [];
}

export async function getAdminDashboardStats(
  signal?: AbortSignal
): Promise<AdminDashboardStatsResponse> {
  const { data } = await apiClient.get<unknown>("/api/admin/dashboard/stats", {
    headers: getDashboardAuthHeaders(),
    signal,
  });

  const payload = extractPayloadObject(data);

  return {
    partyCode: typeof payload.partyCode === "string" ? payload.partyCode : "",
    totalVoters: Number(payload.totalVoters ?? 0),
    totalWards: Number(payload.totalWards ?? 0),
    totalBooths: Number(payload.totalBooths ?? 0),
  };
}

/**
 * Fetches party-scoped ward definitions from GET /api/admin/dashboard/wards.
 */
export async function getAdminDashboardWards(
  params: GetAdminDashboardWardsParams = {},
  signal?: AbortSignal
): Promise<WardRecord[]> {
  const query: Record<string, string> = {};
  const search = params.search?.trim();
  if (search) {
    query.search = search;
  }
  const zone = params.zone?.trim();
  if (zone) {
    query.zone = zone;
  }

  const { data } = await apiClient.get<unknown>("/api/admin/dashboard/wards", {
    params: query,
    headers: getDashboardAuthHeaders(),
    signal,
  });

  const items = extractPayloadArray<AdminDashboardWardDefinition>(data, [
    "data",
    "wards",
    "items",
  ]);

  return items.map(mapWardDefinitionToRecord);
}

/**
 * Fetches ward verification graph data from GET /api/admin/dashboard/ward-verification-chart.
 */
export async function getAdminDashboardWardVerificationChart(
  params: GetAdminDashboardWardsParams = {},
  signal?: AbortSignal
): Promise<WardRecord[]> {
  const query: Record<string, string> = {};
  const search = params.search?.trim();
  if (search) {
    query.search = search;
  }
  const zone = params.zone?.trim();
  if (zone) {
    query.zone = zone;
  }

  const { data } = await apiClient.get<unknown>(
    "/api/admin/dashboard/ward-verification-chart",
    {
      params: query,
      headers: getDashboardAuthHeaders(),
      signal,
    }
  );

  const items = extractPayloadArray<AdminDashboardWardDefinition>(data, [
    "wards",
    "data",
    "items",
  ]);

  return items.map(mapWardDefinitionToRecord);
}

/**
 * Fetches Loyal, Opposition, Neutral, and Others distribution segments from GET /api/admin/dashboard/voter-distribution.
 */
export async function getAdminDashboardVoterDistribution(
  params: GetAdminDashboardVoterDistributionParams = {},
  signal?: AbortSignal
): Promise<AdminDashboardVoterDistributionSegment[]> {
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

  const { data } = await apiClient.get<unknown>(
    "/api/admin/dashboard/voter-distribution",
    {
      params: query,
      headers: getDashboardAuthHeaders(),
      signal,
    }
  );

  const items = extractPayloadArray<AdminDashboardVoterDistributionSegment>(
    data,
    ["data", "segments", "distribution", "items"]
  );

  return items.map((item) => ({
    id: item.id ?? "",
    label: item.label ?? "",
    color: item.color ?? "#ECEEF5",
    labelColor: item.labelColor ?? "#1C1917",
    pillBg: item.pillBg ?? "#EEF0F6",
    pillText: item.pillText ?? "#475569",
    count: Number(item.count ?? 0),
    percentage: Number(item.percentage ?? 0),
  }));
}

function parseDashboardError(
  error: unknown,
  resourceLabel: string
): {
  message: string;
  isUnauthorized: boolean;
} {
  const { isAxios, status, hasResponse, serverMessage } =
    extractAxiosErrorInfo(error);

  if (isAxios) {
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
          `Forbidden: You do not have permission to view ${resourceLabel} for another party.`,
        isUnauthorized: false,
      };
    }

    if (serverMessage) {
      return { message: serverMessage, isUnauthorized: false };
    }

    if (!hasResponse) {
      return {
        message: `Unable to reach server while loading ${resourceLabel}.`,
        isUnauthorized: false,
      };
    }
  }

  if (error instanceof Error && error.message.trim()) {
    return { message: error.message, isUnauthorized: false };
  }

  return {
    message: `Failed to load ${resourceLabel}. Please try again.`,
    isUnauthorized: false,
  };
}

/**
 * Interprets GET /api/admin/dashboard/stats API failures into user-facing messages.
 */
export function parseDashboardStatsError(error: unknown): {
  message: string;
  isUnauthorized: boolean;
} {
  return parseDashboardError(error, "dashboard stats");
}

/**
 * Interprets GET /api/admin/dashboard/wards API failures into user-facing messages.
 */
export function parseDashboardWardsError(error: unknown): {
  message: string;
  isUnauthorized: boolean;
} {
  return parseDashboardError(error, "dashboard wards");
}

/**
 * Interprets GET /api/admin/dashboard/ward-verification-chart API failures into user-facing messages.
 */
export function parseDashboardWardVerificationChartError(error: unknown): {
  message: string;
  isUnauthorized: boolean;
} {
  return parseDashboardError(error, "ward verification chart");
}

/**
 * Interprets GET /api/admin/dashboard/voter-distribution API failures into user-facing messages.
 */
export function parseDashboardVoterDistributionError(error: unknown): {
  message: string;
  isUnauthorized: boolean;
} {
  return parseDashboardError(error, "voter distribution");
}
