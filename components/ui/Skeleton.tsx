import type { ReactNode } from "react";
import { AlertCircle, Inbox, RotateCcw } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { cn } from "@/lib/utils/cn";

type SkeletonTone = "stone" | "peach";
type SkeletonRounded = "none" | "sm" | "md" | "lg" | "xl" | "full";

interface SkeletonProps {
  className?: string;
  tone?: SkeletonTone;
  rounded?: SkeletonRounded;
}

const ROUNDED_CLASSES: Record<SkeletonRounded, string> = {
  none: "rounded-none",
  sm: "rounded-sm",
  md: "rounded-md",
  lg: "rounded-lg",
  xl: "rounded-xl",
  full: "rounded-full",
};

/**
 * Base warm shimmer placeholder matching the dashboard's stone and peach palette.
 */
export function Skeleton({
  className,
  tone = "stone",
  rounded = "md",
}: SkeletonProps) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "block shrink-0",
        tone === "peach" ? "skeleton-surface-peach" : "skeleton-surface",
        ROUNDED_CLASSES[rounded],
        className
      )}
    />
  );
}

interface StatCardSkeletonProps {
  variant?: "square" | "peach-tile" | "report";
  className?: string;
}

/**
 * Reusable KPI/stat card skeleton matching square KPI cards, peach tiles, and report cards.
 */
export function StatCardSkeleton({
  variant = "square",
  className,
}: StatCardSkeletonProps) {
  if (variant === "peach-tile") {
    return (
      <div
        aria-hidden="true"
        className={cn(
          "flex items-center gap-3 rounded-none border border-[#F6DFCE] bg-[#FDF4EC] px-3.5 py-3",
          className
        )}
      >
        <Skeleton tone="peach" rounded="none" className="h-10 w-10" />
        <div className="min-w-0 flex-1 space-y-1.5">
          <Skeleton tone="peach" className="h-5 w-16" />
          <Skeleton tone="peach" className="h-3 w-24" />
        </div>
      </div>
    );
  }

  if (variant === "report") {
    return (
      <section
        aria-hidden="true"
        className={cn(
          "rounded-2xl border border-[#E7E1D8] bg-white p-5 shadow-[0_8px_24px_rgba(92,74,54,0.04)]",
          className
        )}
      >
        <div className="flex items-center justify-between gap-3">
          <Skeleton className="h-3.5 w-24" />
          <Skeleton tone="peach" rounded="xl" className="h-9 w-9" />
        </div>
        <Skeleton className="mt-4 h-7 w-24" />
      </section>
    );
  }

  return (
    <Card square className={cn("p-4 sm:p-5", className)}>
      <div aria-hidden="true" className="flex items-center justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-2">
          <Skeleton className="h-2.5 w-28" />
          <Skeleton className="h-7 w-20" />
        </div>
        <Skeleton tone="peach" rounded="none" className="h-10 w-10" />
      </div>
    </Card>
  );
}

const CHART_BAR_HEIGHTS = [76, 48, 62, 36, 54, 68, 42, 72, 50, 60, 44, 56];
const CHART_AXIS_TICKS = [0, 1, 2, 3, 4];

interface BarChartSkeletonProps {
  bars?: number;
  heightClassName?: string;
  className?: string;
}

/**
 * Reusable bar chart skeleton matching the report distribution and ward verification charts.
 */
