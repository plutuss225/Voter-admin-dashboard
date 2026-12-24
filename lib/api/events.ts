export interface BackendEvent {
  id: number;
  partyId: number | null;
  partyCode: string | null;
  createdByAdminId: number | null;
  eventName: string;
  place: string;
  location: string;
  eventDate: string | null;
  description: string | null;
  hasImage?: boolean;
  imageMimeType?: string | null;
  imageUrl?: string | null;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedEventsResponse {
  data: BackendEvent[];
  pagination: PaginationMeta;
}

export interface EventVisitor {
  voterId: number;
  epicNumber: string;
  fullName: string;
  mobile: string | null;
  gender: string;
  age: number;
  wardNo: string | null;
  familyCode: string | null;
  headName: string | null;
  visitedAt: string;
}

export interface EventDetailsResponse extends BackendEvent {
  totalVisitors: number;
  visitors: {
    data: EventVisitor[];
    pagination: PaginationMeta;
  };
}

export interface VoterFrequencyItem {
  voterId: number;
  epicNumber: string;
  fullName: string;
  mobile: string | null;
  wardNo: string | null;
  visitCount: number;
  lastVisitedAt: string | null;
}

export interface PaginatedVoterFrequencyResponse {
  data: VoterFrequencyItem[];
  pagination: PaginationMeta;
}

export interface VoterMismatchRecord {
  id: number;
  voterId: number;
  fieldName?: string | null;
  oldValue?: string | null;
  newValue?: string | null;
  remarks?: string | null;
  notes?: string | null;
  status?: string | null;
  reportedByName?: string | null;
  createdAt?: string | null;
  [key: string]: unknown;
}

export interface EventPayload {
  eventName: string;
  place: string;
  location: string;
  eventDate?: string | null;
  description?: string | null;
  imageBase64?: string | null;
}

const DEFAULT_BACKEND_URL = "http://localhost:5000";

export function getBackendBaseUrl(): string {
  const raw = process.env.NEXT_PUBLIC_BACKEND_URL?.trim();
  return raw ? raw.replace(/\/+$/, "") : DEFAULT_BACKEND_URL;
}

export function getStoredAuthToken(): string {
  if (typeof window === "undefined") return "";
  const localToken = window.localStorage.getItem("voter_backend_token")?.trim();
  if (localToken) return localToken;

  const cookieNames = ["voter_backend_token", "token", "auth_token", "access_token"];
  const cookies = document.cookie ? document.cookie.split(";") : [];
  for (const cookie of cookies) {
    const [rawName, ...rest] = cookie.trim().split("=");
    if (cookieNames.includes(rawName)) {
      const value = decodeURIComponent(rest.join("=")).trim();
      if (value) return value;
    }
  }
  return "";
}

function getAuthHeaders(token?: string): Record<string, string> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  const resolvedToken = token?.trim() || getStoredAuthToken();
  if (resolvedToken) {
    headers.Authorization = `Bearer ${resolvedToken}`;
  }
  return headers;
}

async function handleResponse<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message =
      typeof data?.error === "string"
        ? data.error
        : `Request failed with status ${res.status}`;
    throw new Error(message);
  }
  return data as T;
}

