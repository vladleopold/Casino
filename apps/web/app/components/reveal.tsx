"use client";

import { useEffect, useRef, useState, type CSSProperties, type PropsWithChildren } from "react";
import type { PlatformEventName } from "@slotcity/analytics-schema";
import type { TrackerCapturePayload } from "@slotcity/tracking";

import { useSlotcityAnalytics } from "./analytics-context";
import { shouldAnimateReveal } from "./reveal-animation.js";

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
  aboveTheFold?: boolean;
  trackView?: {
    event: PlatformEventName;
    payload?: TrackerCapturePayload;
  };
}

export function Reveal({
  children,
  className = "",
  delay = 0,
  aboveTheFold = false,
  trackView,
  style,
  ...rest
}: RevealProps) {
  const { capture } = useSlotcityAnalytics();
  const elementRef = useRef<HTMLDivElement>(null);
  const hasTrackedViewportRef = useRef(false);
  const trackViewRef = useRef(trackView);
  const captureRef = useRef(capture);
  trackViewRef.current = trackView;
  captureRef.current = capture;

  const [isVisible, setIsVisible] = useState(
    !shouldAnimateReveal({ aboveTheFold })
  );

  useEffect(() => {
    const element = elementRef.current;
    if (!element) {
      return undefined;
    }

    const reveal = () => {
      setIsVisible(true);
      const currentTrackView = trackViewRef.current;
      if (!currentTrackView || hasTrackedViewportRef.current) {
        return;
      }

      hasTrackedViewportRef.current = true;
      void captureRef.current(currentTrackView.event, currentTrackView.payload);
    };

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setIsVisible(true);
    }

    if (!("IntersectionObserver" in window)) {
      reveal();
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          reveal();
          observer.disconnect();
        }
      },
      { rootMargin: "100px" }
    );

    observer.observe(element);
    return () => observer.disconnect();
  }, [aboveTheFold]);

  const revealClassName = [
    "slotcity-reveal",
    isVisible ? "is-visible" : "",
    className
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div
      {...rest}
      ref={elementRef}
      className={revealClassName}
      style={{
        ...style,
        transitionDelay: style?.transitionDelay ?? `${delay}s`
      }}
    >
      {children}
    </div>
  );
}
