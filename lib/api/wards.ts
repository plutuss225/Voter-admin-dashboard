import { apiClient, extractAxiosErrorInfo } from "@/lib/api/client";

export interface ApiWard {
  id: number;
  partyId: number;
  partyCode: string;
  partyName: string;
  wardNo: string;
  wardName: string;
  pollingBooth: string;
  constituency: string;
  city: string;
  state: string;
  pincode: string;
  familyCount: number;
  voterCount: number;
  votedCount: number;
}

export interface WardFamily {
  id: number;
  partyId?: number;
  partyCode?: string;
  wardId?: number;
  familyCode: string;
  headName: string;
  houseNo: string;
  addressLine: string;
  wardNo: string;
  pollingBooth: string;
  constituency: string;
  city: string;
  state: string;
  pincode: string;
  memberCount?: number;
  createdAt?: string;
}

export interface WardVoter {
  id: number;
  partyId?: number;
  partyCode?: string;
  wardId?: number;
  wardNo?: string;
  wardName?: string | null;
  area?: string | null;
  familyId: number;
  epicNumber: string;
  fullName: string;
  relationType: string;
  relativeName: string;
  relationshipToHead: string;
  gender: string;
  age: number;
  dateOfBirth: string;
  mobile: string | null;
  partNumber: string;
  serialNumber: number;
  colorCode: string;
  status: string;
  hasVoted: boolean;
  isVisited?: boolean;
  isVip?: boolean;
  voterCondition?: string | null;
  isShifted?: boolean;
  isDead?: boolean;
  visitedByExecutiveId?: number | null;
  visitedAt?: string | null;
  total_pr_visit_count?: number;
  pr_visit_reasons?: string[];
  event_visit_count?: number;
  visited_event_ids?: number[];
  family?: WardFamily | null;
  createdAt: string;
}

export interface ApiWardDetail extends ApiWard {
  families: WardFamily[];
  voters: WardVoter[];
}

export interface GetWardDetailParams {
  partyCode?: string;
  search?: string;
  status?: string;
  colorCode?: string;
  hasVoted?: boolean;
}

export interface WardStatusBreakdownItem {
  colorCode: string;
  status: string;
  count: number;
}

export interface WardStatsResponse {
  totalWards: number;
  totalPollingBooths: number;
  listedVotersCount: number;
  votedCount?: number;
  totalFamilies?: number;
  statusBreakdown?: WardStatusBreakdownItem[];
}

export type GetWardStatsParams = Omit<GetWardsParams, "page" | "limit">;

export interface WardsPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface GetWardsParams {
  partyCode?: string;
  wardNo?: string;
  ward?: string;
  search?: string;
  status?: string;
  colorCode?: string;
  hasVoted?: boolean;
  state?: string;
  city?: string;
  page?: number;
  limit?: number;
}

export interface GetWardsResponse {
  data: ApiWard[];
  pagination: WardsPagination;
}

function buildWardsQueryParams(
  params: GetWardsParams
): Record<string, string | number | boolean> {
  const query: Record<string, string | number | boolean> = {};

  const stringFields: Array<
    keyof Pick<
      GetWardsParams,
      | "partyCode"
      | "wardNo"
      | "ward"
      | "search"
      | "status"
      | "colorCode"
      | "state"
      | "city"
    >
  > = [
    "partyCode",
    "wardNo",
    "ward",
    "search",
    "status",
    "colorCode",
    "state",
    "city",
  ];

  for (const key of stringFields) {
    const val = params[key]?.trim();
    if (val) {
      query[key] = val;
    }
  }

  if (typeof params.hasVoted === "boolean") {
    query.hasVoted = params.hasVoted;
  }

  if (typeof params.page === "number" && params.page >= 1) {
    query.page = params.page;
  }

  if (typeof params.limit === "number" && params.limit >= 1) {
    query.limit = params.limit;
  }

  return query;
}

/**
 * Fetches paginated, filtered wards from GET /api/wards.
 */
