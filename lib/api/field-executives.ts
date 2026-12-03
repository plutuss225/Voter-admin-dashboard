import { apiClient, extractAxiosErrorInfo } from "@/lib/api/client";
import type {
  ReportStatusColorItem,
  StatusColorCounts,
} from "@/lib/api/reports";
import type { WardsPagination, WardVoter } from "@/lib/api/wards";

export interface FieldExecutive {
  id: number;
  partyId: number;
  partyCode: string;
  partyName: string;
  name: string;
  phone: string;
  email: string;
  isActive: boolean;
  status: string;
  lastLoginAt: string | null;
  createdAt: string;
  visitedVotersCount: number;
  supportiveVotersCount: number;
}

export interface FieldExecutiveVisitStats {
  totalVisited: number;
  partyTotalVoters: number;
  visitPercentage: number;
  votedCount: number;
  counts: StatusColorCounts;
  statusColors: ReportStatusColorItem[];
}

export interface VisitedVoter extends WardVoter {
  isVisited?: boolean;
}

export interface FieldExecutiveDetail extends FieldExecutive {
  visitStats?: FieldExecutiveVisitStats;
  visitedVoters: VisitedVoter[];
}

export interface GetFieldExecutivesParams {
  partyCode?: string;
  search?: string;
  isActive?: boolean;
  page?: number;
  limit?: number;
}

export interface GetFieldExecutivesResponse {
  data: FieldExecutive[];
  pagination: WardsPagination;
}

function buildFieldExecutivesQueryParams(
  params: GetFieldExecutivesParams
): Record<string, string | number | boolean> {
  const query: Record<string, string | number | boolean> = {};

  const partyCode = params.partyCode?.trim();
  if (partyCode) {
    query.partyCode = partyCode;
  }

  const search = params.search?.trim();
  if (search) {
    query.search = search;
  }

  if (typeof params.isActive === "boolean") {
    query.isActive = params.isActive;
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
 * Fetches paginated field executives with visit summaries from GET /api/admin/field-executives.
 */
export async function getFieldExecutives(
  params: GetFieldExecutivesParams = {},
  signal?: AbortSignal
): Promise<GetFieldExecutivesResponse> {
  const { data } = await apiClient.get<GetFieldExecutivesResponse>(
    "/api/admin/field-executives",
    {
      params: buildFieldExecutivesQueryParams(params),
      signal,
    }
  );

  const executives = Array.isArray(data?.data) ? data.data : [];
  const page = params.page ?? 1;
  const limit = params.limit ?? 10;

  return {
    data: executives,
    pagination: data?.pagination ?? {
      page,
      limit,
      total: executives.length,
      totalPages: Math.max(1, Math.ceil(executives.length / limit)),
      hasNextPage: false,
      hasPrevPage: page > 1,
    },
  };
}

/**
 * Fetches full details, visit breakdown, and visited voters from GET /api/admin/field-executives/{id}.
 */
export async function getFieldExecutiveById(
  id: number,
  signal?: AbortSignal
): Promise<FieldExecutiveDetail> {
  const { data } = await apiClient.get<FieldExecutiveDetail>(
    `/api/admin/field-executives/${encodeURIComponent(String(id))}`,
    { signal }
  );

  if (!data || typeof data !== "object" || typeof data.id !== "number") {
    throw new Error("Invalid field executive response from server.");
  }

  return {
    ...data,
    visitedVoters: Array.isArray(data.visitedVoters) ? data.visitedVoters : [],
  };
}

/**
 * Interprets field executive API failures into user-facing messages.
 */
export function parseFieldExecutivesError(error: unknown): {
  message: string;
  isUnauthorized: boolean;
} {
  const { isAxios, status, hasResponse, serverMessage } =
    extractAxiosErrorInfo(error);

  if (isAxios) {
    if (status === 400) {
      return {
        message: serverMessage || "Invalid executive ID or query parameter.",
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
          "Forbidden: You do not have permission to view field executives for another party.",
        isUnauthorized: false,
      };
    }

    if (status === 404) {
      return {
        message: serverMessage || "Field executive not found.",
        isUnauthorized: false,
      };
    }

    if (serverMessage) {
      return { message: serverMessage, isUnauthorized: false };
    }

    if (!hasResponse) {
      return {
        message: "Unable to reach server while loading field executives.",
        isUnauthorized: false,
      };
    }
  }

  if (error instanceof Error && error.message.trim()) {
    return { message: error.message, isUnauthorized: false };
  }

  return {
    message: "Failed to load field executives. Please try again.",
    isUnauthorized: false,
  };
}
