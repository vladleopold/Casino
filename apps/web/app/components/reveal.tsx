"use client";

import { useRef, type CSSProperties, type PropsWithChildren } from "react";
import { motion, useReducedMotion } from "motion/react";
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
  ...rest
}: RevealProps) {
  const prefersReducedMotion = useReducedMotion();
  const animateReveal = shouldAnimateReveal({ aboveTheFold, prefersReducedMotion: prefersReducedMotion ?? false });
  const hasTrackedViewportRef = useRef(false);
  const { capture } = useSlotcityAnalytics();

  return (
    <motion.div
      {...rest}
      className={className}
      initial={animateReveal ? { opacity: 0, y: 22 } : undefined}
      whileInView={animateReveal ? { opacity: 1, y: 0 } : undefined}
      onViewportEnter={() => {
        if (!trackView || hasTrackedViewportRef.current) {
          return;
        }

        hasTrackedViewportRef.current = true;
        void capture(trackView.event, trackView.payload);
      }}
      viewport={{ once: true, margin: "100px" }}
      transition={{ duration: 0.55, delay, ease: "easeOut" }}
    >
      {children}
    </motion.div>
  );
}