export function BarChartSkeleton({
  bars = 10,
  heightClassName = "h-[320px]",
  className,
}: BarChartSkeletonProps) {
  const barIndices = Array.from({ length: bars }, (_, idx) => idx);

  return (
    <div
      aria-busy="true"
      aria-label="Loading chart data"
      className={cn("flex", heightClassName, className)}
    >
      <div className="flex w-[58px] shrink-0 flex-col justify-between pb-[44px] pr-2">
        {CHART_AXIS_TICKS.map((tick) => (
          <Skeleton key={tick} className="ml-auto h-2.5 w-8" />
        ))}
      </div>

      <div className="relative flex min-w-0 flex-1 items-end overflow-hidden border-b border-l border-[#EAE4DC]">
        <div className="pointer-events-none absolute inset-0 bottom-[44px] flex flex-col justify-between">
          {CHART_AXIS_TICKS.map((line) => (
            <div
              key={line}
              className="border-t border-dashed border-[#EEE8E1]"
            />
          ))}
        </div>

        <div className="relative z-10 flex h-full w-full items-end gap-2 px-3 pb-2 sm:gap-4 sm:px-6">
          {barIndices.map((idx) => {
            const pct = CHART_BAR_HEIGHTS[idx % CHART_BAR_HEIGHTS.length];
            return (
              <div
                key={idx}
                className="flex h-full min-w-0 flex-1 flex-col items-center justify-end"
              >
                <Skeleton className="mb-2 h-3 w-8" />
                <div className="flex w-full max-w-[76px] flex-1 items-end justify-center">
                  <div
                    aria-hidden="true"
                    className={cn(
                      "w-full rounded-t-lg",
                      idx % 2 === 0
                        ? "skeleton-surface-peach"
                        : "skeleton-surface"
                    )}
                    style={{ height: `${pct}%` }}
                  />
                </div>
                <Skeleton className="mt-3 mb-2 h-3 w-12" />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

const ROW_CELL_WIDTHS = ["w-16", "w-28", "w-36", "w-24", "w-20", "w-24", "w-16", "w-20"];

interface TableRowsSkeletonProps {
  rows?: number;
  columns: number;
  alignLastRight?: boolean;
}

/**
 * Drops directly inside a table <tbody> to preserve exact table headers and column sizing while loading.
 */
export function TableRowsSkeleton({
  rows = 6,
  columns,
  alignLastRight = true,
}: TableRowsSkeletonProps) {
  return (
    <>
      {Array.from({ length: rows }, (_, rowIndex) => (
        <tr key={rowIndex} aria-hidden="true">
          {Array.from({ length: columns }, (__, colIndex) => {
            const isLast = alignLastRight && colIndex === columns - 1;
            const widthClass =
              ROW_CELL_WIDTHS[(rowIndex + colIndex) % ROW_CELL_WIDTHS.length];

            return (
              <td key={colIndex} className="px-4 py-3.5 align-middle">
                <div
                  className={cn(
                    "flex flex-col gap-1.5",
                    isLast && "items-end"
                  )}
                >
                  <Skeleton
                    rounded="md"
                    className={cn("h-3.5", isLast ? "w-16" : widthClass)}
                  />
                  {colIndex === 1 && (
                    <Skeleton rounded="md" className="h-2.5 w-20" />
                  )}
                </div>
              </td>
            );
          })}
        </tr>
      ))}
    </>
  );
}

interface TableCardSkeletonProps {
  rows?: number;
  columns?: number;
  minWidthClassName?: string;
}

/**
 * Full bordered table skeleton card for standalone sections and modal data tables.
 */
export function TableCardSkeleton({
  rows = 5,
  columns = 5,
  minWidthClassName = "min-w-[640px]",
}: TableCardSkeletonProps) {
  return (
    <div
      aria-busy="true"
      aria-label="Loading table data"
      className="overflow-hidden rounded-xl border border-[#EAE4DC]"
    >
      <div className="overflow-x-auto">
        <table className={cn("w-full text-left text-[13px]", minWidthClassName)}>
          <thead className="border-b border-[#EAE4DC] bg-[#FAF8F5]">
            <tr>
              {Array.from({ length: columns }, (_, idx) => (
                <th key={idx} className="px-4 py-3">
                  <Skeleton
                    className={cn(
                      "h-3",
                      idx === columns - 1 ? "ml-auto w-14" : "w-20"
                    )}
                  />
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F2ECE5] bg-white">
            <TableRowsSkeleton rows={rows} columns={columns} />
          </tbody>
        </table>
      </div>
    </div>
  );
}

/**
 * Full report workspace skeleton matching stats cards, color distribution chart, and ward breakdown table.
 */
export function ReportSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading report" className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, idx) => (
          <StatCardSkeleton key={idx} variant="report" />
        ))}
      </div>

      <section className="rounded-2xl border border-[#E7E1D8] bg-white p-5 shadow-[0_8px_24px_rgba(92,74,54,0.04)] sm:p-6">
        <div className="mb-6 flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          <div className="space-y-2">
            <Skeleton className="h-4.5 w-56" />
            <Skeleton className="h-3 w-72" />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Skeleton rounded="lg" className="h-9 w-40" />
            <Skeleton rounded="lg" className="h-9 w-28" />
          </div>
        </div>
        <BarChartSkeleton bars={10} heightClassName="h-[320px]" />
      </section>

      <section className="rounded-2xl border border-[#E7E1D8] bg-white p-5 shadow-[0_8px_24px_rgba(92,74,54,0.04)] sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-2">
          <div className="space-y-1.5">
            <Skeleton className="h-4.5 w-52" />
            <Skeleton className="h-3 w-64" />
          </div>
          <Skeleton className="h-3.5 w-16" />
        </div>
        <TableCardSkeleton
          rows={5}
          columns={6}
          minWidthClassName="min-w-[680px]"
        />
      </section>
    </div>
  );
}

/**
 * Route-level dashboard skeleton shown by Next.js during App Router transitions.
 */
export function DashboardRouteSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading dashboard view"
      className="space-y-5"
    >
      <Card className="p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3.5">
            <Skeleton tone="peach" rounded="xl" className="h-11 w-11" />
            <div className="space-y-2">
              <Skeleton className="h-5 w-48" />
              <Skeleton className="h-3.5 w-72 max-w-full" />
            </div>
          </div>
          <Skeleton tone="peach" rounded="xl" className="h-9 w-36" />
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, idx) => (
          <StatCardSkeleton key={idx} variant="square" />
        ))}
      </div>

      <Card className="p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-2">
            <Skeleton className="h-4.5 w-56" />
            <Skeleton className="h-3 w-64" />
          </div>
          <div className="flex items-center gap-2">
            <Skeleton rounded="xl" className="h-9 w-32" />
            <Skeleton rounded="xl" className="h-9 w-28" />
          </div>
        </div>
        <TableCardSkeleton rows={6} columns={5} />
      </Card>
    </div>
  );
}

