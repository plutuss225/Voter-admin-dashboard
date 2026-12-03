import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { AxiosError, AxiosHeaders, type InternalAxiosRequestConfig } from "axios";
import { apiClient } from "@/lib/api/client";
import {
  getAdminReportStats,
  getStatusColorsReport,
  parseReportsError,
} from "@/lib/api/reports";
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

describe("reports API client", () => {
  const originalGet = apiClient.get.bind(apiClient);

  beforeEach(() => {
    browserEnv.reset();
    saveAuthSession({
      token: "report-jwt",
      tokenType: "Bearer",
      expiresIn: "8h",
      admin: SAMPLE_ADMIN,
    });
  });

  afterEach(() => {
    apiClient.get = originalGet;
  });

  it("attaches startDate and endDate only when both are provided", async () => {
    const capturedQueries: Array<Record<string, string> | undefined> = [];

    apiClient.get = (async (_url: string, config?: { params?: Record<string, string> }) => {
      capturedQueries.push(config?.params);
      return {
        data: {
          partyCode: "PTY-DL-01",
          totalVoters: 24,
          visitedVoters: 21,
          pendingVoters: 3,
          totalBooths: 4,
        },
      };
    }) as typeof apiClient.get;

    await getAdminReportStats({
      wards: ["24", "25"],
      startDate: "2026-12-01",
      endDate: "",
    });
    assert.deepEqual(capturedQueries[0], { wards: "24,25" });

    await getAdminReportStats({
      wards: ["24", "25"],
      startDate: "2026-12-01",
      endDate: "2026-12-03",
    });
    assert.deepEqual(capturedQueries[1], {
      wards: "24,25",
      startDate: "2026-12-01",
      endDate: "2026-12-03",
    });
  });

  it("normalizes status colors report payload defaults", async () => {
    apiClient.get = (async () => ({
      data: {
        partyCode: "PTY-DL-01",
        totalVoters: 24,
        visitedVoters: 21,
        pendingVoters: 3,
        votedCount: 14,
        counts: { green: 7, pending: 3 },
        statusColors: [
          {
            colorCode: "green",
            meaning: "loyal",
            status: "loyal",
            count: 7,
            percentage: 29.17,
          },
        ],
        byWard: [],
      },
    })) as typeof apiClient.get;

    const report = await getStatusColorsReport({ date: "2026-12-03" });
    assert.equal(report.partyCode, "PTY-DL-01");
    assert.equal(report.totalVoters, 24);
    assert.equal(report.counts.green, 7);
    assert.equal(report.statusColors.length, 1);
    assert.deepEqual(report.byWard, []);
  });

  it("parses 400 and 401 report errors cleanly", () => {
    const config = { headers: new AxiosHeaders() } as InternalAxiosRequestConfig;

    const err400 = new AxiosError("Bad Request", "ERR_BAD_REQUEST", config, undefined, {
      status: 400,
      statusText: "Bad Request",
      headers: {},
      config,
      data: { error: "Invalid date format" },
    });
    assert.deepEqual(parseReportsError(err400), {
      message: "Invalid date format",
      isUnauthorized: false,
    });

    const err401 = new AxiosError("Unauthorized", "ERR_BAD_REQUEST", config, undefined, {
      status: 401,
      statusText: "Unauthorized",
      headers: {},
      config,
      data: {},
    });
    assert.equal(parseReportsError(err401).isUnauthorized, true);
  });
});
