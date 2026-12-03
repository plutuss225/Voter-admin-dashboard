import { apiClient, extractAxiosErrorInfo } from "@/lib/api/client";
import type { WardsPagination, WardVoter } from "@/lib/api/wards";

export interface VoterStatusColor {
  colorCode: string;
  meaning: string | null;
  status: string;
}

export interface GetVotersParams {
  partyCode?: string;
  search?: string;
  familyId?: number;
  state?: string;
  city?: string;
  wardNo?: string;
  colorCode?: string;
  status?: string;
  hasVoted?: boolean;
  page?: number;
  limit?: number;
}

export interface GetVotersResponse {
  data: WardVoter[];
  pagination: WardsPagination;
}

export const VOTER_COLOR_BADGES: Record<
  string,
  { badge: string; dot: string }
> = {
  green: {
    badge: "bg-[#E6F7ED] text-[#15803D] border-[#BBF7D0]",
    dot: "bg-[#16A34A]",
  },
  red: {
    badge: "bg-[#FCE8EA] text-[#BE123C] border-[#F9CBD1]",
    dot: "bg-[#DC2626]",
  },
  yellow: {
    badge: "bg-[#FEF9C3] text-[#A16207] border-[#FDE047]",
    dot: "bg-[#EAB308]",
  },
  white: {
    badge: "bg-[#F5F5F4] text-[#44403C] border-[#D6D3D1]",
    dot: "bg-white border border-[#9CA3AF]",
  },
  chocolate: {
    badge: "bg-[#EFEBE9] text-[#5D4037] border-[#D7CCC8]",
    dot: "bg-[#6D4C41]",
  },
  orange: {
    badge: "bg-[#FFF4E5] text-[#C85014] border-[#F6DFCE]",
    dot: "bg-[#EA580C]",
  },
  blue: {
    badge: "bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]",
    dot: "bg-[#2563EB]",
  },
  violet: {
    badge: "bg-[#F5F3FF] text-[#6D28D9] border-[#DDD6FE]",
    dot: "bg-[#7C3AED]",
  },
  pink: {
    badge: "bg-[#FDF2F8] text-[#BE185D] border-[#FBCFE8]",
    dot: "bg-[#DB2777]",
  },
};

const DEFAULT_COLOR_BADGE = {
  badge: "bg-[#FAF8F5] text-[#57534E] border-[#E6DFD6]",
  dot: "bg-[#78716C]",
};

function capitalize(value: string | null | undefined): string {
  const safe = value?.trim() ?? "";
  return safe ? safe.charAt(0).toUpperCase() + safe.slice(1) : "";
}

/**
 * Formats a VoterStatusColor option label for status dropdowns.
 */
export function formatStatusOptionLabel(item: VoterStatusColor): string {
  const primary = capitalize(item.meaning?.trim() || item.status);
  const color = capitalize(item.colorCode);
  return item.meaning ? `${primary} (${color})` : primary;
}

/**
 * Formats a VoterStatusColor option label for color code dropdowns.
 */
export function formatColorOptionLabel(item: VoterStatusColor): string {
  const color = capitalize(item.colorCode);
  return item.meaning ? `${color} (${capitalize(item.meaning)})` : color;
}

/**
 * Resolves badge styles and display label for a voter's status and colorCode.
 */
export function getVoterStatusDisplay(
  status: string | undefined,
  colorCode: string | undefined,
  statusColors: VoterStatusColor[]
): { label: string; badgeClass: string; dotClass: string } {
  const colorKey = colorCode?.trim().toLowerCase() ?? "";
  const statusKey = status?.trim().toLowerCase() ?? "";
  const styles = VOTER_COLOR_BADGES[colorKey] ?? DEFAULT_COLOR_BADGE;

  const matched = statusColors.find(
    (item) =>
      item.status.toLowerCase() === statusKey ||
      item.colorCode.toLowerCase() === colorKey
  );

  const label = matched
    ? formatStatusOptionLabel(matched)
    : capitalize(status?.trim() || colorCode?.trim() || "Unknown");

  return {
    label,
    badgeClass: styles.badge,
    dotClass: styles.dot,
  };
}

/**
 * Fetches supported voter status color codes and meanings from GET /api/voters/status-colors.
 */
export async function getVoterStatusColors(
  signal?: AbortSignal
): Promise<VoterStatusColor[]> {
  const { data } = await apiClient.get<VoterStatusColor[]>(
    "/api/voters/status-colors",
    { signal }
  );

  return Array.isArray(data) ? data : [];
}

