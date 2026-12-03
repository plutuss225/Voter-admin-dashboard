import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import {
  clearAuthSession,
  getStoredAuthSession,
  normalizeAdminUser,
  saveAuthSession,
  subscribeAuthSession,
  type AdminAuthSession,
} from "@/lib/auth/session";
import { installMockBrowserEnv } from "./helpers/browser-env";

const browserEnv = installMockBrowserEnv();

const BASE_ADMIN = {
  id: 1,
  name: "Admin User",
  email: "admin@example.com",
  role: "admin",
  partyName: "Janata Vikas Morcha",
  isActive: true,
  lastLoginAt: "2026-12-03T07:00:00.000Z",
  createdAt: "2026-12-01T07:00:00.000Z",
};

describe("auth session helpers", () => {
  beforeEach(() => {
    browserEnv.reset();
  });

  it("normalizes partyName from party_name or party fallbacks", () => {
    const fromAlias = normalizeAdminUser({
      ...BASE_ADMIN,
      partyName: null,
      party_name: "  Party Alpha  ",
    });
    assert.equal(fromAlias.partyName, "Party Alpha");

    const fromParty = normalizeAdminUser({
      ...BASE_ADMIN,
      partyName: "",
      party_name: "",
      party: "Party Beta",
    });
    assert.equal(fromParty.partyName, "Party Beta");

    const emptyParty = normalizeAdminUser({
      ...BASE_ADMIN,
      partyName: "   ",
      party_name: null,
      party: undefined,
    });
    assert.equal(emptyParty.partyName, null);
  });

  it("saves and restores a persistent session by default", () => {
    const session: AdminAuthSession = {
      token: "jwt-token-123",
      tokenType: "Bearer",
      expiresIn: "8h",
      admin: BASE_ADMIN,
    };

    saveAuthSession(session);

    const tokenCookie = browserEnv.cookieJar.get("pcmc_admin_token");
    const metaCookie = browserEnv.cookieJar.get("pcmc_admin_session");
    assert.ok(tokenCookie?.raw.includes("Max-Age="));
    assert.ok(metaCookie?.raw.includes("Max-Age="));

    const restored = getStoredAuthSession();
    assert.ok(restored);
    assert.equal(restored.token, "jwt-token-123");
    assert.equal(restored.tokenType, "Bearer");
    assert.equal(restored.persistent, true);
    assert.equal(restored.admin.email, "admin@example.com");
  });

  it("omits Max-Age and Expires when persistent is false", () => {
    const session: AdminAuthSession = {
      token: "session-only-jwt",
      tokenType: "Bearer",
      expiresIn: "8h",
      admin: BASE_ADMIN,
    };

    saveAuthSession(session, { persistent: false });

    const tokenCookie = browserEnv.cookieJar.get("pcmc_admin_token");
    const metaCookie = browserEnv.cookieJar.get("pcmc_admin_session");
    assert.ok(tokenCookie);
    assert.ok(metaCookie);
    assert.equal(tokenCookie.raw.includes("Max-Age="), false);
    assert.equal(tokenCookie.raw.includes("Expires="), false);

    const restored = getStoredAuthSession();
    assert.ok(restored);
    assert.equal(restored.persistent, false);
    assert.equal(restored.token, "session-only-jwt");
  });

  it("clears cookies and notifies subscribers on logout", () => {
    saveAuthSession({
      token: "jwt-token-123",
      tokenType: "Bearer",
      expiresIn: null,
      admin: BASE_ADMIN,
    });
    window.localStorage.setItem("pcmc_admin_auth_session", "legacy");

    let calls = 0;
    const unsubscribe = subscribeAuthSession(() => {
      calls += 1;
    });

    clearAuthSession();
    assert.equal(getStoredAuthSession(), null);
    assert.equal(window.localStorage.getItem("pcmc_admin_auth_session"), null);
    assert.equal(calls, 1);

    unsubscribe();
    saveAuthSession({
      token: "jwt-token-456",
      tokenType: "Bearer",
      expiresIn: null,
      admin: BASE_ADMIN,
    });
    assert.equal(calls, 1);
  });

  it("returns null when stored session cookies are incomplete or malformed", () => {
    document.cookie = "pcmc_admin_token=abc";
    assert.equal(getStoredAuthSession(), null);

    document.cookie = "pcmc_admin_session=%7Bnot-json";
    assert.equal(getStoredAuthSession(), null);
  });
});
