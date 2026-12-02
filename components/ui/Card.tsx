import type { ReactNode } from "react";
import { cn } from "@/lib/utils/cn";

interface CardProps {
  children: ReactNode;
  className?: string;
  square?: boolean;
}

export function Card({ children, className, square = false }: CardProps) {
  return (
    <div
      className={cn(
        square ? "rounded-none" : "rounded-2xl",
        "border border-[#EAE4DC] bg-white shadow-[0_1px_3px_rgba(28,25,23,0.03)]",
        className
      )}
    >
      {children}
    </div>
  );
}
