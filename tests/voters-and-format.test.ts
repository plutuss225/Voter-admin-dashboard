import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  formatColorOptionLabel,
  formatStatusOptionLabel,
  getVoterStatusDisplay,
  type VoterStatusColor,
} from "@/lib/api/voters";
import { formatIndianNumber } from "@/lib/utils/format";

const SAMPLE_COLORS: VoterStatusColor[] = [
  { colorCode: "green", meaning: "loyal", status: "loyal" },
  { colorCode: "pending", meaning: null, status: "pending" },
];

describe("voter status helpers and formatting", () => {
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
});
