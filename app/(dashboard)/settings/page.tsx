"use client";

import { useState } from "react";
import { CheckCircle2, Save, Settings } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { useDashboard } from "@/lib/context/DashboardContext";

export default function SettingsPage() {
  const { showToast } = useDashboard();
  const [autoSync, setAutoSync] = useState(true);
  const [slaAlerts, setSlaAlerts] = useState(true);
  const [syncInterval, setSyncInterval] = useState("15");

  return (
    <div className="space-y-6">
      <Card className="p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FDF0E6] text-[#D9581A]">
              <Settings className="h-5.5 w-5.5" />
            </div>
            <div>
              <h1 className="text-lg font-extrabold tracking-tight text-[#1C1917] sm:text-xl">
                Electoral Roll OS Settings
              </h1>
              <p className="mt-0.5 text-[13px] text-[#78716C]">
                Configure ERO Node synchronization, BLO SLA thresholds, and
                audit logging for PCMC-MH19.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              showToast(
                `Saved configuration for PCMC-MH19 (${syncInterval} min sync).`
              )
            }
            className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#EC6608] px-4 text-[13px] font-bold text-white shadow-xs transition-colors hover:bg-[#D45516]"
          >
            <Save className="h-4 w-4" />
            <span>Save Preferences</span>
          </button>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-3">
          <div className="flex items-center gap-3 rounded-2xl border border-[#F6DFCE] bg-[#FDF4EC] px-4 py-3">
            <div>
              <p className="text-sm font-extrabold text-[#1C1917]">
                PCMC-MH19
              </p>
              <p className="text-xs font-medium text-[#78716C]">
                Active ERO Node
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-2xl border border-[#F6DFCE] bg-[#FDF4EC] px-4 py-3">
            <div>
              <p className="text-sm font-extrabold text-[#1C1917]">OS V4.2</p>
              <p className="text-xs font-medium text-[#78716C]">
                Electoral Roll Build
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-2xl border border-[#E6E9DF] bg-[#F8FBF5] px-4 py-3">
            <CheckCircle2 className="h-5 w-5 text-[#66BB33]" />
            <div>
              <p className="text-sm font-extrabold text-[#1C1917]">Connected</p>
              <p className="text-xs font-medium text-[#78716C]">
                ECI Sync Status
              </p>
            </div>
          </div>
        </div>

        <div className="mt-5 space-y-3">
          <label className="flex items-center justify-between gap-4 rounded-xl border border-[#EAE4DC] bg-white p-4">
            <div>
              <p className="text-sm font-bold text-[#1C1917]">
                Live ECI / CEO Maharashtra Roll Sync
              </p>
              <p className="text-xs text-[#78716C]">
                Automatically synchronize Form-6, 7, and 8 updates with state
                roll servers.
              </p>
            </div>
            <input
              type="checkbox"
              checked={autoSync}
              onChange={(e) => setAutoSync(e.target.checked)}
              className="h-4.5 w-4.5 accent-[#EC6608]"
            />
          </label>

          <label className="flex items-center justify-between gap-4 rounded-xl border border-[#EAE4DC] bg-white p-4">
            <div>
              <p className="text-sm font-bold text-[#1C1917]">
                SLA Breach Escalation Alerts
              </p>
              <p className="text-xs text-[#78716C]">
                Notify Zone EROs when BLO field verification exceeds 7 working
                days.
              </p>
            </div>
            <input
              type="checkbox"
              checked={slaAlerts}
              onChange={(e) => setSlaAlerts(e.target.checked)}
              className="h-4.5 w-4.5 accent-[#EC6608]"
            />
          </label>

          <div className="flex flex-col gap-3 rounded-xl border border-[#EAE4DC] bg-white p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
            <div>
              <p className="text-sm font-bold text-[#1C1917]">
                Node Polling Interval
              </p>
              <p className="text-xs text-[#78716C]">
                Frequency for heartbeat checks on ERO Node PCMC-MH19.
              </p>
            </div>
            <select
              value={syncInterval}
              onChange={(e) => setSyncInterval(e.target.value)}
              className="h-10 w-full rounded-xl border border-[#E6DFD6] bg-white px-3 text-sm font-semibold text-[#1C1917] focus:border-[#D9581A] focus:outline-none sm:w-auto"
            >
              <option value="5">Every 5 mins</option>
              <option value="15">Every 15 mins</option>
              <option value="30">Every 30 mins</option>
            </select>
          </div>
        </div>
      </Card>
    </div>
  );
}
