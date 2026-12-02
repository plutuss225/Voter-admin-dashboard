import type { ReactNode } from "react";
import { cn } from "@/lib/utils/cn";

type BadgeTone = "neutral" | "orange" | "green" | "rose" | "amber";

const TONE_CLASSES: Record<BadgeTone, string> = {
  neutral: "bg-[#F3EFEA] text-[#57534E] border border-[#E6E0D8]",
  orange: "bg-[#FDECE0] text-[#C85014] border border-[#F8D3BA]",
  green: "bg-[#E6F7ED] text-[#15803D] border border-[#C6EED6]",
  rose: "bg-[#FCE8EA] text-[#BE123C] border border-[#F9CBD1]",
  amber: "bg-[#FEF3DC] text-[#B45309] border border-[#FBE0AF]",
};

interface BadgeProps {
  children: ReactNode;
  tone?: BadgeTone;
  className?: string;
}

export function Badge({ children, tone = "neutral", className }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold leading-4 whitespace-nowrap",
        TONE_CLASSES[tone],
        className
      )}
    >
      {children}
    </span>
  );
}
