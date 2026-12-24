import type { CSSProperties, HTMLAttributes, ReactNode } from "react";
import type { PlatformEventName } from "@slotcity/analytics-schema";
import type { TrackerCapturePayload } from "@slotcity/tracking";

type RevealProps = HTMLAttributes<HTMLDivElement> & {
  children?: ReactNode;
  delay?: number;
  initialVisible?: boolean;
  trackView?: {
    event: PlatformEventName;
    payload?: TrackerCapturePayload;
  };
};

export function Reveal({
  children,
  className = "",
  delay = 0,
  initialVisible = false,
  trackView,
  style,
  ...rest
}: RevealProps) {
  return (
    <div
      {...rest}
      data-slotcity-reveal=""
      data-track-event={trackView?.event}
      data-track-payload={trackView ? JSON.stringify(trackView.payload ?? {}) : undefined}
      className={`slotcity-reveal${initialVisible ? " is-visible" : ""}${className ? ` ${className}` : ""}`}
      style={{ ...style, "--slotcity-reveal-delay": `${delay}s` } as CSSProperties}
    >
      {children}
    </div>
  );
}