export async function getWards(
  params: GetWardsParams = {},
  signal?: AbortSignal
): Promise<GetWardsResponse> {
  const { data } = await apiClient.get<GetWardsResponse>("/api/wards", {
    params: buildWardsQueryParams(params),
    signal,
  });

  const wards = Array.isArray(data?.data) ? data.data : [];
  const page = params.page ?? 1;
  const limit = params.limit ?? 10;

  return {
    data: wards,
    pagination: data?.pagination ?? {
      page,
      limit,
      total: wards.length,
      totalPages: Math.max(1, Math.ceil(wards.length / limit)),
      hasNextPage: false,
      hasPrevPage: page > 1,
    },
  };
}

/**
 * Fetches a single ward along with its families and voters from GET /api/wards/{wardNo}.
 */
export async function getWardByNo(
  wardNo: string,
  params: GetWardDetailParams = {},
  signal?: AbortSignal
): Promise<ApiWardDetail> {
  const encodedWardNo = encodeURIComponent(wardNo.trim());
  const { data } = await apiClient.get<ApiWardDetail>(
    `/api/wards/${encodedWardNo}`,
    {
      params: buildWardsQueryParams(params),
      signal,
    }
  );

  return {
    ...data,
    families: Array.isArray(data?.families) ? data.families : [],
    voters: Array.isArray(data?.voters) ? data.voters : [],
  };
}

/**
 * Fetches aggregated ward statistics from GET /api/wards/stats.
 */
export async function getWardStats(
  params: GetWardStatsParams = {},
  signal?: AbortSignal
): Promise<WardStatsResponse> {
  const { data } = await apiClient.get<WardStatsResponse>("/api/wards/stats", {
    params: buildWardsQueryParams(params),
    signal,
  });

  return {
    totalWards: Number(data?.totalWards ?? 0),
    totalPollingBooths: Number(data?.totalPollingBooths ?? 0),
    listedVotersCount: Number(data?.listedVotersCount ?? 0),
    votedCount:
      typeof data?.votedCount === "number" ? data.votedCount : undefined,
    totalFamilies:
      typeof data?.totalFamilies === "number" ? data.totalFamilies : undefined,
    statusBreakdown: Array.isArray(data?.statusBreakdown)
      ? data.statusBreakdown
      : undefined,
  };
}

/**
 * Fetches all families under a specific ward from GET /api/wards/{wardNo}/families.
 */
export async function getWardFamilies(
  wardNo: string,
  partyCode?: string,
  signal?: AbortSignal
): Promise<WardFamily[]> {
  const encodedWardNo = encodeURIComponent(wardNo.trim());
  const { data } = await apiClient.get<WardFamily[]>(
    `/api/wards/${encodedWardNo}/families`,
    {
      params: buildWardsQueryParams({ partyCode }),
      signal,
    }
  );

  return Array.isArray(data) ? data : [];
}

/**
 * Fetches all voters under a specific ward from GET /api/wards/{wardNo}/voters.
 */
export async function getWardVoters(
  wardNo: string,
  params: GetWardDetailParams = {},
  signal?: AbortSignal
): Promise<WardVoter[]> {
  const encodedWardNo = encodeURIComponent(wardNo.trim());
  const { data } = await apiClient.get<WardVoter[]>(
    `/api/wards/${encodedWardNo}/voters`,
    {
      params: buildWardsQueryParams(params),
      signal,
    }
  );

  return Array.isArray(data) ? data : [];
}

/**
 * Interprets GET /api/wards and GET /api/wards/{wardNo} API failures into user-facing messages.
 */
export function parseWardsError(error: unknown): {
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
          "Forbidden: You do not have permission to view wards for another party.",
        isUnauthorized: false,
      };
    }

    if (status === 404) {
      return {
        message: serverMessage || "Ward not found.",
        isUnauthorized: false,
      };
    }

    if (serverMessage) {
      return { message: serverMessage, isUnauthorized: false };
    }

    if (!hasResponse) {
      return {
        message: "Unable to reach server while loading wards.",
        isUnauthorized: false,
      };
    }
  }

  if (error instanceof Error && error.message.trim()) {
    return { message: error.message, isUnauthorized: false };
  }

  return {
    message: "Failed to load wards. Please try again.",
    isUnauthorized: false,
  };
}
