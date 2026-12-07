import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { apiClient } from "@/lib/api/client";
import {
  formatColorOptionLabel,
  formatStatusOptionLabel,
  getAdminEventNameMap,
  getEventVisitVoters,
  getPrOfficeVisitVoters,
  getVoterStatusDisplay,
  type VoterStatusColor,
} from "@/lib/api/voters";
import { formatIndianNumber } from "@/lib/utils/format";

const SAMPLE_COLORS: VoterStatusColor[] = [
  { colorCode: "green", meaning: "loyal", status: "loyal" },
  { colorCode: "pending", meaning: null, status: "pending" },
];

describe("voter status helpers and formatting", () => {
  const originalGet = apiClient.get.bind(apiClient);

  afterEach(() => {
    apiClient.get = originalGet;
  });

  it("formats status and color dropdown labels", () => {
    assert.equal(
      formatStatusOptionLabel(SAMPLE_COLORS[0]),
      "Loyal (Green)"
    );
    assert.equal(formatStatusOptionLabel(SAMPLE_COLORS[1]), "Pending");
    assert.equal(
      formatColorOptionLabel(SAMPLE_COLORS[0]),
      "Green (Loyal)"
    );
    assert.equal(formatColorOptionLabel(SAMPLE_COLORS[1]), "Pending");
  });

  it("resolves voter badge display for known and unknown statuses", () => {
    const known = getVoterStatusDisplay("loyal", "green", SAMPLE_COLORS);
    assert.equal(known.label, "Loyal (Green)");
    assert.match(known.badgeClass, /text-\[#15803D\]/);

    const fallback = getVoterStatusDisplay("custom_status", "unknown", SAMPLE_COLORS);
    assert.equal(fallback.label, "Custom_status");
    assert.match(fallback.badgeClass, /text-\[#57534E\]/);
  });

  it("formats numbers using Indian grouping", () => {
    assert.equal(formatIndianNumber(0), "0");
    assert.equal(formatIndianNumber(24), "24");
    assert.equal(formatIndianNumber(1842624), "18,42,624");
  });

  it("requests event-visits and pr-office-visits endpoints with normalized params", async () => {
    const calls: Array<{ url: string; params?: Record<string, string | number> }> = [];

    apiClient.get = (async (
      url: string,
      config?: { params?: Record<string, string | number> }
    ) => {
      calls.push({ url, params: config?.params });
      return {
        data: {
          data: [],
          pagination: {
            page: 2,
            limit: 10,
            total: 0,
            totalPages: 0,
            hasNextPage: false,
            hasPrevPage: true,
          },
        },
      };
    }) as typeof apiClient.get;

    await getEventVisitVoters({ search: "  Asha  ", wardNo: "24", page: 2, limit: 10 });
    await getPrOfficeVisitVoters({ wards: "25", page: 1, limit: 10 });

    assert.deepEqual(calls, [
      {
        url: "/api/admin/voters/event-visits",
        params: { search: "Asha", wards: "24", page: 2, limit: 10 },
      },
      {
        url: "/api/admin/voters/pr-office-visits",
        params: { wards: "25", page: 1, limit: 10 },
      },
    ]);
  });

  it("maps admin events into an id-to-name lookup record", async () => {
    apiClient.get = (async () => ({
      data: {
        data: [
          { id: 1, eventName: "Ward 24 Townhall" },
          { id: 4, eventName: "Health Camp" },
        ],
      },
    })) as typeof apiClient.get;

    const map = await getAdminEventNameMap();
    assert.deepEqual(map, {
      1: "Ward 24 Townhall",
      4: "Health Camp",
    });
  });
});