/**
 * Shell-level skeleton matching Sidebar + Main viewport during initial auth hydration.
 */
export function DashboardShellSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Restoring session"
      className="flex min-h-screen bg-[#F7F4F0]"
    >
      <aside className="hidden w-[256px] shrink-0 flex-col border-r border-[#EAE4DC] bg-white p-4 lg:flex">
        <div className="mb-6 flex items-center gap-3 rounded-2xl bg-[#FDF0E6] p-3.5">
          <Skeleton tone="peach" rounded="xl" className="h-10 w-10" />
          <div className="flex-1 space-y-1.5">
            <Skeleton tone="peach" className="h-3.5 w-28" />
            <Skeleton tone="peach" className="h-2.5 w-20" />
          </div>
        </div>

        <div className="space-y-2">
          {Array.from({ length: 6 }, (_, idx) => (
            <div key={idx} className="flex items-center gap-3 rounded-xl px-3 py-2.5">
              <Skeleton rounded="md" className="h-4 w-4" />
              <Skeleton className="h-3.5 flex-1" />
            </div>
          ))}
        </div>

        <div className="mt-auto space-y-2 border-t border-[#EFEAE3] pt-4">
          <Skeleton rounded="xl" className="h-9 w-full" />
          <Skeleton rounded="xl" className="h-9 w-full" />
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <main className="mx-auto w-full max-w-[1440px] flex-1 p-3.5 sm:p-6">
          <DashboardRouteSkeleton />
        </main>
      </div>
    </div>
  );
}

interface ErrorBannerProps {
  message: string;
  onRetry?: () => void;
  className?: string;
}

/**
 * Consistent inline error banner with optional Retry trigger.
 */
export function ErrorBanner({
  message,
  onRetry,
  className,
}: ErrorBannerProps) {
  return (
    <div
      role="alert"
      className={cn(
        "flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#F9CBD1] bg-[#FCE8EA] px-3.5 py-2.5 text-xs font-medium text-[#BE123C]",
        className
      )}
    >
      <span className="inline-flex items-center gap-2">
        <AlertCircle className="h-4 w-4 shrink-0" />
        <span>{message}</span>
      </span>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-1 rounded-lg bg-white/80 px-2.5 py-1 text-[11.5px] font-bold text-[#BE123C] transition-colors hover:bg-white"
        >
          <RotateCcw className="h-3 w-3" />
          <span>Retry</span>
        </button>
      )}
    </div>
  );
}

interface TableEmptyRowProps {
  colSpan: number;
  title: string;
  description?: string;
  icon?: ReactNode;
  actionLabel?: string;
  onAction?: () => void;
}

/**
 * Consistent table empty state row with optional clear/retry action.
 */
export function TableEmptyRow({
  colSpan,
  title,
  description,
  icon,
  actionLabel,
  onAction,
}: TableEmptyRowProps) {
  return (
    <tr>
      <td colSpan={colSpan} className="px-4 py-10 text-center">
        <div className="mx-auto flex max-w-sm flex-col items-center">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FDF4EC] text-[#C85014]">
            {icon ?? <Inbox className="h-5 w-5" />}
          </div>
          <p className="mt-2.5 text-sm font-semibold text-[#292524]">{title}</p>
          {description && (
            <p className="mt-1 text-xs text-[#78716C]">{description}</p>
          )}
          {actionLabel && onAction && (
            <button
              type="button"
              onClick={onAction}
              className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-[#F0CEB3] bg-[#FDF4EC] px-3 py-1.5 text-xs font-bold text-[#C85014] transition-colors hover:bg-[#FDE4CF]"
            >
              <RotateCcw className="h-3 w-3" />
              <span>{actionLabel}</span>
            </button>
          )}
        </div>
      </td>
    </tr>
  );
}
