import { HeroBanner } from "@/components/dashboard/HeroBanner";
import { KpiStatsGrid } from "@/components/dashboard/KpiStatsGrid";
import { WardVerificationChart } from "@/components/dashboard/WardVerificationChart";
import { VoterDistributionCard } from "@/components/dashboard/VoterDistributionCard";

export default function DashboardPage() {
  return (
    <div className="space-y-5">
      <HeroBanner />
      <KpiStatsGrid />
      <WardVerificationChart />
      <VoterDistributionCard />
    </div>
  );
}
