"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, BarChart3, RefreshCw, Search } from "lucide-react";
import { Card } from "@/components/ui/Card";
import {
  getStoredAuthToken,
  getVoterFrequency,
  type VoterFrequencyItem,
} from "@/lib/api/events";

export default function VoterFrequencyPage() {
  const [items, setItems] = useState<VoterFrequencyItem[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchFrequency = useCallback(async () => {
    const token = getStoredAuthToken();
    if (!token) {
      setError("Please sign in on the Events page first to load voter frequency.");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await getVoterFrequency({ search, page, limit: 10 });
      setItems(res.data);
      setTotal(res.pagination.total);
      setTotalPages(Math.max(1, res.pagination.totalPages));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load voter frequency"
      );
    } finally {
      setLoading(false);
    }
  }, [search, page]);

  useEffect(() => {
    fetchFrequency();
  }, [fetchFrequency]);

  return (
    <div className="space-y-5">
      <Card className="p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#FDF0E6] text-[#EC6608]">
              <BarChart3 className="h-5.5 w-5.5" />
            </div>
            <div>
              <h1 className="text-lg font-extrabold tracking-tight text-[#1C1917] sm:text-xl">
                Voter Event Frequency
              </h1>
              <p className="mt-0.5 text-[13px] text-[#78716C]">
                Voters ranked by number of event visits
              </p>
            </div>
          </div>

          <Link
            href="/events"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6DFD6] bg-white px-3.5 py-2 text-xs font-semibold text-[#44403C] hover:bg-[#FAF7F2]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Events
          </Link>
        </div>
      </Card>

      <Card className="p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="text-xs font-bold text-[#78716C]">
            {total} Voter{total === 1 ? "" : "s"}
          </div>

          <div className="flex w-full items-center gap-2 sm:w-auto">
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[#9CA3AF]" />
              <input
                type="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search name, EPIC, mobile, ward..."
                className="h-9.5 w-full rounded-xl border border-[#E6DFD6] bg-white pr-3 pl-9 text-[12.5px] text-[#292524] focus:border-[#EC6608] focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={fetchFrequency}
              disabled={loading}
              aria-label="Refresh voter frequency"
              className="inline-flex h-9.5 w-9.5 shrink-0 items-center justify-center rounded-xl border border-[#E6DFD6] bg-white text-[#57534E] hover:bg-[#FAF7F2] disabled:opacity-50"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            </button>
          </div>
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
            {error}
          </div>
        )}

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-left text-[13px]">
            <thead>
              <tr className="border-b border-[#EFE8DF] text-[11px] font-bold uppercase tracking-wider text-[#78716C]">
                <th className="py-3 pr-4">Voter Name</th>
                <th className="py-3 pr-4">EPIC Number</th>
                <th className="py-3 pr-4">Mobile</th>
                <th className="py-3 pr-4">Ward</th>
                <th className="py-3 pr-4">Visits</th>
                <th className="py-3 text-right">Last Visited</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F5EFE6]">
              {items.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="py-10 text-center text-xs text-[#78716C]"
                  >
                    {loading
                      ? "Loading voter frequency..."
                      : "No voter visits found."}
                  </td>
                </tr>
              ) : (
                items.map((item) => (
                  <tr key={item.voterId} className="hover:bg-[#FAF7F2]/60">
                    <td className="py-3.5 pr-4 font-semibold text-[#1C1917]">
                      {item.fullName}
                    </td>
                    <td className="py-3.5 pr-4 text-[#44403C]">
                      {item.epicNumber}
                    </td>
                    <td className="py-3.5 pr-4 text-[#44403C]">
                      {item.mobile ?? "—"}
                    </td>
                    <td className="py-3.5 pr-4 text-[#44403C]">
                      {item.wardNo ?? "—"}
                    </td>
                    <td className="py-3.5 pr-4">
                      <span className="inline-flex items-center rounded-full bg-[#FDF0E6] px-2.5 py-0.5 text-xs font-bold text-[#C85014]">
                        {item.visitCount}
                      </span>
                    </td>
                    <td className="py-3.5 text-right text-xs text-[#57534E]">
                      {item.lastVisitedAt
                        ? new Date(item.lastVisitedAt).toLocaleString()
                        : "—"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="mt-4 flex items-center justify-between border-t border-[#EFE8DF] pt-4 text-xs text-[#57534E]">
            <span>
              Page {page} of {totalPages}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-lg border border-[#E6DFD6] px-3 py-1.5 font-semibold disabled:opacity-40"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="rounded-lg border border-[#E6DFD6] px-3 py-1.5 font-semibold disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
