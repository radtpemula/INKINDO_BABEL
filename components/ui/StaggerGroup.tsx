"use client";

import { Children, type ReactNode } from "react";
import { Reveal, type RevealDirection } from "./Reveal";

export interface StaggerGroupProps {
  readonly children?: ReactNode;
  readonly className?: string;
  readonly itemClassName?: string;
  readonly stepMs?: number;
  readonly maxDelayMs?: number;
  readonly direction?: RevealDirection;
}

export function StaggerGroup({
  children,
  className = "",
  itemClassName = "",
  stepMs = 70,
  maxDelayMs = 350,
  direction = "up",
}: StaggerGroupProps) {
  const items = Children.toArray(children);

  return (
    <div className={className}>
      {items.map((child, idx) => (
        <Reveal
          key={idx}
          delayMs={Math.min(idx * stepMs, maxDelayMs)}
          direction={direction}
          className={itemClassName}
        >
          {child}
        </Reveal>
      ))}
    </div>
  );
}
