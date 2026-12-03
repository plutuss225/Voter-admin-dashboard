import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { AxiosError, AxiosHeaders, type AxiosAdapter, type InternalAxiosRequestConfig } from "axios";
import { apiClient } from "@/lib/api/client";
import { getStoredAuthSession, saveAuthSession } from "@/lib/auth/session";
import { installMockBrowserEnv } from "./helpers/browser-env";

const browserEnv = installMockBrowserEnv();

const SAMPLE_ADMIN = {
  id: 1,
  name: "Admin",
  email: "admin@example.com",
  role: "admin",
  isActive: true,
  lastLoginAt: null,
  createdAt: "2026-12-01T00:00:00.000Z",
};

function make401Adapter(serverErrorMessage: string): AxiosAdapter {
  return async (config: InternalAxiosRequestConfig) => {
    throw new AxiosError("Unauthorized", "ERR_BAD_REQUEST", config, undefined, {
      status: 401,
      statusText: "Unauthorized",
      headers: new AxiosHeaders(),
      config,
      data: { error: serverErrorMessage },
    });
  };
}

describe("global 401 interceptor", () => {
  const originalAdapter = apiClient.defaults.adapter;
  let redirectedTo: string[] = [];

  beforeEach(() => {
    browserEnv.reset();
    redirectedTo = [];
    Object.defineProperty(window, "location", {
      value: {
        protocol: "http:",
        pathname: "/wards",
        replace: (url: string) => {
          redirectedTo.push(url);
        },
      },
      configurable: true,
      writable: true,
    });

    saveAuthSession({
      token: "active-jwt",
      tokenType: "Bearer",
      expiresIn: "8h",
      admin: SAMPLE_ADMIN,
    });
  });

  afterEach(() => {
    apiClient.defaults.adapter = originalAdapter;
  });

  it("clears session and redirects to /login on 401 from protected APIs", async () => {
    apiClient.defaults.adapter = make401Adapter("Authentication token expired");

    await assert.rejects(
      () => apiClient.get("/api/admin/dashboard/stats"),
      (err: unknown) => err instanceof AxiosError && err.response?.status === 401
    );

    assert.equal(getStoredAuthSession(), null);
    assert.deepEqual(redirectedTo, ["/login"]);
  });

  it("does not clear session or redirect on /api/admin/login 401", async () => {
    Object.assign(window.location, { pathname: "/login" });
    apiClient.defaults.adapter = make401Adapter("Invalid email or password");

    await assert.rejects(
      () => apiClient.post("/api/admin/login", { email: "a@b.com", password: "bad" }),
      (err: unknown) => err instanceof AxiosError && err.response?.status === 401
    );

    assert.ok(getStoredAuthSession());
    assert.deepEqual(redirectedTo, []);
  });

  it("keeps session for wrong current password 401 but logs out on token 401", async () => {
    apiClient.defaults.adapter = make401Adapter("Current password is incorrect");

    await assert.rejects(
      () => apiClient.post("/api/admin/change-password", {}),
      (err: unknown) => err instanceof AxiosError && err.response?.status === 401
    );
    assert.ok(getStoredAuthSession());
    assert.deepEqual(redirectedTo, []);

    apiClient.defaults.adapter = make401Adapter("Unauthorized token");
    await assert.rejects(
      () => apiClient.post("/api/admin/change-password", {}),
      (err: unknown) => err instanceof AxiosError && err.response?.status === 401
    );
    assert.equal(getStoredAuthSession(), null);
    assert.deepEqual(redirectedTo, ["/login"]);
  });
});
