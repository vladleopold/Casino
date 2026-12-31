"use client";

import { useEffect, useRef, type CSSProperties, type PropsWithChildren } from "react";
import type { PlatformEventName } from "@slotcity/analytics-schema";
import type { TrackerCapturePayload } from "@slotcity/tracking";

import { useSlotcityAnalyticsCapture } from "./analytics-context";

type RevealDomProps = {
  id?: string;
  style?: CSSProperties;
  title?: string;
  role?: string;
  tabIndex?: number;
  "aria-label"?: string;
  "aria-hidden"?: boolean;
  "data-block-id"?: string;
  "data-block-name"?: string;
};

interface RevealProps extends PropsWithChildren, RevealDomProps {
  className?: string;
  delay?: number;
  trackView?: {
    event: PlatformEventName;
    payload?: TrackerCapturePayload;
  };
}

export function Reveal({
  children,
  className = "",
  delay = 0,
  trackView,
  ...rest
}: RevealProps) {
  const elementRef = useRef<HTMLDivElement>(null);
  const hasRevealedRef = useRef(false);
  const hasTrackedViewportRef = useRef(false);
  const capture = useSlotcityAnalyticsCapture();

  useEffect(() => {
    const element = elementRef.current;
    if (!element || hasRevealedRef.current) {
      return;
    }

    const trackOnce = () => {
      if (!trackView || hasTrackedViewportRef.current) {
        return;
      }

      hasTrackedViewportRef.current = true;
      void capture(trackView.event, trackView.payload);
    };

    if (typeof IntersectionObserver === "undefined") {
      hasRevealedRef.current = true;
      element.classList.remove("slotcity-reveal-pending");
      element.classList.add("slotcity-reveal-visible");
      trackOnce();
      return;
    }

    const rect = element.getBoundingClientRect();
    if (rect.top > window.innerHeight + 100) {
      element.classList.add("slotcity-reveal-pending");
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) {
          return;
        }

        hasRevealedRef.current = true;
        element.classList.remove("slotcity-reveal-pending");
        element.classList.add("slotcity-reveal-visible");
        trackOnce();
        observer.unobserve(element);
      },
      { rootMargin: "100px" }
    );

    observer.observe(element);
    return () => observer.disconnect();
  }, [capture, trackView?.event, trackView?.payload]);

  const style = {
    ...rest.style,
    "--slotcity-reveal-delay": `${delay}s`
  } as CSSProperties;

  return (
    <div
      {...rest}
      ref={elementRef}
      className={className}
      style={style}
    >
      {children}
    </div>
  );
}
