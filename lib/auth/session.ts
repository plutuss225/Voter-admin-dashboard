export interface AdminUser {
  id: number;
  name: string;
  email: string;
  role: string;
  partyId?: number | null;
  partyCode?: string | null;
  partyName?: string | null;
  party_name?: string | null;
  party?: string | null;
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
}

/**
 * Normalizes optional backend field aliases (such as party_name) onto AdminUser.
 */
export function normalizeAdminUser(raw: AdminUser): AdminUser {
  const partyName =
    raw.partyName?.trim() ||
    raw.party_name?.trim() ||
    raw.party?.trim() ||
    null;
  const partyCode = raw.partyCode?.trim() || null;

  return {
    ...raw,
    partyCode,
    partyName,
  };
}

export interface AdminAuthSession {
  token: string;
  tokenType: string;
  expiresIn: string | number | null;
  admin: AdminUser;
  persistent?: boolean;
}

const AUTH_TOKEN_COOKIE = "pcmc_admin_token";
const AUTH_META_COOKIE = "pcmc_admin_session";
const LEGACY_LOCAL_STORAGE_KEY = "pcmc_admin_auth_session";
const AUTH_CHANGE_EVENT = "pcmc-auth-session-change";
const AUTH_BROADCAST_CHANNEL = "pcmc-auth-session-channel";
// 400 days is the maximum persistent cookie lifetime allowed by modern browsers.
const PERSISTENT_COOKIE_MAX_AGE_SECONDS = 400 * 24 * 60 * 60;

interface StoredSessionMeta {
  tokenType: string;
  expiresIn: string | number | null;
  admin: AdminUser;
  persistent?: boolean;
}

function getCookieValue(name: string): string | null {
  if (typeof document === "undefined") {
    return null;
  }

  const prefix = `${name}=`;
  const cookies = document.cookie ? document.cookie.split("; ") : [];
  for (const cookie of cookies) {
    if (cookie.startsWith(prefix)) {
      try {
        return decodeURIComponent(cookie.slice(prefix.length));
      } catch {
        return null;
      }
    }
  }

  return null;
}

function setCookieValue(
  name: string,
  value: string,
  maxAgeSeconds?: number
): void {
  if (typeof document === "undefined") {
    return;
  }

  const secureFlag =
    typeof window !== "undefined" && window.location.protocol === "https:"
      ? "; Secure"
      : "";

  const persistenceAttrs =
    typeof maxAgeSeconds === "number"
      ? `; Max-Age=${maxAgeSeconds}; Expires=${new Date(
          Date.now() + maxAgeSeconds * 1000
        ).toUTCString()}`
      : "";

  document.cookie = `${name}=${encodeURIComponent(
    value
  )}${persistenceAttrs}; Path=/; SameSite=Lax${secureFlag}`;
}

function deleteCookieValue(name: string): void {
  if (typeof document === "undefined") {
    return;
  }

  const secureFlag =
    typeof window !== "undefined" && window.location.protocol === "https:"
      ? "; Secure"
      : "";

  document.cookie = `${name}=; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT; Path=/; SameSite=Lax${secureFlag}`;
}

function notifyAuthChange(): void {
  if (typeof window === "undefined") {
    return;
  }

  window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));

  if (typeof BroadcastChannel !== "undefined") {
    try {
      const channel = new BroadcastChannel(AUTH_BROADCAST_CHANNEL);
      channel.postMessage({ updatedAt: Date.now() });
      channel.close();
    } catch {
      // Ignore BroadcastChannel errors in restricted contexts.
    }
  }
}

/**
 * Reads the persisted admin session from browser cookies.
 */
export function getStoredAuthSession(): AdminAuthSession | null {
  if (typeof document === "undefined") {
    return null;
  }

  try {
    const token = getCookieValue(AUTH_TOKEN_COOKIE);
    const rawMeta = getCookieValue(AUTH_META_COOKIE);
    if (!token || !token.trim() || !rawMeta) {
      return null;
    }

    const parsedMeta = JSON.parse(rawMeta) as Partial<StoredSessionMeta>;
    if (!parsedMeta?.admin || typeof parsedMeta.admin !== "object") {
      return null;
    }

    return {
      token,
      tokenType: parsedMeta.tokenType?.trim() || "Bearer",
      expiresIn: parsedMeta.expiresIn ?? null,
      admin: parsedMeta.admin as AdminUser,
      persistent: parsedMeta.persistent ?? true,
    };
  } catch {
    return null;
  }
}

export interface SaveAuthSessionOptions {
  persistent?: boolean;
}

/**
 * Persists the admin session in browser cookies (persistent or session-scoped) and notifies active listeners.
 */
export function saveAuthSession(
  session: AdminAuthSession,
  options: SaveAuthSessionOptions = {}
): void {
  if (typeof document === "undefined") {
    return;
  }

  const persistent = options.persistent ?? session.persistent ?? true;

  const meta: StoredSessionMeta = {
    tokenType: session.tokenType?.trim() || "Bearer",
    expiresIn: session.expiresIn ?? null,
    admin: session.admin,
    persistent,
  };

  const maxAge = persistent ? PERSISTENT_COOKIE_MAX_AGE_SECONDS : undefined;

  setCookieValue(AUTH_TOKEN_COOKIE, session.token, maxAge);
  setCookieValue(AUTH_META_COOKIE, JSON.stringify(meta), maxAge);

  notifyAuthChange();
}

/**
 * Clears the persisted admin cookies on explicit logout and notifies listeners.
 */
export function clearAuthSession(): void {
  if (typeof document === "undefined") {
    return;
  }

  deleteCookieValue(AUTH_TOKEN_COOKIE);
  deleteCookieValue(AUTH_META_COOKIE);

  try {
    window.localStorage.removeItem(LEGACY_LOCAL_STORAGE_KEY);
  } catch {
    // Ignore storage cleanup errors.
  }

  notifyAuthChange();
}

/**
 * Subscribes to auth cookie changes across the current tab and other browser tabs.
 */
export function subscribeAuthSession(listener: () => void): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }

  const handleVisibilityOrFocus = () => {
    listener();
  };

  window.addEventListener(AUTH_CHANGE_EVENT, listener);
  window.addEventListener("focus", handleVisibilityOrFocus);
  document.addEventListener("visibilitychange", handleVisibilityOrFocus);

  let channel: BroadcastChannel | null = null;
  if (typeof BroadcastChannel !== "undefined") {
    try {
      channel = new BroadcastChannel(AUTH_BROADCAST_CHANNEL);
      channel.onmessage = () => listener();
    } catch {
      channel = null;
    }
  }

  return () => {
    window.removeEventListener(AUTH_CHANGE_EVENT, listener);
    window.removeEventListener("focus", handleVisibilityOrFocus);
    document.removeEventListener("visibilitychange", handleVisibilityOrFocus);
    channel?.close();
  };
}
