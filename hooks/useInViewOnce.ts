"use client";

import { useEffect, useRef, useState } from "react";

export interface UseInViewOnceOptions {
  readonly threshold?: number;
  readonly rootMargin?: string;
}

export function useInViewOnce<T extends HTMLElement = HTMLDivElement>(
  options?: UseInViewOnceOptions
) {
  const ref = useRef<T | null>(null);
  const hasRevealedRef = useRef(false);
  const [isVisible, setIsVisible] = useState(true);

  const threshold = options?.threshold ?? 0.1;
  const rootMargin = options?.rootMargin ?? "0px 0px -24px 0px";

  useEffect(() => {
    if (hasRevealedRef.current) return;

    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReducedMotion || typeof IntersectionObserver === "undefined") {
      hasRevealedRef.current = true;
      return;
    }

    const element = ref.current;
    if (!element) return;

    let isCleanedUp = false;
    const observer = new IntersectionObserver(
      (entries) => {
        if (isCleanedUp) return;
        const entry = entries[0];
        if (!entry) return;

        if (entry.isIntersecting) {
          hasRevealedRef.current = true;
          setIsVisible(true);
          observer.disconnect();
          return;
        }

        if (entry.boundingClientRect.top > 0 && !hasRevealedRef.current) {
          setIsVisible(false);
        } else {
          hasRevealedRef.current = true;
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { threshold, rootMargin }
    );

    observer.observe(element);
    return () => {
      isCleanedUp = true;
      observer.disconnect();
    };
  }, [threshold, rootMargin]);

  return { ref, isVisible } as const;
}