function buildVotersQueryParams(
  params: GetVotersParams
): Record<string, string | number | boolean> {
  const query: Record<string, string | number | boolean> = {};

  const stringFields: Array<
    keyof Pick<
      GetVotersParams,
      | "partyCode"
      | "search"
      | "state"
      | "city"
      | "wardNo"
      | "colorCode"
      | "status"
    >
  > = [
    "partyCode",
    "search",
    "state",
    "city",
    "wardNo",
    "colorCode",
    "status",
  ];

  for (const key of stringFields) {
    const val = params[key]?.trim();
    if (val) {
      query[key] = val;
    }
  }

  if (typeof params.familyId === "number" && params.familyId >= 1) {
    query.familyId = params.familyId;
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
 * Fetches paginated, filtered voters with family details from GET /api/voters.
 */
export async function getVoters(
  params: GetVotersParams = {},
  signal?: AbortSignal
): Promise<GetVotersResponse> {
  const { data } = await apiClient.get<GetVotersResponse | WardVoter[]>(
    "/api/voters",
    {
      params: buildVotersQueryParams(params),
      signal,
    }
  );

  const page = params.page ?? 1;
  const limit = params.limit ?? 10;

  if (Array.isArray(data)) {
    return {
      data,
      pagination: {
        page,
        limit,
        total: data.length,
        totalPages: Math.max(1, Math.ceil(data.length / limit)),
        hasNextPage: false,
        hasPrevPage: page > 1,
      },
    };
  }

  const voters = Array.isArray(data?.data) ? data.data : [];

  return {
    data: voters,
    pagination: data?.pagination ?? {
      page,
      limit,
      total: voters.length,
      totalPages: Math.max(1, Math.ceil(voters.length / limit)),
      hasNextPage: false,
      hasPrevPage: page > 1,
    },
  };
}

function unwrapVoterResponse(
  data: WardVoter | { data: WardVoter },
  errorMessage: string
): WardVoter {
  const voter =
    data && typeof data === "object" && "data" in data ? data.data : data;

  if (!voter || typeof voter !== "object" || typeof voter.id !== "number") {
    throw new Error(errorMessage);
  }

  return voter;
}

/**
 * Fetches a single voter record with family details from GET /api/voters/{id}.
 */
export async function getVoterById(
  id: number,
  signal?: AbortSignal
): Promise<WardVoter> {
  const { data } = await apiClient.get<WardVoter | { data: WardVoter }>(
    `/api/voters/${encodeURIComponent(String(id))}`,
    { signal }
  );

  return unwrapVoterResponse(data, "Invalid voter response from server.");
}

/**
 * Updates a voter's voting status via PATCH /api/voters/{id}/vote-status.
 */
export async function updateVoterVoteStatus(
  id: number,
  hasVoted: boolean
): Promise<WardVoter> {
  const { data } = await apiClient.patch<WardVoter | { data: WardVoter }>(
    `/api/voters/${encodeURIComponent(String(id))}/vote-status`,
    { hasVoted }
  );

  return unwrapVoterResponse(
    data,
    "Invalid updated voter response from server."
  );
}

export interface UpdateVoterStatusPayload {
  colorCode?: string;
  status?: string;
}

/**
 * Updates a voter's color-coded status via PATCH /api/voters/{id}/status.
 */
export async function updateVoterStatus(
  id: number,
  payload: UpdateVoterStatusPayload
): Promise<WardVoter> {
  const { data } = await apiClient.patch<WardVoter | { data: WardVoter }>(
    `/api/voters/${encodeURIComponent(String(id))}/status`,
    payload
  );

  return unwrapVoterResponse(
    data,
    "Invalid updated voter status response from server."
  );
}

/**
 * Interprets GET /api/voters and GET /api/voters/{id} API failures into user-facing messages.
 */
export function parseVotersError(error: unknown): {
  message: string;
  isUnauthorized: boolean;
} {
  const { isAxios, status, hasResponse, serverMessage } =
    extractAxiosErrorInfo(error);

  if (isAxios) {
    if (status === 400) {
      return {
        message: serverMessage || "Invalid request parameter or voter ID.",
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
          "Forbidden: You do not have permission to view voters for another party.",
        isUnauthorized: false,
      };
    }

    if (status === 404) {
      return {
        message: serverMessage || "Voter not found.",
        isUnauthorized: false,
      };
    }

    if (serverMessage) {
      return { message: serverMessage, isUnauthorized: false };
    }

    if (!hasResponse) {
      return {
        message: "Unable to reach server while loading voters.",
        isUnauthorized: false,
      };
    }
  }

  if (error instanceof Error && error.message.trim()) {
    return { message: error.message, isUnauthorized: false };
  }

  return {
    message: "Failed to load voters. Please try again.",
    isUnauthorized: false,
  };
}
