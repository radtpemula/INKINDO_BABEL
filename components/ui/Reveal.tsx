"use client";

import type { ReactNode } from "react";
import { useInViewOnce } from "@/hooks/useInViewOnce";

export type RevealDirection = "up" | "down" | "none";

export interface RevealProps {
  readonly children?: ReactNode;
  readonly className?: string;
  readonly delayMs?: number;
  readonly direction?: RevealDirection;
  readonly threshold?: number;
}

function getHiddenClass(direction: RevealDirection): string {
  switch (direction) {
    case "up":
      return "reveal-hidden-up";
    case "down":
      return "reveal-hidden-down";
    case "none":
      return "reveal-hidden-none";
  }
}

export function Reveal({
  children,
  className = "",
  delayMs = 0,
  direction = "up",
  threshold = 0.1,
}: RevealProps) {
  const { ref, isVisible } = useInViewOnce<HTMLDivElement>({ threshold });
  const stateClass = isVisible ? "reveal-visible" : getHiddenClass(direction);

  return (
    <div
      ref={ref}
      style={delayMs > 0 ? { transitionDelay: `${delayMs}ms` } : undefined}
      className={`reveal-base ${stateClass} ${className}`.trim()}
    >
      {children}
    </div>
  );
}
