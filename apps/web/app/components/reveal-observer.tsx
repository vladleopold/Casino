"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import type { PlatformEventName } from "@slotcity/analytics-schema";
import type { TrackerCapturePayload } from "@slotcity/tracking";

import { useSlotcityAnalytics } from "./analytics-context";

interface PendingViewEvent {
  event: PlatformEventName;
  payload: TrackerCapturePayload;
}

export function RevealObserver() {
  const pathname = usePathname();
  const { browserIds, capture } = useSlotcityAnalytics();
  const captureRef = useRef(capture);
  const hasBrowserIdsRef = useRef(Boolean(browserIds));
  const pendingEventsRef = useRef<PendingViewEvent[]>([]);

  captureRef.current = capture;
  hasBrowserIdsRef.current = Boolean(browserIds);

  useEffect(() => {
    const emitTrackedView = (element: HTMLElement) => {
      const eventName = element.dataset.trackEvent as PlatformEventName | undefined;
      if (!eventName || element.dataset.viewTracked === "true") return;

      element.dataset.viewTracked = "true";
      let payload: TrackerCapturePayload = {};
      const serializedPayload = element.dataset.trackPayload;
      if (serializedPayload) {
        try {
          payload = JSON.parse(serializedPayload) as TrackerCapturePayload;
        } catch {
          element.dataset.viewTracked = "false";
          return;
        }
      }

      if (hasBrowserIdsRef.current) {
        void captureRef.current(eventName, payload);
      } else {
        pendingEventsRef.current.push({ event: eventName, payload });
      }
    };

    const elements = Array.from(
      document.querySelectorAll<HTMLElement>("[data-slotcity-reveal]")
    );
    const initiallyVisible = elements.filter((element) =>
      element.classList.contains("is-visible")
    );
    initiallyVisible.forEach(emitTrackedView);

    const pendingElements = elements.filter(
      (element) => !element.classList.contains("is-visible")
    );

    if (pendingElements.length === 0) return undefined;
    if (!("IntersectionObserver" in window)) {
      pendingElements.forEach((element) => {
        element.classList.add("is-visible");
        emitTrackedView(element);
      });
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const element = entry.target as HTMLElement;
          element.classList.add("is-visible");
          emitTrackedView(element);
          observer.unobserve(element);
        }
      },
      { rootMargin: "100px", threshold: 0 }
    );

    pendingElements.forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, [pathname]);

  useEffect(() => {
    if (!browserIds || pendingEventsRef.current.length === 0) return;
    const pending = pendingEventsRef.current.splice(0);
    for (const item of pending) {
      void captureRef.current(item.event, item.payload);
    }
  }, [browserIds]);

  return null;
}
