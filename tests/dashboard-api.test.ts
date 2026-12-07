import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { AxiosError, AxiosHeaders, type InternalAxiosRequestConfig } from "axios";
import { apiClient } from "@/lib/api/client";
import {
  getAdminDashboardStats,
  getAdminDashboardVoterDistribution,
  getAdminDashboardWards,
  getAdminDashboardWardVerificationChart,
  parseDashboardStatsError,
  parseDashboardVoterDistributionError,
  parseDashboardWardsError,
} from "@/lib/api/dashboard";
import { saveAuthSession } from "@/lib/auth/session";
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

describe("dashboard API client", () => {
  const originalGet = apiClient.get.bind(apiClient);

  beforeEach(() => {
    browserEnv.reset();
    saveAuthSession({
      token: "test-jwt",
      tokenType: "Bearer",
      expiresIn: "8h",
      admin: SAMPLE_ADMIN,
    });
  });

  afterEach(() => {
    apiClient.get = originalGet;
  });

  it("fetches and normalizes direct and wrapped stats responses", async () => {
    let capturedUrl = "";
    let capturedAuth = "";

    apiClient.get = (async (url: string, config?: { headers?: Record<string, string> }) => {
      capturedUrl = url;
      capturedAuth = config?.headers?.Authorization ?? "";
      return {
        data: {
          data: {
            partyCode: "PTY-DL-01",
            totalVoters: 24,
            totalWards: 2,
            totalBooths: 4,
          },
        },
      };
    }) as typeof apiClient.get;

    const res = await getAdminDashboardStats();
    assert.equal(capturedUrl, "/api/admin/dashboard/stats");
    assert.equal(capturedAuth, "Bearer test-jwt");
    assert.deepEqual(res, {
      partyCode: "PTY-DL-01",
      totalVoters: 24,
      totalWards: 2,
      totalBooths: 4,
    });
  });

  it("maps dashboard ward definitions and forwards trimmed search/zone params", async () => {
    let capturedParams: Record<string, string> | undefined;

    apiClient.get = (async (_url: string, config?: { params?: Record<string, string> }) => {
      capturedParams = config?.params;
      return {
        data: [
          {
            id: 1,
            wardNo: "24",
            name: "Shastri Nagar - Ward 24",
            zone: "Zone A",
            totalElectors: 20,
            pendingBloAudit: 2,
            boothsCount: 3,
            amfCompliantBooths: 3,
            slaCompliance: 90,
            eroOfficer: "A. Kulkarni",
          },
          {
            id: 2,
            wardNo: "W-09",
            name: "Ward 09",
            zone: "Zone A",
            totalElectors: 5,
            pendingBloAudit: 8,
            boothsCount: 1,
            amfCompliantBooths: 1,
            slaCompliance: 88,
            eroOfficer: "R. Jadhav",
          },
        ],
      };
    }) as typeof apiClient.get;

    const wards = await getAdminDashboardWards({
      search: "  Shastri  ",
      zone: "Zone A",
    });

    assert.deepEqual(capturedParams, { search: "Shastri", zone: "Zone A" });
    assert.equal(wards.length, 2);
    assert.equal(wards[0].code, "W-24");
    assert.equal(wards[0].verifiedRoll, 18);
    assert.equal(wards[1].code, "W-09");
    assert.equal(wards[1].verifiedRoll, 0);
  });

  it("fetches ward verification chart data from dedicated endpoint", async () => {
    let capturedUrl = "";
    let capturedParams: Record<string, string> | undefined;

    apiClient.get = (async (url: string, config?: { params?: Record<string, string> }) => {
      capturedUrl = url;
      capturedParams = config?.params;
      return {
        data: {
          partyCode: "PTY-DL-01",
          totalWards: 1,
          wards: [
            {
              id: 1,
              wardNo: "24",
              code: "W-24",
              name: "Shastri Nagar",
              zone: "Zone A",
              totalElectors: 20,
              verifiedRoll: 18,
              pendingBloAudit: 2,
              slaCompliance: 90,
              eroOfficer: "A. Kulkarni",
            },
          ],
        },
      };
    }) as typeof apiClient.get;

    const wards = await getAdminDashboardWardVerificationChart({
      search: "Shastri",
      zone: "Zone A",
    });

    assert.equal(capturedUrl, "/api/admin/dashboard/ward-verification-chart");
    assert.deepEqual(capturedParams, { search: "Shastri", zone: "Zone A" });
    assert.equal(wards.length, 1);
    assert.equal(wards[0].code, "W-24");
    assert.equal(wards[0].verifiedRoll, 18);
    assert.equal(wards[0].pendingBloAudit, 2);
  });

  it("fetches voter distribution segments and joins ward arrays", async () => {
    let capturedParams: Record<string, string> | undefined;

    apiClient.get = (async (_url: string, config?: { params?: Record<string, string> }) => {
      capturedParams = config?.params;
      return {
        data: {
          segments: [
            {
              id: "loyal",
              label: "Loyal",
              color: "#16A34A",
              labelColor: "#FFFFFF",
              pillBg: "#E6F7ED",
              pillText: "#15803D",
              count: 7,
              percentage: 29,
            },
          ],
        },
      };
    }) as typeof apiClient.get;

    const segments = await getAdminDashboardVoterDistribution({
      wards: [" 24 ", "", "25"],
    });

    assert.deepEqual(capturedParams, { wards: "24,25" });
    assert.equal(segments.length, 1);
    assert.equal(segments[0].count, 7);
    assert.equal(segments[0].percentage, 29);
  });

  it("parses 401, 403, and network errors accurately", () => {
    const config = { headers: new AxiosHeaders() } as InternalAxiosRequestConfig;

    const err401 = new AxiosError("Unauthorized", "ERR_BAD_REQUEST", config, undefined, {
      status: 401,
      statusText: "Unauthorized",
      headers: {},
      config,
      data: { error: "Token expired" },
    });
    assert.deepEqual(parseDashboardStatsError(err401), {
      message: "Token expired",
      isUnauthorized: true,
    });

    const err403 = new AxiosError("Forbidden", "ERR_BAD_REQUEST", config, undefined, {
      status: 403,
      statusText: "Forbidden",
      headers: {},
      config,
      data: {},
    });
    assert.equal(parseDashboardWardsError(err403).isUnauthorized, false);
    assert.match(parseDashboardWardsError(err403).message, /Forbidden/i);

    const networkErr = new AxiosError("Network Error", "ERR_NETWORK", config);
    assert.match(
      parseDashboardVoterDistributionError(networkErr).message,
      /Unable to reach server/i
    );
  });
});