export async function loginBackendAdmin(
  email: string,
  password: string
): Promise<string> {
  const res = await fetch(`${getBackendBaseUrl()}/api/admin/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: email.trim(), password }),
  });
  const data = await handleResponse<{ token: string }>(res);
  if (typeof window !== "undefined" && data.token) {
    window.localStorage.setItem("voter_backend_token", data.token);
  }
  return data.token;
}

export async function listEvents(
  params: { search?: string; page?: number; limit?: number } = {},
  token?: string
): Promise<PaginatedEventsResponse> {
  const url = new URL(`${getBackendBaseUrl()}/api/admin/events`);
  if (params.search?.trim()) url.searchParams.set("search", params.search.trim());
  if (params.page) url.searchParams.set("page", String(params.page));
  if (params.limit) url.searchParams.set("limit", String(params.limit));

  const res = await fetch(url.toString(), {
    method: "GET",
    headers: getAuthHeaders(token),
    credentials: "include",
  });
  return handleResponse<PaginatedEventsResponse>(res);
}

export async function getVoterMismatchRecords(
  voterId: number | string,
  token?: string
): Promise<VoterMismatchRecord[]> {
  const url = new URL(`${getBackendBaseUrl()}/api/admin/mismatch-records`);
  url.searchParams.set("voterId", String(voterId));
  url.searchParams.set("limit", "50");

  const res = await fetch(url.toString(), {
    method: "GET",
    headers: getAuthHeaders(token),
    credentials: "include",
  });
  const data = await handleResponse<{ data?: VoterMismatchRecord[] } | VoterMismatchRecord[]>(res);
  return Array.isArray(data) ? data : (data.data ?? []);
}

export async function getVoterFrequency(
  params: { search?: string; page?: number; limit?: number } = {},
  token?: string
): Promise<PaginatedVoterFrequencyResponse> {
  const url = new URL(`${getBackendBaseUrl()}/api/admin/events/voter-frequency`);
  if (params.search?.trim()) url.searchParams.set("search", params.search.trim());
  if (params.page) url.searchParams.set("page", String(params.page));
  if (params.limit) url.searchParams.set("limit", String(params.limit));

  const res = await fetch(url.toString(), {
    method: "GET",
    headers: getAuthHeaders(token),
    credentials: "include",
  });
  return handleResponse<PaginatedVoterFrequencyResponse>(res);
}

export async function getEventDetails(
  id: number,
  params: { page?: number; limit?: number } = {},
  token?: string
): Promise<EventDetailsResponse> {
  const url = new URL(`${getBackendBaseUrl()}/api/admin/events/${id}`);
  if (params.page) url.searchParams.set("page", String(params.page));
  if (params.limit) url.searchParams.set("limit", String(params.limit));

  const res = await fetch(url.toString(), {
    method: "GET",
    headers: getAuthHeaders(token),
    credentials: "include",
  });
  return handleResponse<EventDetailsResponse>(res);
}

export async function createEvent(
  payload: EventPayload,
  token?: string
): Promise<{ message: string; event: BackendEvent }> {
  const res = await fetch(`${getBackendBaseUrl()}/api/admin/events`, {
    method: "POST",
    headers: getAuthHeaders(token),
    credentials: "include",
    body: JSON.stringify(payload),
  });
  return handleResponse<{ message: string; event: BackendEvent }>(res);
}

export async function updateEvent(
  id: number,
  payload: Partial<EventPayload>,
  token?: string
): Promise<{ message: string; event: BackendEvent }> {
  const res = await fetch(`${getBackendBaseUrl()}/api/admin/events/${id}`, {
    method: "PATCH",
    headers: getAuthHeaders(token),
    credentials: "include",
    body: JSON.stringify(payload),
  });
  return handleResponse<{ message: string; event: BackendEvent }>(res);
}

export async function deleteEvent(
  id: number,
  token?: string
): Promise<{ message: string; id: number }> {
  const res = await fetch(`${getBackendBaseUrl()}/api/admin/events/${id}`, {
    method: "DELETE",
    headers: getAuthHeaders(token),
    credentials: "include",
  });
  return handleResponse<{ message: string; id: number }>(res);
}

export async function fetchEventImageBlobUrl(
  imageUrl: string,
  token?: string
): Promise<string> {
  const fullUrl = imageUrl.startsWith("http")
    ? imageUrl
    : `${getBackendBaseUrl()}${imageUrl}`;
  const headers = getAuthHeaders(token);
  delete headers["Content-Type"];

  const res = await fetch(fullUrl, {
    method: "GET",
    headers,
    credentials: "include",
  });
  if (!res.ok) {
    throw new Error(`Failed to load image (${res.status})`);
  }
  const blob = await res.blob();
  return URL.createObjectURL(blob);
}
