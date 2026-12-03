import { apiClient, extractAxiosErrorInfo } from "@/lib/api/client";
import type { WardsPagination } from "@/lib/api/wards";

export interface ApiBooth {
  id: number;
  partyId: number;
  partyCode: string;
  partyName: string;
  wardId: number;
  wardNo: string;
  wardName: string;
  boothCode: string;
  boothNumber: string;
  name: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  isActive: boolean;
  familyCount: number;
  voterCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface GetBoothsParams {
  partyCode?: string;
  search?: string;
  wardNo?: string;
  ward?: string;
  wardId?: number;
  isActive?: boolean;
  page?: number;
  limit?: number;
}

export interface GetBoothsResponse {
  data: ApiBooth[];
  pagination: WardsPagination;
}

export interface CreateBoothPayload {
  wardId?: number;
  wardNo?: string;
  boothCode?: string;
  boothNumber: string;
  name: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  isActive?: boolean;
}

export type PatchBoothPayload = Partial<CreateBoothPayload>;

export interface DeleteBoothResponse {
  message?: string;
  id?: number;
}

function buildBoothsQueryParams(
  params: GetBoothsParams
): Record<string, string | number | boolean> {
  const query: Record<string, string | number | boolean> = {};

  const stringFields: Array<
    keyof Pick<GetBoothsParams, "partyCode" | "search" | "wardNo" | "ward">
  > = ["partyCode", "search", "wardNo", "ward"];

  for (const key of stringFields) {
    const val = params[key]?.trim();
    if (val) {
      query[key] = val;
    }
  }

  if (typeof params.wardId === "number" && params.wardId >= 1) {
    query.wardId = params.wardId;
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
 * Fetches paginated, filtered polling booths from GET /api/booths.
 */
export async function getBooths(
  params: GetBoothsParams = {},
  signal?: AbortSignal
): Promise<GetBoothsResponse> {
  const { data } = await apiClient.get<GetBoothsResponse>("/api/booths", {
    params: buildBoothsQueryParams(params),
    signal,
  });

  const booths = Array.isArray(data?.data) ? data.data : [];
  const page = params.page ?? 1;
  const limit = params.limit ?? 10;

  return {
    data: booths,
    pagination: data?.pagination ?? {
      page,
      limit,
      total: booths.length,
      totalPages: Math.max(1, Math.ceil(booths.length / limit)),
      hasNextPage: false,
      hasPrevPage: page > 1,
    },
  };
}

function unwrapBoothResponse(
  data: ApiBooth | { data: ApiBooth },
  errorMessage: string
): ApiBooth {
  const booth =
    data && typeof data === "object" && "data" in data ? data.data : data;

  if (!booth || typeof booth !== "object" || typeof booth.id !== "number") {
    throw new Error(errorMessage);
  }

  return booth;
}

/**
 * Fetches a single polling booth by ID from GET /api/booths/{id}.
 */
export async function getBoothById(
  id: number,
  signal?: AbortSignal
): Promise<ApiBooth> {
  const { data } = await apiClient.get<ApiBooth | { data: ApiBooth }>(
    `/api/booths/${encodeURIComponent(String(id))}`,
    { signal }
  );

  return unwrapBoothResponse(data, "Invalid booth response from server.");
}

function buildBoothRequestBody(
  payload: PatchBoothPayload
): Record<string, string | number | boolean> {
  const body: Record<string, string | number | boolean> = {};

  if (typeof payload.wardId === "number" && payload.wardId >= 1) {
    body.wardId = payload.wardId;
  }

  const stringFields: Array<
    keyof Pick<
      CreateBoothPayload,
      | "wardNo"
      | "boothCode"
      | "boothNumber"
      | "name"
      | "address"
      | "city"
      | "state"
      | "pincode"
    >
  > = [
    "wardNo",
    "boothCode",
    "boothNumber",
    "name",
    "address",
    "city",
    "state",
    "pincode",
  ];

  for (const key of stringFields) {
    const val = payload[key]?.trim();
    if (val) {
      body[key] = val;
    }
  }

  if (typeof payload.isActive === "boolean") {
    body.isActive = payload.isActive;
  }

  return body;
}

/**
 * Creates a new polling booth under a ward via POST /api/booths.
 */
export async function createBooth(
  payload: CreateBoothPayload
): Promise<ApiBooth> {
  const { data } = await apiClient.post<ApiBooth | { data: ApiBooth }>(
    "/api/booths",
    buildBoothRequestBody(payload)
  );

  return unwrapBoothResponse(
    data,
    "Invalid created booth response from server."
  );
}

/**
 * Updates an existing polling booth via PUT /api/booths/{id}.
 */
export async function updateBooth(
  id: number,
  payload: CreateBoothPayload
): Promise<ApiBooth> {
  const { data } = await apiClient.put<ApiBooth | { data: ApiBooth }>(
    `/api/booths/${encodeURIComponent(String(id))}`,
    buildBoothRequestBody(payload)
  );

  return unwrapBoothResponse(
    data,
    "Invalid updated booth response from server."
  );
}

/**
 * Partially updates an existing polling booth via PATCH /api/booths/{id}.
 */
export async function patchBooth(
  id: number,
  payload: PatchBoothPayload
): Promise<ApiBooth> {
  const { data } = await apiClient.patch<ApiBooth | { data: ApiBooth }>(
    `/api/booths/${encodeURIComponent(String(id))}`,
    buildBoothRequestBody(payload)
  );

  return unwrapBoothResponse(
    data,
    "Invalid updated booth response from server."
  );
}

/**
 * Deletes a polling booth by ID via DELETE /api/booths/{id}.
 */
export async function deleteBooth(id: number): Promise<DeleteBoothResponse> {
  const { data } = await apiClient.delete<DeleteBoothResponse>(
    `/api/booths/${encodeURIComponent(String(id))}`
  );

  return data ?? {};
}

/**
 * Interprets GET and POST /api/booths API failures into user-facing messages.
 */
export function parseBoothsError(error: unknown): {
  message: string;
  isUnauthorized: boolean;
} {
  const { isAxios, status, hasResponse, serverMessage } =
    extractAxiosErrorInfo(error);

  if (isAxios) {
    if (status === 400) {
      return {
        message: serverMessage || "Invalid request or query parameter.",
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
          "Forbidden: You do not have permission for another party's booth.",
        isUnauthorized: false,
      };
    }

    if (status === 404) {
      return {
        message: serverMessage || "Ward or booth not found.",
        isUnauthorized: false,
      };
    }

    if (status === 409) {
      return {
        message: serverMessage || "Duplicate boothCode. Please use a unique code.",
        isUnauthorized: false,
      };
    }

    if (serverMessage) {
      return { message: serverMessage, isUnauthorized: false };
    }

    if (!hasResponse) {
      return {
        message: "Unable to reach server while loading polling booths.",
        isUnauthorized: false,
      };
    }
  }

  if (error instanceof Error && error.message.trim()) {
    return { message: error.message, isUnauthorized: false };
  }

  return {
    message: "Failed to load polling booths. Please try again.",
    isUnauthorized: false,
  };
}
