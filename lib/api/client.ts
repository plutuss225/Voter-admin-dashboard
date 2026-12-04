import axios from "axios";
import { clearAuthSession, getStoredAuthSession } from "@/lib/auth/session";

const rawBaseUrl = (process.env.NEXT_PUBLIC_API_BASE_URL ?? "").trim();

/**
 * Normalized centralized backend base URL sourced from NEXT_PUBLIC_API_BASE_URL.
 * Strips trailing slashes and an accidental `/api` suffix because client paths already begin with `/api/...`.
 */
export const API_BASE_URL = rawBaseUrl
  .replace(/\/+$/, "")
  .replace(/\/api$/i, "");

if (typeof window !== "undefined" && !API_BASE_URL) {
  console.warn(
    "NEXT_PUBLIC_API_BASE_URL is not configured; API requests will target the current origin."
  );
}

/**
 * Pre-configured Axios instance for all backend API requests.
 */
export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    "Content-Type": "application/json",
  },
});

apiClient.interceptors.request.use((config) => {
  const session = getStoredAuthSession();
  if (session?.token && !config.headers.Authorization) {
    const scheme = session.tokenType?.trim() || "Bearer";
    config.headers.Authorization = `${scheme} ${session.token}`;
  }
  return config;
});

let lastUnauthorizedRedirectAt = 0;

/**
 * Checks whether a 401 server message indicates a wrong current password rather than an expired session.
 */
export function isCurrentPasswordMismatchMessage(
  serverMessage: string | undefined
): boolean {
  if (!serverMessage) {
    return false;
  }

  return (
    /current\s*password|incorrect\s*password|wrong\s*password|old\s*password/i.test(
      serverMessage
    ) && !/token|jwt|unauthorized|expired|session/i.test(serverMessage)
  );
}

function shouldHandleGlobal401(
  requestUrl: string | undefined,
  serverMessage: string | undefined
): boolean {
  const normalizedUrl = (requestUrl ?? "").toLowerCase();

  // Bad credentials on login form should surface inline without clearing/redirecting.
  if (normalizedUrl.includes("/api/admin/login")) {
    return false;
  }

  // Wrong current password on change-password should surface inline unless token/session failed.
  if (
    normalizedUrl.includes("/api/admin/change-password") &&
    isCurrentPasswordMismatchMessage(serverMessage)
  ) {
    return false;
  }

  return true;
}

apiClient.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    const { isAxios, status, serverMessage } = extractAxiosErrorInfo(error);

    if (isAxios && status === 401 && axios.isAxiosError(error)) {
      const requestUrl = error.config?.url;
      if (shouldHandleGlobal401(requestUrl, serverMessage)) {
        const hadActiveSession = Boolean(getStoredAuthSession()?.token);
        clearAuthSession();

        if (
          typeof window !== "undefined" &&
          window.location?.pathname !== "/login" &&
          typeof window.location?.replace === "function"
        ) {
          const now = Date.now();
          if (hadActiveSession || now - lastUnauthorizedRedirectAt > 1000) {
            lastUnauthorizedRedirectAt = now;
            window.location.replace("/login");
          }
        }
      }
    }

    return Promise.reject(error);
  }
);

interface ApiErrorBody {
  error?: string;
  message?: string;
}

/**
 * Extracts normalized HTTP status and message details from an Axios error.
 */
export function extractAxiosErrorInfo(error: unknown): {
  isAxios: boolean;
  status?: number;
  hasResponse: boolean;
  serverMessage?: string;
} {
  if (!axios.isAxiosError<ApiErrorBody>(error)) {
    return { isAxios: false, hasResponse: false };
  }

  const raw =
    error.response?.data?.error?.trim() ||
    error.response?.data?.message?.trim();
  const serverMessage = raw && raw !== "Resource not found" ? raw : undefined;

  return {
    isAxios: true,
    status: error.response?.status,
    hasResponse: Boolean(error.response),
    serverMessage,
  };
}

export default apiClient;
