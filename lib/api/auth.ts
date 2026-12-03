import {
  apiClient,
  extractAxiosErrorInfo,
  isCurrentPasswordMismatchMessage,
} from "@/lib/api/client";
import {
  getStoredAuthSession,
  normalizeAdminUser,
  type AdminAuthSession,
  type AdminUser,
} from "@/lib/auth/session";

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
}

export interface ChangePasswordResponse {
  message?: string;
}

class UnauthorizedSessionError extends Error {
  constructor(message = "Unauthorized access. Please sign in again.") {
    super(message);
    this.name = "UnauthorizedSessionError";
  }
}

const LOGIN_STATUS_ERROR_MESSAGES: Record<number, string> = {
  400: "Missing or invalid credentials payload.",
  401: "Invalid email or password.",
  403: "Admin account is disabled.",
};

/**
 * Authenticates an administrator against POST /api/admin/login.
 */
export async function loginAdmin(
  credentials: LoginCredentials
): Promise<AdminAuthSession> {
  const { data } = await apiClient.post<AdminAuthSession>(
    "/api/admin/login",
    credentials
  );

  if (!data?.token || !data?.admin) {
    throw new Error("Invalid authentication response from server.");
  }

  if (data.admin.isActive === false) {
    throw new Error(LOGIN_STATUS_ERROR_MESSAGES[403]);
  }

  return {
    ...data,
    admin: normalizeAdminUser(data.admin),
  };
}

/**
 * Extracts a user-friendly error message from a failed login request.
 */
export function getLoginErrorMessage(error: unknown): string {
  const { isAxios, status, hasResponse, serverMessage } =
    extractAxiosErrorInfo(error);

  if (isAxios) {
    if (serverMessage) {
      return serverMessage;
    }

    if (status && LOGIN_STATUS_ERROR_MESSAGES[status]) {
      return LOGIN_STATUS_ERROR_MESSAGES[status];
    }

    if (!hasResponse) {
      return "Unable to reach authentication server. Please try again.";
    }
  }

  if (error instanceof Error && error.message.trim()) {
    return error.message;
  }

  return "Login failed. Please try again.";
}

/**
 * Updates the authenticated administrator's password via POST /api/admin/change-password.
 */
export async function changeAdminPassword(
  payload: ChangePasswordPayload
): Promise<ChangePasswordResponse> {
  const session = getStoredAuthSession();
  if (!session?.token) {
    throw new UnauthorizedSessionError();
  }

  const scheme = session.tokenType?.trim() || "Bearer";
  const { data } = await apiClient.post<ChangePasswordResponse>(
    "/api/admin/change-password",
    payload,
    {
      headers: {
        Authorization: `${scheme} ${session.token}`,
      },
    }
  );

  return data ?? {};
}

/**
 * Interprets change-password API failures into UI messages and unauthorized flags.
 */
export function parseChangePasswordError(error: unknown): {
  message: string;
  isUnauthorized: boolean;
} {
  if (error instanceof UnauthorizedSessionError) {
    return { message: error.message, isUnauthorized: true };
  }

  const { isAxios, status, hasResponse, serverMessage } =
    extractAxiosErrorInfo(error);

  if (isAxios) {
    if (status === 400) {
      return {
        message:
          serverMessage ||
          "Current password is incorrect or new password is invalid.",
        isUnauthorized: false,
      };
    }

    if (status === 401) {
      if (isCurrentPasswordMismatchMessage(serverMessage) && serverMessage) {
        return { message: serverMessage, isUnauthorized: false };
      }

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
          "Unauthorized access. You do not have permission to change this password.",
        isUnauthorized: false,
      };
    }

    if (serverMessage) {
      return { message: serverMessage, isUnauthorized: false };
    }

    if (!hasResponse) {
      return {
        message: "Unable to reach authentication server. Please try again.",
        isUnauthorized: false,
      };
    }
  }

  if (error instanceof Error && error.message.trim()) {
    return { message: error.message, isUnauthorized: false };
  }

  return {
    message: "Failed to change password. Please try again.",
    isUnauthorized: false,
  };
}

type CurrentAdminApiResponse = AdminUser | { admin: AdminUser };

/**
 * Fetches the authenticated administrator's profile from GET /api/admin/me.
 */
export async function getCurrentAdminProfile(): Promise<AdminUser> {
  const session = getStoredAuthSession();
  if (!session?.token) {
    throw new UnauthorizedSessionError();
  }

  const scheme = session.tokenType?.trim() || "Bearer";
  const { data } = await apiClient.get<CurrentAdminApiResponse>(
    "/api/admin/me",
    {
      headers: {
        Authorization: `${scheme} ${session.token}`,
      },
    }
  );

  const rawAdmin =
    data && typeof data === "object" && "admin" in data ? data.admin : data;

  if (
    !rawAdmin ||
    typeof rawAdmin !== "object" ||
    (!rawAdmin.email && !rawAdmin.name)
  ) {
    throw new Error("Invalid admin profile response from server.");
  }

  return normalizeAdminUser(rawAdmin);
}

/**
 * Interprets GET /api/admin/me failures into UI messages and unauthorized flags.
 */
export function parseAdminProfileError(error: unknown): {
  message: string;
  isUnauthorized: boolean;
} {
  if (error instanceof UnauthorizedSessionError) {
    return { message: error.message, isUnauthorized: true };
  }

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
          "Access denied. Your admin account is disabled or unauthorized.",
        isUnauthorized: true,
      };
    }

    if (serverMessage) {
      return { message: serverMessage, isUnauthorized: false };
    }

    if (!hasResponse) {
      return {
        message: "Unable to reach server while loading admin profile.",
        isUnauthorized: false,
      };
    }
  }

  if (error instanceof Error && error.message.trim()) {
    return { message: error.message, isUnauthorized: false };
  }

  return {
    message: "Failed to load admin profile.",
    isUnauthorized: false,
  };
}
